export const dynamic = "force-dynamic";

import { notFoundError, validationError } from "@/lib/api/errors";
import { apiSuccess } from "@/lib/api/response";
import { withDb } from "@/lib/api/with-db";
import { isPostgresBackend } from "@/lib/db/backend/config";
import {
  getDisciplinaByCodigo,
  getHistoricoByDisciplina,
  setManualHistoricoCompleted,
} from "@/lib/db/queries";
import {
  pgGetDisciplinaByCodigo,
  pgGetHistoricoByDisciplina,
} from "@/lib/db/postgres/queries-read";
import { pgSetManualHistoricoCompleted } from "@/lib/db/postgres/queries-write";
import { summarizeDisciplinaHistorico } from "@/lib/disciplinas/historico-status";

type RouteContext = { params: Promise<{ code: string }> };

export const PATCH = withDb(async (request, context: RouteContext) => {
  const { code } = await context.params;
  const decoded = decodeURIComponent(code).trim();
  if (!decoded) {
    throw validationError("Código da disciplina é obrigatório.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw validationError("Corpo JSON inválido.");
  }

  const completed =
    body && typeof body === "object"
      ? (body as Record<string, unknown>).completed
      : undefined;
  if (typeof completed !== "boolean") {
    throw validationError('Campo "completed" (boolean) é obrigatório.');
  }

  if (isPostgresBackend()) {
    const disciplina = await pgGetDisciplinaByCodigo(decoded);
    if (!disciplina) {
      throw notFoundError("Disciplina não encontrada no PPC do curso.");
    }
    await pgSetManualHistoricoCompleted(disciplina.codigo, completed);
    const rows = await pgGetHistoricoByDisciplina(disciplina.codigo);
    return apiSuccess({
      code: disciplina.codigo,
      historico: summarizeDisciplinaHistorico(rows),
    });
  }

  const disciplina = getDisciplinaByCodigo(decoded);
  if (!disciplina) {
    throw notFoundError("Disciplina não encontrada no PPC do curso.");
  }
  setManualHistoricoCompleted(disciplina.codigo, completed);
  const rows = getHistoricoByDisciplina(disciplina.codigo);
  return apiSuccess({
    code: disciplina.codigo,
    historico: summarizeDisciplinaHistorico(rows),
  });
});
