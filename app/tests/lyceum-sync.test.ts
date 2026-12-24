import assert from "node:assert/strict";
import { constants, generateKeyPairSync, privateDecrypt } from "node:crypto";
import { describe, it } from "node:test";
import { LyceumCookieJar } from "../src/lib/lyceum/cookie-jar";
import { encryptLyceumPassword } from "../src/lib/lyceum/encrypt-password";
import { buildLyceumSnapshot } from "../src/lib/lyceum/build-lyceum-snapshot";
import type { LyceumFullPayload } from "../src/lib/lyceum/types";
import { assertLyceumPortalForProfile } from "../src/lib/sync/assert-portal-institution";
import {
  resolveAdaptiveUemgSyncIntervalMinutes,
  resolveUemgCooldownThresholdMinutes,
} from "../src/lib/lyceum/adaptive-sync-interval";

function makeBasePayload(): LyceumFullPayload {
  return {
    codPessoa: "15500000",
    codAluno: "261000001",
    vinculo: {
      codAluno: "261000001",
      matricula: "261000001",
      situacaoAluno: "Ativo",
      nomeAluno: "ALUNO EXEMPLO",
      codCurso: "EngC-0",
      nomeCurso: "Engenharia Da Computação",
      serie: "2",
    },
    dadosAcademicos: {
      codAluno: "261000001",
      codPessoa: 15500000,
      nomeCompleto: "ALUNO EXEMPLO",
      curso: "Engenharia Da Computação",
      codCurso: "EngC-0",
      curriculo: "Div 16",
      codSerie: 2,
      situacaoAluno: "Ativo",
      situacaoDetalhe: "Pré Matriculado",
      anoIngresso: 2026,
      semestreIngresso: 1,
    },
    cabecalhoHistorico: {
      nomeAluno: "ALUNO EXEMPLO",
      ALUNO: "261000001",
      CURSO: "EngC-0",
      nomeCurso: "Engenharia Da Computação",
      CURRICULO: "Div 16",
      CARGA_HORARIA: 4395,
      CREDITOS: 293,
      totalCreditosCursado: 108,
      totalCargaHorariaCursada: 1620,
    },
    historico: [
      {
        aluno: "261000001",
        ano: null,
        semestre: null,
        disciplina: "094979-Div16",
        nomeDisciplina: "Sociologia",
        serie: 1,
        situacao: "Pendente",
        notaFinal: null,
        cargaHoraria: 45,
        creditos: 3,
        percentualPresenca: null,
      },
      {
        aluno: "261000001",
        ano: 2026,
        semestre: 1,
        disciplina: "094947-Div16",
        nomeDisciplina: "Algoritmos e Estrutura de Dados I",
        serie: 1,
        situacao: "Dispensado",
        notaFinal: "74.0",
        cargaHoraria: 60,
        creditos: 4,
        percentualPresenca: 100,
      },
      {
        aluno: "261000001",
        ano: 2026,
        semestre: 2,
        disciplina: "094981-Div16",
        nomeDisciplina: "Algoritmos e Estrutura de Dados II",
        serie: 2,
        situacao: "Aprovado",
        notaFinal: "66.2",
        cargaHoraria: 60,
        creditos: 4,
        percentualPresenca: 91.67,
      },
      {
        aluno: "261000001",
        ano: 2026,
        semestre: 2,
        disciplina: "999999-Div16",
        nomeDisciplina: "Tópicos Extras Teste",
        serie: 0,
        situacao: "Aprovado",
        notaFinal: "80.0",
        cargaHoraria: 30,
        creditos: 2,
        percentualPresenca: 95,
      },
    ],
    atividadesComplementares: {
      listaAtividadesComplementares: [],
      acumprir: "130.00",
      cumprida: "20.00",
    },
    atividadesExtensao: {
      listaAtividadesExtensao: [],
      acumprir: "375.00",
      cumprida: "30.00",
    },
    disciplinasMatriculadas: [],
    horarios: [],
    boletim: [],
    frequencias: [],
    trabalhos: [],
    tarefas: [],
    indicesRendimento: [],
  };
}

describe("Fase 2 — Lyceum (UEMG Divinópolis)", () => {
  it("encryptLyceumPassword gera RSAES-PKCS1-v1_5 compatível com JSEncrypt / Node privateDecrypt", () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });

    const plain = "Senha@UEMG#2026!çã";
    const encryptedB64 = encryptLyceumPassword(plain, publicKey);
    const decrypted = privateDecrypt(
      { key: privateKey, padding: constants.RSA_PKCS1_PADDING },
      Buffer.from(encryptedB64, "base64")
    ).toString("utf8");

    assert.equal(decrypted, plain);
  });

  it("LyceumCookieJar absorve Set-Cookie e decodifica user-data Base64 JSON", () => {
    const jar = new LyceumCookieJar();
    const userPayload = Buffer.from(
      JSON.stringify({ id: "15500000", name: "ALUNO EXEMPLO", roles: "ROLE_USER" }),
      "utf8"
    ).toString("base64");

    const headers = new Headers();
    headers.append("set-cookie", "JSESSIONID=abc123; Path=/aluno; Secure; HttpOnly");
    headers.append("set-cookie", `user-data=${encodeURIComponent(userPayload)}; Secure`);

    jar.absorbResponse(new Response("", { status: 200, headers }));

    assert.equal(jar.get("JSESSIONID"), "abc123");
    assert.deepEqual(jar.parseUserDataCookie(), {
      id: "15500000",
      name: "ALUNO EXEMPLO",
      login: undefined,
      roles: "ROLE_USER",
    });
    assert.match(jar.toCookieHeader(), /JSESSIONID=abc123/);
  });

  it("buildLyceumSnapshot converte histórico real, preserva PPC e calcula integralização", () => {
    const snapshot = buildLyceumSnapshot(
      makeBasePayload(),
      "uemg-eng-computacao",
      new Date("2026-12-24T15:00:00.000Z")
    );

    assert.equal(snapshot.aluno?.matricula, "261000001");
    assert.equal(snapshot.aluno?.semestre_entrada, "2026.1");
    assert.equal(snapshot.aluno?.refeicoes_disponiveis, null);

    // Pendente é ignorado; Dispensado e Aprovado viram 'aprovado' com manual = 0.
    assert.equal(snapshot.historico.length, 3);
    assert.deepEqual(
      snapshot.historico.map((h) => [h.disciplina_id, h.semestre, h.status, h.nota_final, h.manual]),
      [
        ["094947-Div16", "2026.1", "aprovado", 74, 0],
        ["094981-Div16", "2026.2", "aprovado", 66.2, 0],
        ["999999-Div16", "2026.2", "aprovado", 80, 0],
      ]
    );

    // Disciplinas já existentes no PPC não são reenviadas (protege ementas oficiais).
    assert.deepEqual(
      snapshot.disciplinas.map((d) => d.codigo),
      ["999999-Div16"]
    );

    assert.deepEqual(snapshot.integralizacaoSynced, [
      { tipo_ch: "Complementar", total_necessario: 150, concluido: 20, pendente: 130, manual: 0 },
      { tipo_ch: "Extensão", total_necessario: 405, concluido: 30, pendente: 375, manual: 0 },
    ]);

    const cfg = new Map(snapshot.config.map((c) => [c.chave, c.valor]));
    assert.equal(cfg.get("sigaa.ch.total_curriculo"), "4395");
    assert.equal(cfg.get("sigaa.ch.total_integralizado"), "1620");
    assert.equal(cfg.get("sigaa.ch.percent_integralizado"), "37");
  });

  it("buildLyceumSnapshot monta semestreAtual, notas AV1/AV2/AV3 e faltas diárias quando boletim está populado", () => {
    const payload = makeBasePayload();
    payload.horarios = [
      {
        codDisciplina: "094976-Div16",
        nomeDisciplina: "Química",
        dependencia: "Sala 201",
        nomeDocente: "Prof. Teste",
        horaIni: "07:30",
        horaFim: "09:10",
        diaSemana: 2,
      },
      {
        codDisciplina: "094976-Div16",
        nomeDisciplina: "Química",
        dependencia: "Sala 201",
        nomeDocente: "Prof. Teste",
        horaIni: "09:20",
        horaFim: "11:00",
        diaSemana: 4,
      },
    ];
    payload.boletim = [
      {
        codDisciplina: "094976-Div16",
        nomeDisciplina: "Química",
        aulasPrevistas: 72,
        provas: [
          { codigoProva: "AV1", nomeProva: "AV1", notaMaxProva: 30, nota: "23.0" },
          { codigoProva: "AV2", nomeProva: "AV2", notaMaxProva: 30, nota: "25.0" },
          { codigoProva: "AV3", nomeProva: "AV3", notaMaxProva: 40, nota: "27.0" },
        ],
        frequencia: {
          faltasDiarias: [{ dataAula: "10/08/2026", qtd: 2 }],
        },
      },
    ];

    const snapshot = buildLyceumSnapshot(payload, "uemg-eng-computacao");
    assert.equal(snapshot.semestreAtual.length, 1);
    assert.equal(snapshot.semestreAtual[0].disciplina_id, "094976-Div16");
    assert.equal(snapshot.semestreAtual[0].local, "Sala 201");
    assert.equal(snapshot.semestreAtual[0].professor, "Prof. Teste");
    assert.equal(
      snapshot.semestreAtual[0].horario_traduzido,
      "Seg 07:30-09:10 · Qua 09:20-11:00"
    );
    assert.equal(snapshot.semestreAtual[0].max_faltas, 18); // 25% de 72

    assert.equal(snapshot.notasSynced.length, 3);
    assert.equal(snapshot.notasSynced[0].nota_obtida, 23);
    assert.equal(snapshot.faltasSynced.length, 1);
    assert.equal(snapshot.faltasSynced[0].data, "2026-08-10");
    assert.equal(snapshot.faltasSynced[0].quantidade, 2);
  });

  it("assertLyceumPortalForProfile permite UEMG e bloqueia UFCIMG (HTTP 422)", () => {
    assert.doesNotThrow(() =>
      assertLyceumPortalForProfile({
        instituicaoId: "uemg-div",
        cursoId: "uemg-eng-computacao",
      })
    );
    assert.throws(
      () =>
        assertLyceumPortalForProfile({
          instituicaoId: "ufcimg-div",
          cursoId: "eng-computacao",
        }),
      (err: unknown) =>
        typeof err === "object" &&
        err !== null &&
        "status" in err &&
        (err as { status: number }).status === 422
    );
  });

  it("resolveAdaptiveUemgSyncIntervalMinutes escala 15m -> 30m -> 60m conforme contas ativas", () => {
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(0), 15);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(1), 15);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(15), 15);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(16), 30);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(30), 30);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(31), 60);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(60), 60);
    assert.equal(resolveAdaptiveUemgSyncIntervalMinutes(100), 60);

    assert.equal(resolveUemgCooldownThresholdMinutes(15), 14);
    assert.equal(resolveUemgCooldownThresholdMinutes(30), 28);
    assert.equal(resolveUemgCooldownThresholdMinutes(60), 55);
  });
});
