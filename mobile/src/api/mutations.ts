import type {
  AttendanceSummary,
  CalendarEvent,
  IntegralizacaoResponse,
  PatchHistoricoResponse,
  SubjectDetailResponse,
  SyncQueueEnqueueResponse,
} from "@acme/api-contracts";
import { ApiClientError, requestForm, requestJson } from "../auth/api";
import { getSession } from "../auth/session";
import { clearAcademicCache } from "../cache/academic-cache";

export async function toggleTarefa(
  id: number,
  concluida: boolean
): Promise<unknown> {
  return requestJson(`/api/tarefas/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "toggle", concluida }),
  });
}

export async function submitTarefaToSigaa(
  id: number,
  form: FormData
): Promise<{
  submissionId: string;
  status: string;
  message: string;
  deviceRequired?: boolean;
  sigaaLinkId?: string;
  tarefaTitulo?: string;
}> {
  return requestForm(`/api/tarefas/${id}/submit`, form, { method: "POST" });
}

export async function completeDeviceTaskSubmission(
  id: number,
  body: { submissionId: string; ok: boolean; errorMessage?: string }
): Promise<{ submissionId: string; status: string }> {
  return requestJson(`/api/tarefas/${id}/submit/device-complete`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getTaskSubmissionStatus(
  id: number,
  submissionId: string
): Promise<{
  submissionId: string;
  status: "queued" | "running" | "completed" | "failed";
  errorMessage: string | null;
  tarefaId: number;
}> {
  const query = new URLSearchParams({ submissionId });
  return requestJson(`/api/tarefas/${id}/submit?${query.toString()}`, {
    method: "GET",
  });
}

export async function deleteTarefa(id: number): Promise<unknown> {
  return requestJson(`/api/tarefas/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "delete" }),
  });
}

export async function createTarefa(
  code: string,
  body: {
    titulo: string;
    data_fim: string;
    hora_fim?: string;
    tipo?: "individual" | "grupo";
    descricao?: string;
  }
): Promise<unknown> {
  return requestJson(`/api/disciplinas/${encodeURIComponent(code)}/tarefas`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateNotaScore(
  code: string,
  id: number,
  nota_obtida: number | null
): Promise<{ evaluations: unknown; grade: number | null }> {
  return requestJson(`/api/disciplinas/${encodeURIComponent(code)}/notas`, {
    method: "PATCH",
    body: JSON.stringify({ action: "update", id, nota_obtida }),
  });
}

export async function addNota(
  code: string,
  body: {
    avaliacao_nome: string;
    nota_maxima: number;
    nota_obtida?: number | null;
    nota_extra?: boolean;
  }
): Promise<{ evaluations: unknown; grade: number | null }> {
  return requestJson(`/api/disciplinas/${encodeURIComponent(code)}/notas`, {
    method: "PATCH",
    body: JSON.stringify({ action: "add", ...body }),
  });
}

export async function updateFaltaStatus(
  code: string,
  id: number,
  status: "presente" | "falta" | "nao_registrada"
): Promise<{ attendance: AttendanceSummary; subject?: SubjectDetailResponse["subject"] }> {
  return requestJson(`/api/disciplinas/${encodeURIComponent(code)}/faltas`, {
    method: "PATCH",
    body: JSON.stringify({ action: "update", id, status }),
  });
}

export async function createCalendarEvent(body: {
  title: string;
  date: string;
  type: string;
  dateEnd?: string | null;
  timeStart?: string | null;
  timeEnd?: string | null;
  description?: string;
  subjectCode?: string | null;
  recurrence?: "none" | "daily" | "weekly";
  recurrenceDays?: number[];
  color?: string | null;
}): Promise<CalendarEvent> {
  return requestJson("/api/calendar/events", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function toggleCalendarEvent(
  id: string,
  done: boolean
): Promise<CalendarEvent> {
  return requestJson(`/api/calendar/events/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "toggle", done }),
  });
}

export async function deleteCalendarEvent(id: string): Promise<unknown> {
  return requestJson(`/api/calendar/events/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "delete" }),
  });
}

export async function postIntegralizacaoHours(body: {
  tipoCh: string;
  horas: number;
}): Promise<IntegralizacaoResponse> {
  return requestJson("/api/integralizacao", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function enqueueSync(body?: {
  username?: string;
  password?: string;
  mode?: "lite" | "full";
  trigger?: "manual" | "auto" | "first_login";
}): Promise<SyncQueueEnqueueResponse> {
  const session = getSession();
  const username = body?.username ?? session?.cpf;
  if (!username) {
    throw new ApiClientError("Sessão inválida.", 401, "UNAUTHORIZED");
  }
  return requestJson<SyncQueueEnqueueResponse>("/api/sync/queue", {
    method: "POST",
    body: JSON.stringify({
      username,
      password: body?.password,
      mode: body?.mode ?? "lite",
      trigger: body?.trigger ?? "manual",
      lane: "normal",
    }),
  });
}

export async function fetchMapaGrafo(): Promise<{
  curso: string;
  historicoSynced: boolean;
  statusLabels: Record<string, string>;
  layout: {
    columnGap: number;
    rowGap: number;
    nodeWidth: number;
  };
  nodes: Array<{
    id: string;
    position: { x: number; y: number };
    data: {
      code: string;
      name: string;
      shortLabel: string;
      status: string;
      period: number;
      ch: number;
      blockedBy?: string;
      chRemaining?: number;
    };
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    kind: "pre" | "co";
    strokeStyle: "solid" | "dashed";
  }>;
}> {
  return requestJson("/api/mapa/grafo");
}

export async function checkChoques(turmaSigaaIds: string[]): Promise<{
  ok: true;
  hasConflicts: boolean;
  conflicts: Array<{
    turmaSigaaIdA: string;
    codeA?: string;
    nameA?: string;
    turmaSigaaIdB: string;
    codeB?: string;
    nameB?: string;
    cells?: Array<{ dayIdx: number; slotIdx: number; horario?: string }>;
  }>;
  invalidTurmaIds: string[];
}> {
  return requestJson("/api/simulador/choques", {
    method: "POST",
    body: JSON.stringify({ turmaSigaaIds }),
  });
}

export async function listSimulacoes(): Promise<{
  ok: true;
  items: Array<{
    id: string | number;
    titulo: string;
    semestre: string;
    turmaCount?: number;
    totalCh?: number;
  }>;
}> {
  return requestJson("/api/simulador/simulacoes");
}

export async function getSimulacao(id: string | number): Promise<{
  ok: true;
  simulation: {
    id: string | number;
    titulo: string;
    semestre: string;
    payload: { semestre: string; turmaSigaaIds: string[] };
  };
}> {
  return requestJson(`/api/simulador/simulacoes/${id}`);
}

export async function saveSimulacao(body: {
  titulo: string;
  turmaSigaaIds: string[];
  semestre?: string;
}): Promise<unknown> {
  return requestJson("/api/simulador/simulacoes", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function deleteSimulacao(id: string | number): Promise<unknown> {
  return requestJson(`/api/simulador/simulacoes/${id}`, {
    method: "DELETE",
  });
}

export async function patchAppearance(
  code: string,
  body: Record<string, unknown>
): Promise<unknown> {
  return requestJson(
    `/api/disciplinas/${encodeURIComponent(code)}/appearance`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
}

export interface TurmaSelecionadaItem {
  turmaCodigo: string | null;
  codigoDisciplina: string;
  sigaaComponente: string;
  nome: string;
  codigoHorario?: string | null;
  local?: string | null;
}

export async function postTurmasSelecionadasSync(): Promise<{
  ok: boolean;
  turmas: TurmaSelecionadaItem[];
}> {
  const session = getSession();
  if (!session?.cpf) {
    throw new ApiClientError(
      "Faça login para buscar turmas selecionadas.",
      401,
      "UNAUTHORIZED"
    );
  }
  return requestJson("/api/sync/turmas-selecionadas", {
    method: "POST",
    body: JSON.stringify({
      username: session.cpf,
      mode: "incremental",
    }),
  });
}

export async function markNotificationsAsRead(
  fingerprints: string[]
): Promise<unknown> {
  if (fingerprints.length === 0) return { success: true, skipped: true };
  return requestJson("/api/notifications/read", {
    method: "POST",
    body: JSON.stringify({ fingerprints }),
  });
}

export async function patchDisciplinaHistorico(
  code: string,
  completed: boolean
): Promise<PatchHistoricoResponse> {
  const result = await requestJson<PatchHistoricoResponse>(
    `/api/disciplinas/${encodeURIComponent(code)}/historico`,
    {
      method: "PATCH",
      body: JSON.stringify({ completed }),
    }
  );
  const session = getSession();
  if (session?.userId) {
    await clearAcademicCache(session.userId).catch(() => undefined);
  }
  return result;
}

