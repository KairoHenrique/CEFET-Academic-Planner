import type { AppCursoId, AppInstituicaoId } from "@/lib/auth/account/types";
import { resolveInstituicaoIdForCurso } from "@/lib/auth/account/institution-catalog";

export const APP_CURSO_IDS: readonly AppCursoId[] = [
  "eng-computacao",
  "eng-mecatronica",
  "design-moda",
  "uemg-eng-computacao",
] as const;

const CURSO_LABELS: Record<AppCursoId, string> = {
  "eng-computacao": "Engenharia da Computação",
  "eng-mecatronica": "Engenharia Mecatrônica",
  "design-moda": "Design de Moda",
  "uemg-eng-computacao": "Engenharia da Computação",
};

export function isAppCursoId(value: string): value is AppCursoId {
  return (APP_CURSO_IDS as readonly string[]).includes(value);
}

export function resolveCursoLabel(cursoId: AppCursoId): string {
  return CURSO_LABELS[cursoId];
}

export function resolveCursoInstituicaoId(
  cursoId: AppCursoId
): AppInstituicaoId {
  return resolveInstituicaoIdForCurso(cursoId);
}

export function listCursosByInstituicao(
  instituicaoId: AppInstituicaoId
): readonly AppCursoId[] {
  return APP_CURSO_IDS.filter(
    (cursoId) => resolveCursoInstituicaoId(cursoId) === instituicaoId
  );
}
