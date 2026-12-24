import {
  isAppCursoId,
  listCursosByInstituicao,
} from "@/lib/auth/account/curso-catalog";
import {
  DEFAULT_INSTITUICAO_ID,
  isAppInstituicaoId,
  type AppInstituicaoId,
} from "@/lib/auth/account/institution-catalog";
import type { AppCursoId } from "@/lib/auth/account/types";

export const INSTITUTION_STORAGE_KEY = "acme-hub:selected-institution";
export const CURSO_STORAGE_KEY = "acme-hub:selected-curso";

export function getSavedInstituicaoId(): AppInstituicaoId {
  if (typeof window === "undefined") {
    return DEFAULT_INSTITUICAO_ID;
  }
  try {
    const raw = window.localStorage.getItem(INSTITUTION_STORAGE_KEY)?.trim();
    if (raw && isAppInstituicaoId(raw)) {
      return raw;
    }
  } catch {
    // localStorage indisponível
  }
  return DEFAULT_INSTITUICAO_ID;
}

export function saveSelectedInstituicaoId(id: AppInstituicaoId): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(INSTITUTION_STORAGE_KEY, id);
  } catch {
    // localStorage indisponível
  }
}

export function getSavedCursoId(instituicaoId: AppInstituicaoId): AppCursoId {
  const cursos = listCursosByInstituicao(instituicaoId);
  const fallback = cursos[0] ?? "eng-computacao";
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(CURSO_STORAGE_KEY)?.trim();
    if (raw && isAppCursoId(raw) && cursos.includes(raw)) {
      return raw;
    }
  } catch {
    // localStorage indisponível
  }
  return fallback;
}

export function saveSelectedCursoId(cursoId: AppCursoId): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(CURSO_STORAGE_KEY, cursoId);
  } catch {
    // localStorage indisponível
  }
}
