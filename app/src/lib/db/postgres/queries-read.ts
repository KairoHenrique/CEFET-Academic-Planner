import { resolveQueryCursoId } from "@/lib/db/resolve-query-curso-id";
import { getInstituicaoForCurso } from "@/lib/auth/account/institution-catalog";
import { getPostgresPool } from "@/lib/db/postgres/pool";
import { getActiveTenantUserId } from "@/lib/db/postgres/tenant-context";
import {
  isValidCalendarioEventoLabel,
  isValidCalendarioIsoDate,
} from "@/lib/scraper/calendario/calendario-event-filter";
import type {
  AlunoRow,
  CalendarioAcademicoRow,
  DisciplinaRow,
  EventoCalendarioRow,
  FaltaRow,
  GrupoMembroRow,
  HistoricoRow,
  IntegralizacaoRow,
  NotaRow,
  SemestreAtualWithDisciplina,
  RequisitoRow,
  TarefaRow,
  TarefaCalendarRow,
  TurmaOfertadaRow,
} from "@/lib/types/db";

const cursoId = () => resolveQueryCursoId();
const tenantUserId = () => getActiveTenantUserId();

function mapDisciplinaRow(row: Record<string, unknown>): DisciplinaRow {
  return {
    codigo: String(row.codigo),
    nome: String(row.nome),
    tipo: row.tipo != null ? String(row.tipo) : null,
    carga_horaria: row.carga_horaria != null ? Number(row.carga_horaria) : null,
    periodo: row.periodo != null ? Number(row.periodo) : null,
    ementa: row.ementa != null ? String(row.ementa) : null,
  };
}

function mapRequisitoRow(row: Record<string, unknown>): RequisitoRow {
  const raw = row.tipo != null ? String(row.tipo) : "pre";
  const tipo: RequisitoRow["tipo"] = raw === "co" ? "co" : "pre";
  return {
    disciplina_id: String(row.disciplina_id),
    requisito_id: String(row.requisito_id),
    tipo,
  };
}

function mapSemestreRow(row: Record<string, unknown>): SemestreAtualWithDisciplina {
  return {
    disciplina_id: String(row.disciplina_id),
    local: row.local != null ? String(row.local) : null,
    codigo_horario: row.codigo_horario != null ? String(row.codigo_horario) : null,
    horario_traduzido:
      row.horario_traduzido != null ? String(row.horario_traduzido) : null,
    cor: row.cor != null ? String(row.cor) : null,
    apelido: row.apelido != null ? String(row.apelido) : null,
    nome_exibicao: row.nome_exibicao != null ? String(row.nome_exibicao) : null,
    local_exibicao: row.local_exibicao != null ? String(row.local_exibicao) : null,
    horario_exibicao:
      row.horario_exibicao != null ? String(row.horario_exibicao) : null,
    professor_exibicao:
      row.professor_exibicao != null ? String(row.professor_exibicao) : null,
    horas_semanais_exibicao:
      row.horas_semanais_exibicao != null
        ? Number(row.horas_semanais_exibicao)
        : null,
    grupo_nome: row.grupo_nome != null ? String(row.grupo_nome) : null,
    professor: row.professor != null ? String(row.professor) : null,
    max_faltas: row.max_faltas != null ? Number(row.max_faltas) : null,
    nota_maxima: row.nota_maxima != null ? Number(row.nota_maxima) : null,
    nota_aprovacao: row.nota_aprovacao != null ? Number(row.nota_aprovacao) : null,
    arquivos_baixados:
      row.arquivos_baixados != null ? Number(row.arquivos_baixados) : null,
    pdf_auto_download:
      row.pdf_auto_download != null ? Number(row.pdf_auto_download) : null,
    turma_data_inicio:
      row.turma_data_inicio != null ? String(row.turma_data_inicio) : null,
    turma_data_fim: row.turma_data_fim != null ? String(row.turma_data_fim) : null,
    nome: String(row.nome),
    carga_horaria: row.carga_horaria != null ? Number(row.carga_horaria) : null,
  };
}

export async function pgGetAluno(): Promise<AlunoRow | undefined> {
  const userId = tenantUserId();
  if (!userId) {
    return undefined;
  }

  const result = await getPostgresPool().query(
    `SELECT matricula, nome, curso, email, semestre_entrada, rg, status,
            refeicoes_disponiveis, ru_synced_at
     FROM aluno WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  const row = result.rows[0] as
    | (AlunoRow & {
        refeicoes_disponiveis?: number | string | null;
        ru_synced_at?: string | Date | null;
      })
    | undefined;
  if (!row) return undefined;

  return {
    ...row,
    refeicoes_disponiveis:
      row.refeicoes_disponiveis != null &&
      Number.isFinite(Number(row.refeicoes_disponiveis))
        ? Number(row.refeicoes_disponiveis)
        : null,
    ru_synced_at:
      row.ru_synced_at != null ? String(row.ru_synced_at) : null,
  };
}

export async function pgGetDisciplinas(): Promise<DisciplinaRow[]> {
  const result = await getPostgresPool().query(
    `SELECT codigo, nome, tipo, carga_horaria, periodo, ementa
     FROM disciplinas WHERE curso_id = $1 ORDER BY periodo, nome`,
    [cursoId()]
  );
  return result.rows.map((row) => mapDisciplinaRow(row));
}

export async function pgGetRequisitos(): Promise<RequisitoRow[]> {
  const result = await getPostgresPool().query(
    `SELECT disciplina_id, requisito_id, tipo
     FROM requisitos
     WHERE curso_id = $1
     ORDER BY disciplina_id, requisito_id`,
    [cursoId()]
  );
  return result.rows.map((row) => mapRequisitoRow(row));
}

export async function pgGetDisciplinaByCodigo(
  codigo: string
): Promise<DisciplinaRow | undefined> {
  const result = await getPostgresPool().query(
    `SELECT codigo, nome, tipo, carga_horaria, periodo, ementa
     FROM disciplinas WHERE curso_id = $1 AND LOWER(codigo) = LOWER($2) LIMIT 1`,
    [cursoId(), codigo]
  );
  const row = result.rows[0];
  return row ? mapDisciplinaRow(row) : undefined;
}

export async function pgGetHistorico(): Promise<HistoricoRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT id, disciplina_id, semestre, status, nota_final, COALESCE(manual, 0) AS manual
     FROM historico WHERE user_id = $1 AND curso_id = $2 ORDER BY id`,
    [userId, cursoId()]
  );
  return result.rows.map((row) => ({
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    semestre: String(row.semestre),
    status: row.status != null ? String(row.status) : null,
    nota_final: row.nota_final != null ? Number(row.nota_final) : null,
    manual: Number(row.manual ?? 0),
  }));
}

export async function pgGetHistoricoByDisciplina(
  disciplinaId: string
): Promise<HistoricoRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT id, disciplina_id, semestre, status, nota_final, COALESCE(manual, 0) AS manual
     FROM historico
     WHERE user_id = $1 AND curso_id = $2 AND LOWER(disciplina_id) = LOWER($3)
     ORDER BY semestre, id`,
    [userId, cursoId(), disciplinaId]
  );
  return result.rows.map((row) => ({
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    semestre: String(row.semestre),
    status: row.status != null ? String(row.status) : null,
    nota_final: row.nota_final != null ? Number(row.nota_final) : null,
    manual: Number(row.manual ?? 0),
  }));
}

export async function pgGetIntegralizacao(): Promise<IntegralizacaoRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT id, tipo_ch, total_necessario, concluido, pendente, manual
     FROM integralizacao WHERE user_id = $1 ORDER BY id`,
    [userId]
  );
  return result.rows.map((row) => ({
    id: Number(row.id),
    tipo_ch: String(row.tipo_ch),
    total_necessario:
      row.total_necessario != null ? Number(row.total_necessario) : null,
    concluido: row.concluido != null ? Number(row.concluido) : null,
    pendente: row.pendente != null ? Number(row.pendente) : null,
    manual: Number(row.manual ?? 0),
  }));
}

export async function pgGetSemestreAtual(): Promise<SemestreAtualWithDisciplina[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `
    SELECT sa.*, d.nome, d.carga_horaria
    FROM semestre_atual sa
    JOIN disciplinas d
      ON d.curso_id = sa.curso_id AND d.codigo = sa.disciplina_id
    WHERE sa.user_id = $1 AND sa.curso_id = $2
    ORDER BY d.nome
    `,
    [userId, cursoId()]
  );
  return result.rows.map((row) => mapSemestreRow(row));
}

export async function pgGetSemestreAtualByCodigo(
  codigo: string
): Promise<SemestreAtualWithDisciplina | undefined> {
  const userId = tenantUserId();
  if (!userId) {
    return undefined;
  }

  const result = await getPostgresPool().query(
    `
    SELECT sa.*, d.nome, d.carga_horaria
    FROM semestre_atual sa
    JOIN disciplinas d
      ON d.curso_id = sa.curso_id AND d.codigo = sa.disciplina_id
    WHERE sa.user_id = $1
      AND sa.curso_id = $2
      AND LOWER(sa.disciplina_id) = LOWER($3)
    LIMIT 1
    `,
    [userId, cursoId(), codigo]
  );
  const row = result.rows[0];
  return row ? mapSemestreRow(row) : undefined;
}

export async function pgGetTarefas(): Promise<TarefaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM tarefas WHERE user_id = $1 AND curso_id = $2 ORDER BY data_fim, id`,
    [userId, cursoId()]
  );
  return result.rows.map(mapTarefaRow);
}

export async function pgGetTarefasByDisciplina(
  disciplinaId: string
): Promise<TarefaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM tarefas
     WHERE user_id = $1 AND curso_id = $2 AND LOWER(disciplina_id) = LOWER($3)
     ORDER BY data_fim, id`,
    [userId, cursoId(), disciplinaId]
  );
  return result.rows.map(mapTarefaRow);
}

export async function pgGetFaltasByDisciplina(
  disciplinaId: string
): Promise<FaltaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM faltas
     WHERE user_id = $1 AND curso_id = $2 AND LOWER(disciplina_id) = LOWER($3)
     ORDER BY data, id`,
    [userId, cursoId(), disciplinaId]
  );
  return result.rows.map(mapFaltaRow);
}

export async function pgGetGrupoByDisciplina(
  disciplinaId: string
): Promise<GrupoMembroRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM grupo_membros
     WHERE user_id = $1 AND curso_id = $2 AND LOWER(disciplina_id) = LOWER($3)
     ORDER BY id`,
    [userId, cursoId(), disciplinaId]
  );
  return result.rows.map((row) => ({
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    nome: String(row.nome),
    matricula: row.matricula != null ? String(row.matricula) : null,
    email: row.email != null ? String(row.email) : null,
    curso: row.curso != null ? String(row.curso) : null,
  }));
}

export function mapTarefaRow(row: Record<string, unknown>): TarefaRow {
  return {
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    titulo: String(row.titulo),
    descricao: row.descricao != null ? String(row.descricao) : null,
    data_inicio: row.data_inicio != null ? String(row.data_inicio) : null,
    data_fim: row.data_fim != null ? String(row.data_fim) : null,
    hora_fim: row.hora_fim != null ? String(row.hora_fim) : null,
    tipo: row.tipo as TarefaRow["tipo"],
    possui_nota: Number(row.possui_nota ?? 0),
    concluida: Number(row.concluida ?? 0),
    manual: Number(row.manual ?? 0),
    concluida_override:
      row.concluida_override != null ? Number(row.concluida_override) : undefined,
    instrucoes: row.instrucoes != null ? String(row.instrucoes) : null,
    entregaveis: row.entregaveis != null ? String(row.entregaveis) : null,
    pontuacao_maxima:
      row.pontuacao_maxima != null ? Number(row.pontuacao_maxima) : null,
    sigaa_link_id:
      row.sigaa_link_id != null ? String(row.sigaa_link_id) : null,
  };
}

export function mapFaltaRow(row: Record<string, unknown>): FaltaRow {
  return {
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    data: String(row.data),
    status: row.status as FaltaRow["status"],
    quantidade: row.quantidade != null ? Number(row.quantidade) : undefined,
    manual: row.manual != null ? Number(row.manual) : undefined,
    status_override:
      row.status_override != null ? Number(row.status_override) : undefined,
  };
}

export function mapNotaRow(row: Record<string, unknown>): NotaRow {
  return {
    id: Number(row.id),
    disciplina_id: String(row.disciplina_id),
    avaliacao_nome: String(row.avaliacao_nome),
    nota_maxima: row.nota_maxima != null ? Number(row.nota_maxima) : null,
    nota_obtida: row.nota_obtida != null ? Number(row.nota_obtida) : null,
    manual: Number(row.manual ?? 0),
    nota_override:
      row.nota_override != null ? Number(row.nota_override) : undefined,
    nota_extra: row.nota_extra != null ? Number(row.nota_extra) : undefined,
  };
}

export async function pgGetNotasByDisciplina(
  disciplinaId: string
): Promise<NotaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM notas
     WHERE user_id = $1 AND curso_id = $2 AND LOWER(disciplina_id) = LOWER($3)
     ORDER BY id`,
    [userId, cursoId(), disciplinaId]
  );
  return result.rows.map(mapNotaRow);
}

/** Todas as notas do usuário no curso ativo (bulk — evita N+1 por disciplina). */
export async function pgGetAllNotas(): Promise<NotaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM notas
     WHERE user_id = $1 AND curso_id = $2
     ORDER BY disciplina_id, id`,
    [userId, cursoId()]
  );
  return result.rows.map(mapNotaRow);
}

/** Todas as faltas do usuário no curso ativo (bulk — evita N+1 por disciplina). */
export async function pgGetAllFaltas(): Promise<FaltaRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT * FROM faltas
     WHERE user_id = $1 AND curso_id = $2
     ORDER BY disciplina_id, data, id`,
    [userId, cursoId()]
  );
  return result.rows.map(mapFaltaRow);
}

function mapTurmaOfertadaRow(row: Record<string, unknown>): TurmaOfertadaRow {
  return {
    id: Number(row.id),
    turma_sigaa_id: String(row.turma_sigaa_id),
    sigaa_componente:
      row.sigaa_componente != null ? String(row.sigaa_componente) : null,
    codigo_disciplina: String(row.codigo_disciplina),
    nome: String(row.nome),
    turma_codigo: row.turma_codigo != null ? String(row.turma_codigo) : null,
    semestre: String(row.semestre),
    codigo_horario:
      row.codigo_horario != null ? String(row.codigo_horario) : null,
    horario_exibicao:
      row.horario_exibicao != null ? String(row.horario_exibicao) : null,
    local: row.local != null ? String(row.local) : null,
    professor: row.professor != null ? String(row.professor) : null,
    vagas: row.vagas != null ? Number(row.vagas) : null,
    vagas_ocupadas:
      row.vagas_ocupadas != null ? Number(row.vagas_ocupadas) : null,
    carga_horaria:
      row.carga_horaria != null ? Number(row.carga_horaria) : null,
    situacao: String(row.situacao ?? "atendida"),
    tipo_turma: row.tipo_turma != null ? String(row.tipo_turma) : null,
    departamento: row.departamento != null ? String(row.departamento) : null,
    horario_indefinido: Number(row.horario_indefinido ?? 0),
    categoria: row.categoria != null ? String(row.categoria) : null,
    curso_id: row.curso_id != null ? String(row.curso_id) : null,
    synced_at: row.synced_at != null ? String(row.synced_at) : null,
  };
}

export function mapTarefaCalendarRow(row: Record<string, unknown>): TarefaCalendarRow {
  return {
    ...mapTarefaRow(row),
    disciplina_nome: String(row.disciplina_nome ?? ""),
    disciplina_apelido:
      row.disciplina_apelido != null ? String(row.disciplina_apelido) : null,
    cor: row.cor != null ? String(row.cor) : null,
  };
}

export function mapEventoCalendarioRow(
  row: Record<string, unknown>
): EventoCalendarioRow {
  return {
    id: Number(row.id),
    titulo: String(row.titulo),
    descricao: row.descricao != null ? String(row.descricao) : null,
    data: String(row.data),
    data_fim: row.data_fim != null ? String(row.data_fim) : null,
    hora_inicio: row.hora_inicio != null ? String(row.hora_inicio) : null,
    hora_fim: row.hora_fim != null ? String(row.hora_fim) : null,
    recorrencia: (row.recorrencia != null
      ? String(row.recorrencia)
      : "none") as EventoCalendarioRow["recorrencia"],
    recorrencia_ate:
      row.recorrencia_ate != null ? String(row.recorrencia_ate) : null,
    recorrencia_dias:
      row.recorrencia_dias != null ? String(row.recorrencia_dias) : null,
    tipo: String(row.tipo) as EventoCalendarioRow["tipo"],
    disciplina_id: row.disciplina_id != null ? String(row.disciplina_id) : null,
    cor: row.cor != null ? String(row.cor) : null,
    concluida: Number(row.concluida ?? 0),
    manual: Number(row.manual ?? 1),
    disciplina_nome:
      row.disciplina_nome != null ? String(row.disciplina_nome) : null,
    disciplina_apelido:
      row.disciplina_apelido != null ? String(row.disciplina_apelido) : null,
  };
}

/** Calendário acadêmico global — isolado ao portal SIGAA (evita vazamento UFCIMG → UEMG). */
export async function pgGetCalendarioAcademico(): Promise<
  CalendarioAcademicoRow[]
> {
  if (getInstituicaoForCurso(cursoId()).portalProvider !== "sigaa") {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT id, evento, data_inicio, data_fim, semestre
     FROM calendario_academico
     ORDER BY data_inicio`
  );
  return result.rows
    .map((row) => ({
      id: Number(row.id),
      evento: String(row.evento),
      data_inicio: String(row.data_inicio),
      data_fim: row.data_fim != null ? String(row.data_fim) : null,
      semestre: row.semestre != null ? String(row.semestre) : null,
    }))
    .filter(
      (row) =>
        isValidCalendarioEventoLabel(row.evento) &&
        isValidCalendarioIsoDate(row.data_inicio) &&
        (row.data_fim == null || isValidCalendarioIsoDate(row.data_fim))
    );
}

export async function pgGetTarefasForCalendar(): Promise<TarefaCalendarRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT t.*, d.nome AS disciplina_nome, s.apelido AS disciplina_apelido,
            s.cor AS cor
     FROM tarefas t
     JOIN disciplinas d
       ON d.curso_id = t.curso_id AND d.codigo = t.disciplina_id
     LEFT JOIN semestre_atual s
       ON s.user_id = t.user_id AND s.curso_id = t.curso_id
      AND s.disciplina_id = t.disciplina_id
     WHERE t.user_id = $1 AND t.curso_id = $2
       AND COALESCE(t.data_fim, t.data_inicio) IS NOT NULL
     ORDER BY COALESCE(t.data_fim, t.data_inicio), t.id`,
    [userId, cursoId()]
  );
  return result.rows.map(mapTarefaCalendarRow);
}

export async function pgGetEventosCalendario(): Promise<EventoCalendarioRow[]> {
  const userId = tenantUserId();
  if (!userId) {
    return [];
  }

  const result = await getPostgresPool().query(
    `SELECT e.*, d.nome AS disciplina_nome, s.apelido AS disciplina_apelido
     FROM eventos_calendario e
     LEFT JOIN disciplinas d
       ON d.curso_id = e.curso_id AND d.codigo = e.disciplina_id
     LEFT JOIN semestre_atual s
       ON s.user_id = e.user_id AND s.curso_id = e.curso_id
      AND s.disciplina_id = e.disciplina_id
     WHERE e.user_id = $1 AND e.curso_id = $2
     ORDER BY e.data, e.id`,
    [userId, cursoId()]
  );
  return result.rows.map(mapEventoCalendarioRow);
}

export async function pgGetTurmasOfertadas(
  semestre?: string
): Promise<TurmaOfertadaRow[]> {
  const pool = getPostgresPool();
  const trimmed = semestre?.trim();

  if (trimmed) {
    const result = await pool.query(
      `SELECT *
       FROM turmas_ofertadas
       WHERE curso_id = $1 AND semestre = $2
       ORDER BY nome, turma_codigo`,
      [cursoId(), trimmed]
    );
    return result.rows.map((row) => mapTurmaOfertadaRow(row));
  }

  const result = await pool.query(
    `SELECT *
     FROM turmas_ofertadas
     WHERE curso_id = $1
     ORDER BY semestre DESC, nome, turma_codigo`,
    [cursoId()]
  );
  return result.rows.map((row) => mapTurmaOfertadaRow(row));
}
