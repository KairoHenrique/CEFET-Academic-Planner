import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import {
  getInstituicaoConfig,
  getInstituicaoForCurso,
  listInstituicoes,
  resolveInstituicaoIdForCurso,
} from "../src/lib/auth/account/institution-catalog";
import {
  APP_CURSO_IDS,
  listCursosByInstituicao,
  resolveCursoInstituicaoId,
} from "../src/lib/auth/account/curso-catalog";
import {
  parseLoginAccountRequest,
  parseRegisterAccountRequest,
} from "../src/lib/auth/account/parse-account-request";
import { buildInternalAuthEmail } from "../src/lib/auth/account/internal-auth-email";
import {
  LEGAL_PRIVACY_VERSION,
  LEGAL_TERMS_VERSION,
} from "../src/lib/legal/constants";
import {
  maxAbsencesForCurso,
  resolveDisciplinaCh,
} from "../src/lib/disciplinas/cefet-ch";
import { summarizeDisciplinaHistorico } from "../src/lib/disciplinas/historico-status";
import { ensureDbReady, resetDbBootstrapForTests } from "../src/lib/db/bootstrap";
import {
  clearHistorico,
  getHistoricoByDisciplina,
  saveDisciplina,
  saveHistorico,
  saveRequisito,
  setManualHistoricoCompleted,
} from "../src/lib/db/queries";
import { buildMapa } from "../src/lib/mapa/build-mapa";
import { loadPpcSeedData } from "../src/lib/db/ppc-seed-loader";
import { getIntegrationTotalHours } from "../src/lib/integralizacao/ch-catalog";
import { resolvePpcEmenta } from "../src/lib/disciplinas/resolve-ppc-ementa";
import { isChGatedCapstone } from "../src/lib/mapa/period-ch-gates";
import { assertSigaaPortalForProfile } from "../src/lib/sync/assert-portal-institution";

describe("Multi-instituição — catálogo e regras acadêmicas", () => {
  it("lista UFCIMG e UEMG com metadados de portal e regras corretos", () => {
    const instituicoes = listInstituicoes();
    assert.deepEqual(
      instituicoes.map((item) => item.id),
      ["ufcimg-div", "uemg-div"]
    );

    const ufcimg = getInstituicaoConfig("ufcimg-div");
    assert.equal(ufcimg.portalProvider, "sigaa");
    assert.equal(ufcimg.portalLabel, "SIGAA");
    assert.equal(ufcimg.hasRu, true);
    assert.equal(ufcimg.normalizeChToCefetTiers, true);

    const uemg = getInstituicaoConfig("uemg-div");
    assert.equal(uemg.portalProvider, "lyceum");
    assert.equal(uemg.portalLabel, "Lyceum");
    assert.equal(uemg.hasRu, false);
    assert.equal(uemg.normalizeChToCefetTiers, false);
    assert.equal(uemg.portalSyncAvailable, true);
    assert.deepEqual(uemg.rules, {
      gradeMax: 100,
      passingGrade: 60,
      recoveryGrade: 40,
      minAttendancePercent: 75,
    });
  });

  it("mapeia cursos corretamente por instituição", () => {
    assert.equal(resolveInstituicaoIdForCurso("eng-computacao"), "ufcimg-div");
    assert.equal(resolveInstituicaoIdForCurso("eng-mecatronica"), "ufcimg-div");
    assert.equal(resolveInstituicaoIdForCurso("design-moda"), "ufcimg-div");
    assert.equal(
      resolveInstituicaoIdForCurso("uemg-eng-computacao"),
      "uemg-div"
    );
    assert.equal(resolveCursoInstituicaoId("uemg-eng-computacao"), "uemg-div");
    assert.deepEqual(listCursosByInstituicao("uemg-div"), [
      "uemg-eng-computacao",
    ]);
    assert.equal(
      getInstituicaoForCurso("uemg-eng-computacao").shortLabel,
      "UEMG"
    );
  });

  it("preserva coerção de CH na UFCIMG e usa CH real na UEMG (25% faltas)", () => {
    assert.equal(resolveDisciplinaCh(50, "eng-computacao"), 60);
    assert.equal(maxAbsencesForCurso(50, "eng-computacao"), 15);
    assert.equal(resolveDisciplinaCh(75, "eng-computacao"), 90);
    assert.equal(maxAbsencesForCurso(75, "eng-computacao"), 22);

    assert.equal(resolveDisciplinaCh(72, "uemg-eng-computacao"), 72);
    assert.equal(maxAbsencesForCurso(72, "uemg-eng-computacao"), 18);
    assert.equal(resolveDisciplinaCh(80, "uemg-eng-computacao"), 80);
    assert.equal(maxAbsencesForCurso(80, "uemg-eng-computacao"), 20);
  });

  it("parseRegisterAccountRequest aceita uemg-eng-computacao e rejeita combinação inconsistente", () => {
    const parsed = parseRegisterAccountRequest({
      email: "aluno@uemg.br",
      telefone: "(37) 99999-9999",
      cpf: "111.444.777-35",
      instituicaoId: "uemg-div",
      cursoId: "uemg-eng-computacao",
      password: "lyceum123",
      acceptedLegal: {
        terms: true,
        privacy: true,
        termsVersion: LEGAL_TERMS_VERSION,
        privacyVersion: LEGAL_PRIVACY_VERSION,
      },
    });
    assert.equal(parsed.instituicaoId, "uemg-div");
    assert.equal(parsed.cursoId, "uemg-eng-computacao");

    assert.throws(() =>
      parseRegisterAccountRequest({
        email: "aluno@uemg.br",
        telefone: "(37) 99999-9999",
        cpf: "111.444.777-35",
        instituicaoId: "ufcimg-div",
        cursoId: "uemg-eng-computacao",
        password: "lyceum123",
        acceptedLegal: {
          terms: true,
          privacy: true,
          termsVersion: LEGAL_TERMS_VERSION,
          privacyVersion: LEGAL_PRIVACY_VERSION,
        },
      })
    );
  });
});

describe("Histórico manual — preservação no sync e desbloqueio no Mapa", () => {
  const prevDbPath = process.env.DB_PATH;
  const prevDbBackend = process.env.DB_BACKEND;
  const tempDir = mkdtempSync(join(tmpdir(), "acme-hub-manual-hist-"));
  const tempDb = join(tempDir, "test.sqlite");

  before(() => {
    process.env.DB_BACKEND = "sqlite";
    process.env.DB_PATH = tempDb;
    resetDbBootstrapForTests();
    ensureDbReady();

    saveDisciplina({
      codigo: "TEST/1",
      nome: "Base Teste",
      tipo: "Obrigatória",
      carga_horaria: 60,
      periodo: 1,
      ementa: "Teste",
    });
    saveDisciplina({
      codigo: "TEST/2",
      nome: "Avançada Teste",
      tipo: "Obrigatória",
      carga_horaria: 60,
      periodo: 2,
      ementa: "Teste",
    });
    saveRequisito({
      disciplina_id: "TEST/2",
      requisito_id: "TEST/1",
      tipo: "pre",
    });
  });

  after(() => {
    resetDbBootstrapForTests();
    if (prevDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = prevDbPath;
    if (prevDbBackend === undefined) delete process.env.DB_BACKEND;
    else process.env.DB_BACKEND = prevDbBackend;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("marcação manual persiste após clearHistorico() e nunca apaga linha sincronizada", () => {
    // Marcação manual
    setManualHistoricoCompleted("TEST/1", true);
    let summary = summarizeDisciplinaHistorico(getHistoricoByDisciplina("TEST/1"));
    assert.equal(summary.completed, true);
    assert.equal(summary.manual, true);
    assert.equal(summary.syncedCompleted, false);

    // Simula re-sync: grava linha sincronizada e roda clearHistorico()
    saveHistorico({
      disciplina_id: "TEST/2",
      semestre: "2025.2",
      status: "aprovado",
      nota_final: 85,
      manual: 0,
    });
    clearHistorico();

    // Linha sincronizada foi limpa; linha manual permaneceu
    assert.equal(getHistoricoByDisciplina("TEST/2").length, 0);
    summary = summarizeDisciplinaHistorico(getHistoricoByDisciplina("TEST/1"));
    assert.equal(summary.completed, true);
    assert.equal(summary.manual, true);

    // Mapa funciona mesmo sem aluno sincronizado e desbloqueia TEST/2!
    const mapa = buildMapa();
    const subjects = mapa.periods.flatMap((period) => period.subjects);
    const node1 = subjects.find((s) => s.code === "TEST/1");
    const node2 = subjects.find((s) => s.code === "TEST/2");
    assert.equal(node1?.status, "done");
    assert.equal(node2?.status, "unlocked");

    // Adiciona aprovação sincronizada em TEST/1 e desmarca manual
    saveHistorico({
      disciplina_id: "TEST/1",
      semestre: "2025.1",
      status: "aprovado",
      nota_final: 78,
      manual: 0,
    });
    setManualHistoricoCompleted("TEST/1", false);
    summary = summarizeDisciplinaHistorico(getHistoricoByDisciplina("TEST/1"));
    assert.equal(summary.completed, true);
    assert.equal(summary.manual, false);
    assert.equal(summary.syncedCompleted, true);
  });
});

describe("Fase 1B — PPC oficial UEMG Divinópolis (Eng. Computação · Div 16)", () => {
  it("contém 64 obrigatórias (3.525h) + 18 optativas sem códigos duplicados ou pré-requisitos órfãos", () => {
    const items = loadPpcSeedData("uemg-eng-computacao");
    assert.equal(items.length, 82);

    const obrigatorias = items.filter(
      (item) => item.disciplina.tipo === "Obrigatória"
    );
    const optativas = items.filter(
      (item) => item.disciplina.tipo === "Optativa"
    );
    assert.equal(obrigatorias.length, 64);
    assert.equal(optativas.length, 18);

    const somaObrigatorias = obrigatorias.reduce(
      (sum, item) => sum + item.disciplina.carga_horaria,
      0
    );
    assert.equal(somaObrigatorias, 3525);
    assert.equal(getIntegrationTotalHours("uemg-eng-computacao"), 4395);

    const codes = new Set<string>();
    for (const item of items) {
      assert.equal(
        codes.has(item.disciplina.codigo),
        false,
        `Código duplicado: ${item.disciplina.codigo}`
      );
      codes.add(item.disciplina.codigo);

      const ementa = item.disciplina.ementa.trim();
      assert.ok(ementa.length > 20, `Ementa vazia/curta em ${item.disciplina.codigo}`);
      assert.notEqual(ementa.toLowerCase(), "a definir");

      const resolved = resolvePpcEmenta(
        item.disciplina.codigo,
        item.disciplina.nome,
        item.disciplina.carga_horaria,
        "uemg-eng-computacao",
        item.disciplina.ementa
      );
      assert.ok(resolved.includes(ementa));
      assert.ok(resolved.includes("UEMG Divinópolis"));
    }

    for (const item of items) {
      for (const req of item.requisitos) {
        assert.equal(
          req.disciplina_id,
          item.disciplina.codigo,
          `disciplina_id inconsistente em ${item.disciplina.codigo}`
        );
        assert.ok(
          codes.has(req.requisito_id),
          `Pré-requisito órfão ${req.requisito_id} em ${item.disciplina.codigo}`
        );
      }
    }
  });

  it("não aplica trava de 75% de CH aos estágios da UEMG, mantendo trava na UFCIMG", () => {
    assert.equal(
      isChGatedCapstone({
        codigo: "095145-Div16",
        nome: "Estágio Supervisionado I",
        tipo: "Obrigatória",
        carga_horaria: 90,
        periodo: 7,
        ementa: "",
      }),
      false
    );
    assert.equal(
      isChGatedCapstone({
        codigo: "ESTAGIO",
        nome: "Estágio Supervisionado",
        tipo: "Obrigatória",
        carga_horaria: 120,
        periodo: 9,
        ementa: "",
      }),
      true
    );
  });
});

describe("Isolamento entre instituições (UFCIMG × UEMG)", () => {
  it("assertSigaaPortalForProfile permite UFCIMG e bloqueia UEMG (HTTP 422)", () => {
    assert.doesNotThrow(() =>
      assertSigaaPortalForProfile({
        instituicaoId: "ufcimg-div",
        cursoId: "eng-computacao",
      })
    );

    assert.throws(
      () =>
        assertSigaaPortalForProfile({
          instituicaoId: "uemg-div",
          cursoId: "uemg-eng-computacao",
        }),
      (err: unknown) => {
        return (
          typeof err === "object" &&
          err !== null &&
          "status" in err &&
          (err as { status: number }).status === 422
        );
      }
    );
  });

  it("orchestrator, dev sync status, queries e mirror isolam UFCIMG de UEMG", () => {
    const orchestratorSrc = readFileSync(
      join(__dirname, "../src/lib/sync-orchestrator/run-orchestrator-tick.ts"),
      "utf8"
    );
    assert.match(orchestratorSrc, /COALESCE\(instituicao_id, 'ufcimg-div'\) = 'ufcimg-div'/);
    assert.match(orchestratorSrc, /curso_id NOT LIKE 'uemg-%'/);

    const devStatusSrc = readFileSync(
      join(__dirname, "../src/lib/dev-panel/get-dev-sync-status.ts"),
      "utf8"
    );
    assert.match(devStatusSrc, /COALESCE\(instituicao_id, 'ufcimg-div'\) = 'ufcimg-div'/);
    assert.match(devStatusSrc, /curso_id NOT LIKE 'uemg-%'/);

    const queriesReadSrc = readFileSync(
      join(__dirname, "../src/lib/db/postgres/queries-read.ts"),
      "utf8"
    );
    assert.match(
      queriesReadSrc,
      /SELECT \* FROM tarefas WHERE user_id = \$1 AND curso_id = \$2/
    );
    assert.match(
      queriesReadSrc,
      /getInstituicaoForCurso\(cursoId\(\)\)\.portalProvider !== "sigaa"/
    );

    const mirrorTenantSrc = readFileSync(
      join(__dirname, "../src/lib/sync-mirror/resolve-mirror-tenant.ts"),
      "utf8"
    );
    assert.match(mirrorTenantSrc, /kind: "non_sigaa"/);

    const mirrorTablesSrc = readFileSync(
      join(__dirname, "../src/lib/sync-mirror/mirror-user-tables.ts"),
      "utf8"
    );
    assert.match(
      mirrorTablesSrc,
      /DELETE FROM grupo_membros WHERE user_id = \$1 AND curso_id = \$2/
    );

    const profileRepoSrc = readFileSync(
      join(__dirname, "../src/lib/auth/account/profile-repository.ts"),
      "utf8"
    );
    assert.match(profileRepoSrc, /findProfileByCpfAndCurso/);
    assert.match(profileRepoSrc, /findEncryptedPasswordByUserId/);
    assert.doesNotMatch(profileRepoSrc, /updateProfileInstitutionAndCourse/);

    const accountServiceSrc = readFileSync(
      join(__dirname, "../src/lib/auth/account/account-service.ts"),
      "utf8"
    );
    assert.match(accountServiceSrc, /findProfileByCpfAndCurso/);
    assert.match(accountServiceSrc, /findProfileByEmailAndCurso/);
    assert.match(accountServiceSrc, /persistServerPortalCredentialsByUserId/);

    const lyceumSyncSrc = readFileSync(
      join(__dirname, "../src/lib/lyceum/run-lyceum-sync.ts"),
      "utf8"
    );
    assert.match(lyceumSyncSrc, /loadServerPortalCredentialsByUserId/);
    assert.match(lyceumSyncSrc, /persistServerPortalCredentialsByUserId/);
  });

  it("buildInternalAuthEmail gera e-mail interno legado e por (cpf, cursoId)", () => {
    assert.equal(
      buildInternalAuthEmail("111.444.777-35"),
      "cpf.11144477735@accounts.acme-hub.internal"
    );
    assert.equal(
      buildInternalAuthEmail("111.444.777-35", "uemg-eng-computacao"),
      "cpf.11144477735.uemg-eng-computacao@accounts.acme-hub.internal"
    );
    assert.equal(
      buildInternalAuthEmail("111.444.777-35", "design-moda"),
      "cpf.11144477735.design-moda@accounts.acme-hub.internal"
    );
  });

  it("parseLoginAccountRequest aceita login por curso, legado sem curso e rejeita mismatch", () => {
    const withCourse = parseLoginAccountRequest({
      cpf: "111.444.777-35",
      password: "secret",
      instituicaoId: "uemg-div",
      cursoId: "uemg-eng-computacao",
    });
    assert.equal(withCourse.instituicaoId, "uemg-div");
    assert.equal(withCourse.cursoId, "uemg-eng-computacao");

    const legacy = parseLoginAccountRequest({
      cpf: "111.444.777-35",
      password: "secret",
    });
    assert.equal(legacy.instituicaoId, undefined);
    assert.equal(legacy.cursoId, undefined);

    assert.throws(() =>
      parseLoginAccountRequest({
        cpf: "111.444.777-35",
        password: "secret",
        instituicaoId: "ufcimg-div",
        cursoId: "uemg-eng-computacao",
      })
    );
  });

  it("migration 20261224180000_multi_account_per_course isola contas por (cpf, curso_id)", () => {
    const sql = readFileSync(
      join(
        __dirname,
        "../../supabase/migrations/20261224180000_multi_account_per_course.sql"
      ),
      "utf8"
    );
    assert.match(sql, /DROP INDEX IF EXISTS public\.idx_app_profiles_cpf/);
    assert.match(sql, /idx_app_profiles_cpf_curso/);
    assert.match(sql, /idx_app_profiles_email_curso_lower/);
    assert.match(sql, /app_profiles_curso_id_check/);
    for (const cursoId of APP_CURSO_IDS) {
      assert.match(sql, new RegExp(`'${cursoId}'`));
    }
  });

  it("isola cache de notificações por curso, protege snapshot sem aluno, integra UEMG no orchestrator e no /dev", () => {
    const baselineSrc = readFileSync(
      join(__dirname, "../src/lib/notifications/notification-baseline.ts"),
      "utf8"
    );
    assert.match(baselineSrc, /session\.cursoId/);

    const snapshotSrc = readFileSync(
      join(
        __dirname,
        "../src/lib/notifications/build-notification-snapshot-cloud.ts"
      ),
      "utf8"
    );
    assert.match(snapshotSrc, /if \(!aluno\)/);
    assert.match(snapshotSrc, /\.catch\(\(\) => null\)/);

    const orchestratorSrc = readFileSync(
      join(__dirname, "../src/lib/sync-orchestrator/run-orchestrator-tick.ts"),
      "utf8"
    );
    assert.match(orchestratorSrc, /listEligibleUemgProfilesForSync/);
    assert.match(orchestratorSrc, /runLyceumSyncForProfile/);

    const devAccountsSrc = readFileSync(
      join(__dirname, "../src/components/dev/DevAccountsList.tsx"),
      "utf8"
    );
    assert.match(devAccountsSrc, /uemg-div/);
    assert.match(devAccountsSrc, /uemg-eng-computacao/);
  });
});
