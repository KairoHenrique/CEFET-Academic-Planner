import {
  DEFAULT_INSTITUICAO_ID,
  isAppInstituicaoId,
  type AppInstituicaoId,
} from "@/lib/auth/account/institution-catalog";

export const INSTITUTION_STORAGE_KEY = "acme-hub:selected-institution";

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
