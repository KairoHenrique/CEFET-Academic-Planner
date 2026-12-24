import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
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
  listCursosByInstituicao,
  resolveCursoInstituicaoId,
} from "../src/lib/auth/account/curso-catalog";
import { parseRegisterAccountRequest } from "../src/lib/auth/account/parse-account-request";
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
    assert.equal(uemg.portalSyncAvailable, false);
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
