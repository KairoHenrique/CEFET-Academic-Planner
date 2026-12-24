import { loadPpcSeedData } from "@/lib/db/ppc-seed-loader";
import { maxAbsencesForCurso } from "@/lib/disciplinas/cefet-ch";
import type { UserSqliteSnapshot } from "@/lib/sync-mirror/snapshot-types";
import type {
  DisciplinaRow,
  FaltaRow,
  HistoricoRow,
  IntegralizacaoRow,
  NotaRow,
  SemestreAtualRow,
  TarefaRow,
} from "@/lib/types/db";
import type { LyceumFullPayload } from "@/lib/lyceum/types";

const SUBJECT_PALETTE = [
  "#3AA0E8",
  "#E8C66A",
  "#4CD4A9",
  "#F08C5A",
  "#9E8CFF",
  "#5AC8FA",
  "#FF7A90",
  "#8BC34A",
] as const;

const DAY_LABELS: Record<number, string> = {
  1: "Dom",
  2: "Seg",
  3: "Ter",
  4: "Qua",
  5: "Qui",
  6: "Sex",
  7: "Sáb",
};

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function parseLyceumNumber(
  value: string | number | null | undefined
): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(",", ".");
  if (!cleaned || cleaned === "-") return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function normalizeLyceumDateIso(
  value: string | number | null | undefined
): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];

  const brMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

function mapLyceumSituacao(
  situacao: string | null | undefined
): "aprovado" | "reprovado" | "trancado" | "cancelado" | "cursando" | null {
  if (!situacao) return null;
  const norm = normalizeText(situacao);
  if (
    norm.includes("aprovad") ||
    norm.includes("dispensad") ||
    norm.includes("aproveitad") ||
    norm.includes("cumprid")
  ) {
    return "aprovado";
  }
  if (norm.includes("reprov") || norm.startsWith("rep ")) {
    return "reprovado";
  }
  if (norm.includes("trancad")) return "trancado";
  if (norm.includes("cancelad")) return "cancelado";
  if (norm.includes("matriculad") || norm.includes("cursando")) {
    return "cursando";
  }
  return null;
}

function formatHorarioLabel(
  slots: Array<{ diaSemana?: number | string | null; horaIni?: string | null; horaFim?: string | null }>
): string | null {
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const slot of slots) {
    const dayNum = Number(slot.diaSemana);
    const dayLabel = DAY_LABELS[dayNum] ?? "";
    const ini = slot.horaIni?.trim() ?? "";
    const fim = slot.horaFim?.trim() ?? "";
    const time = ini && fim ? `${ini}-${fim}` : ini || fim;
    const label = [dayLabel, time].filter(Boolean).join(" ").trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    parts.push(label);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

function makeExtraCode(nome: string): string {
  const clean = normalizeText(nome)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .toUpperCase();
  return `UEMG-EXT-${clean || "ITEM"}`;
}

export function buildLyceumSnapshot(
  payload: LyceumFullPayload,
  cursoId: string,
  now = new Date()
): UserSqliteSnapshot {
  const nowIso = now.toISOString();
  const seedItems = loadPpcSeedData(cursoId);
  const ppcByCode = new Map<string, (typeof seedItems)[number]["disciplina"]>();
  const ppcByName = new Map<string, (typeof seedItems)[number]["disciplina"]>();

  for (const item of seedItems) {
    ppcByCode.set(item.disciplina.codigo.toLowerCase(), item.disciplina);
    ppcByName.set(normalizeText(item.disciplina.nome), item.disciplina);
  }

  const extraDisciplinasMap = new Map<string, DisciplinaRow>();
  const registerExtraDisciplina = (
    codigo: string,
    nome: string,
    cargaHoraria?: number | null,
    periodo?: number | null
  ): string => {
    const byCode = ppcByCode.get(codigo.toLowerCase());
    if (byCode) return byCode.codigo;
    const byName = ppcByName.get(normalizeText(nome));
    if (byName) return byName.codigo;

    const cleanCode = codigo.trim() || makeExtraCode(nome);
    if (!extraDisciplinasMap.has(cleanCode.toLowerCase())) {
      extraDisciplinasMap.set(cleanCode.toLowerCase(), {
        codigo: cleanCode,
        nome: nome.trim() || cleanCode,
        tipo: "Optativa",
        carga_horaria:
          cargaHoraria != null && Number.isFinite(cargaHoraria)
            ? Math.round(cargaHoraria)
            : 45,
        periodo:
          periodo != null && Number.isFinite(periodo) ? Math.round(periodo) : 0,
        ementa: null,
      });
    }
    return cleanCode;
  };

  const resolveCodeByNameOrCode = (
    codigo?: string | null,
    nome?: string | null,
    cargaHoraria?: number | null,
    periodo?: number | null
  ): string | null => {
    const rawCode = codigo?.trim() ?? "";
    const rawName = nome?.trim() ?? "";
    if (!rawCode && !rawName) return null;

    if (rawCode) {
      const matched = ppcByCode.get(rawCode.toLowerCase());
      if (matched) return matched.codigo;
    }
    if (rawName) {
      const matched = ppcByName.get(normalizeText(rawName));
      if (matched) return matched.codigo;
    }
    return registerExtraDisciplina(rawCode, rawName, cargaHoraria, periodo);
  };

  // --- ALUNO ---
  const da = payload.dadosAcademicos;
  const cab = payload.cabecalhoHistorico;
  const rgValue =
    parseLyceumNumber(payload.indicesRendimento[0]?.valor) ??
    parseLyceumNumber(cab?.IND_REND_ALUNO) ??
    0;

  const aluno = {
    matricula: payload.codAluno,
    nome:
      da?.nomeCompleto?.trim() ||
      cab?.nomeAluno?.trim() ||
      payload.vinculo.nomeAluno?.trim() ||
      "Estudante",
    curso:
      da?.curso?.trim() ||
      cab?.nomeCurso?.trim() ||
      payload.vinculo.nomeCurso?.trim() ||
      "Engenharia da Computação",
    email: null,
    semestre_entrada:
      da?.anoIngresso && da?.semestreIngresso
        ? `${da.anoIngresso}.${da.semestreIngresso}`
        : null,
    rg: rgValue,
    status:
      da?.situacaoDetalhe?.trim() ||
      da?.situacaoAluno?.trim() ||
      payload.vinculo.situacaoAluno?.trim() ||
      "Ativo",
    refeicoes_disponiveis: null,
    ru_synced_at: null,
  };

  // --- HISTÓRICO ---
  const historico: Array<Omit<HistoricoRow, "id">> = [];
  for (const item of payload.historico) {
    const status = mapLyceumSituacao(item.situacao);
    if (!status) continue;
    const ch = parseLyceumNumber(item.cargaHoraria);
    const disciplinaId = resolveCodeByNameOrCode(
      item.disciplina,
      item.nomeDisciplina,
      ch,
      item.serie ?? item.orderSerie ?? null
    );
    if (!disciplinaId) continue;

    historico.push({
      disciplina_id: disciplinaId,
      semestre:
        item.ano && item.semestre ? `${item.ano}.${item.semestre}` : "Anterior",
      status,
      nota_final: parseLyceumNumber(item.notaFinal),
      manual: 0,
    });
  }

  // --- SEMESTRE ATUAL (consolida matriculadas + boletim + horários + frequências) ---
  interface ActiveBucket {
    code: string;
    nome: string;
    professor: string | null;
    local: string | null;
    horarios: typeof payload.horarios;
    aulasPrevistas: number;
  }
  const activeMap = new Map<string, ActiveBucket>();
  const ensureBucket = (code: string, nome: string): ActiveBucket => {
    const key = code.toLowerCase();
    let bucket = activeMap.get(key);
    if (!bucket) {
      bucket = {
        code,
        nome: nome || ppcByCode.get(key)?.nome || code,
        professor: null,
        local: null,
        horarios: [],
        aulasPrevistas: 0,
      };
      activeMap.set(key, bucket);
    }
    return bucket;
  };

  for (const disc of payload.disciplinasMatriculadas) {
    const code = resolveCodeByNameOrCode(disc.codDisciplina, disc.nomeDisciplina);
    if (!code) continue;
    const bucket = ensureBucket(code, disc.nomeDisciplina ?? code);
    if (!bucket.professor && disc.nomeDocente?.trim()) {
      bucket.professor = disc.nomeDocente.trim();
    }
  }

  for (const h of payload.horarios) {
    const code = resolveCodeByNameOrCode(h.codDisciplina, h.nomeDisciplina);
    if (!code) continue;
    const bucket = ensureBucket(code, h.nomeDisciplina ?? code);
    bucket.horarios.push(h);
    if (!bucket.professor && h.nomeDocente?.trim()) {
      bucket.professor = h.nomeDocente.trim();
    }
    if (!bucket.local && h.dependencia?.trim()) {
      bucket.local = h.dependencia.trim();
    }
  }

  const notasSynced: NotaRow[] = [];
  const faltasSynced: FaltaRow[] = [];

  for (const bol of payload.boletim) {
    const code = resolveCodeByNameOrCode(bol.codDisciplina, bol.nomeDisciplina);
    if (!code) continue;
    const bucket = ensureBucket(code, bol.nomeDisciplina ?? code);
    if (bol.aulasPrevistas && bol.aulasPrevistas > bucket.aulasPrevistas) {
      bucket.aulasPrevistas = bol.aulasPrevistas;
    }

    for (const prova of bol.provas ?? []) {
      const avaliacaoNome =
        prova.nomeProva?.trim() || prova.codigoProva?.trim() || "";
      if (!avaliacaoNome) continue;
      notasSynced.push({
        id: 0,
        disciplina_id: code,
        avaliacao_nome: avaliacaoNome,
        nota_maxima: parseLyceumNumber(prova.notaMaxProva),
        nota_obtida: parseLyceumNumber(prova.nota),
        manual: 0,
        nota_override: 0,
        nota_extra: 0,
      });
    }

    for (const falta of bol.frequencia?.faltasDiarias ?? []) {
      const dataIso = normalizeLyceumDateIso(falta.dataAula);
      if (!dataIso) continue;
      faltasSynced.push({
        id: 0,
        disciplina_id: code,
        data: dataIso,
        status: "falta",
        quantidade: Number(falta.qtd) || 1,
        manual: 0,
        status_override: 0,
      });
    }
  }

  for (const freq of payload.frequencias) {
    const code = resolveCodeByNameOrCode(
      freq.codDisciplina,
      freq.componenteCurricular
    );
    if (!code) continue;
    ensureBucket(code, freq.componenteCurricular ?? code);
  }

  const semestreAtual: SemestreAtualRow[] = [];
  let colorIdx = 0;
  for (const bucket of activeMap.values()) {
    const ppcCh = ppcByCode.get(bucket.code.toLowerCase())?.carga_horaria ?? 60;
    const maxFaltas =
      bucket.aulasPrevistas > 0
        ? Math.max(1, Math.floor(bucket.aulasPrevistas * 0.25))
        : maxAbsencesForCurso(ppcCh, cursoId);

    semestreAtual.push({
      disciplina_id: bucket.code,
      local: bucket.local,
      codigo_horario: null,
      horario_traduzido: formatHorarioLabel(bucket.horarios),
      cor: SUBJECT_PALETTE[colorIdx % SUBJECT_PALETTE.length],
      apelido: null,
      nome_exibicao: null,
      local_exibicao: null,
      horario_exibicao: null,
      professor_exibicao: null,
      horas_semanais_exibicao: null,
      grupo_nome: null,
      professor: bucket.professor,
      max_faltas: maxFaltas,
      nota_maxima: 100,
      nota_aprovacao: 60,
      arquivos_baixados: 0,
      pdf_auto_download: 0,
      turma_data_inicio: null,
      turma_data_fim: null,
    });
    colorIdx += 1;
  }

  // --- TAREFAS / TRABALHOS ---
  const tarefasSynced: TarefaRow[] = [];
  for (const trab of payload.trabalhos) {
    const titulo = trab.nome_prova?.trim() || "";
    const code = resolveCodeByNameOrCode(
      trab.codDisciplina,
      trab.NomeDisciplina
    );
    if (!titulo || !code) continue;
    tarefasSynced.push({
      id: 0,
      disciplina_id: code,
      titulo,
      descricao: trab.descricao_periodo_letivo?.trim() ?? null,
      data_inicio: null,
      data_fim: normalizeLyceumDateIso(trab.dt_limite),
      hora_fim: "23:59",
      tipo: "individual",
      possui_nota: 1,
      concluida: 0,
      manual: 0,
      concluida_override: 0,
      instrucoes: null,
      entregaveis: null,
      pontuacao_maxima: null,
      sigaa_link_id: null,
    });
  }

  for (const tar of payload.tarefas) {
    const titulo = tar.titulo?.trim() || tar.nome?.trim() || "";
    const code = resolveCodeByNameOrCode(
      tar.codDisciplina,
      tar.nomeDisciplina
    );
    if (!titulo || !code) continue;
    tarefasSynced.push({
      id: 0,
      disciplina_id: code,
      titulo,
      descricao: tar.descricao?.trim() ?? null,
      data_inicio: null,
      data_fim: normalizeLyceumDateIso(tar.dataFim ?? tar.dtEntrega),
      hora_fim: "23:59",
      tipo: "individual",
      possui_nota: 0,
      concluida: 0,
      manual: 0,
      concluida_override: 0,
      instrucoes: null,
      entregaveis: null,
      pontuacao_maxima: null,
      sigaa_link_id: null,
    });
  }

  // --- INTEGRALIZAÇÃO (Complementar + Extensão do Lyceum) ---
  const compDone = Math.round(
    parseLyceumNumber(payload.atividadesComplementares?.cumprida) ?? 0
  );
  const extDone = Math.round(
    parseLyceumNumber(payload.atividadesExtensao?.cumprida) ?? 0
  );

  const integralizacaoSynced: Array<Omit<IntegralizacaoRow, "id">> = [
    {
      tipo_ch: "Complementar",
      total_necessario: 150,
      concluido: compDone,
      pendente: Math.max(0, 150 - compDone),
      manual: 0,
    },
    {
      tipo_ch: "Extensão",
      total_necessario: 405,
      concluido: extDone,
      pendente: Math.max(0, 405 - extDone),
      manual: 0,
    },
  ];

  // --- CONFIG ---
  const config: Array<{ chave: string; valor: string }> = [
    { chave: "sync.last_at", valor: nowIso },
  ];
  if (historico.length > 0) {
    config.push({ chave: "sync.historico_at", valor: nowIso });
  }
  const chTotal = parseLyceumNumber(cab?.CARGA_HORARIA);
  const chCursada = parseLyceumNumber(cab?.totalCargaHorariaCursada) ?? 0;
  if (chTotal && chTotal > 0) {
    config.push(
      { chave: "sigaa.ch.total_curriculo", valor: String(Math.round(chTotal)) },
      {
        chave: "sigaa.ch.total_integralizado",
        valor: String(Math.round(chCursada)),
      },
      {
        chave: "sigaa.ch.percent_integralizado",
        valor: String(Math.round((chCursada / chTotal) * 100)),
      },
      { chave: "sigaa.ch.from_historico_pdf", valor: "1" }
    );
  }

  return {
    aluno,
    disciplinas: Array.from(extraDisciplinasMap.values()),
    requisitos: [],
    historico,
    semestreAtual,
    notasSynced,
    faltasSynced,
    tarefasSynced,
    grupoMembros: [],
    integralizacaoSynced,
    config,
  };
}
