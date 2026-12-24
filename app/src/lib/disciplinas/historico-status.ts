import type { HistoricoRow } from "@/lib/types/db";

export interface DisciplinaHistoricoDto {
  completed: boolean;
  manual: boolean;
  syncedCompleted: boolean;
  status: string | null;
  semestre: string | null;
}

function isApprovedStatus(status: string | null | undefined): boolean {
  if (!status) return false;
  const normalized = status.trim().toLowerCase();
  return (
    normalized === "aprovado" ||
    normalized === "apr" ||
    normalized === "aprn" ||
    normalized === "disp" ||
    normalized === "dispensado" ||
    normalized === "cump" ||
    normalized === "cumprido" ||
    normalized === "trans" ||
    normalized === "incorp" ||
    normalized === "incorporado"
  );
}

export function summarizeDisciplinaHistorico(
  rows: HistoricoRow[]
): DisciplinaHistoricoDto {
  const syncedApproved = rows.find(
    (row) => Number(row.manual ?? 0) === 0 && isApprovedStatus(row.status)
  );
  const manualApproved = rows.find(
    (row) => Number(row.manual ?? 0) === 1 && isApprovedStatus(row.status)
  );
  const fallback = rows[rows.length - 1];

  const syncedCompleted = Boolean(syncedApproved);
  const manual = Boolean(manualApproved);
  const representative = syncedApproved ?? manualApproved ?? fallback;

  return {
    completed: syncedCompleted || manual,
    manual,
    syncedCompleted,
    status: representative?.status ?? null,
    semestre: representative?.semestre ?? null,
  };
}
