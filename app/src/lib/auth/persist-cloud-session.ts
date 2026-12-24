import type { AccountAuthResult } from "@/lib/auth/account/types";
import { resolveInstituicaoIdForCurso } from "@/lib/auth/account/institution-catalog";
import {
  saveSelectedCursoId,
  saveSelectedInstituicaoId,
} from "@/lib/auth/selected-institution";
import {
  AVATAR_INITIALS_KEY,
  setSession,
  type AuthSession,
} from "@/lib/auth/session";

export function persistCloudAuthSession(result: AccountAuthResult): AuthSession {
  const instituicaoId =
    result.profile.instituicaoId ??
    resolveInstituicaoIdForCurso(result.profile.cursoId);
  const session: AuthSession = {
    mode: "cloud",
    username: result.profile.cpf,
    cpf: result.profile.cpf,
    email: result.profile.email,
    instituicaoId,
    cursoId: result.profile.cursoId,
    savePassword: false,
    loggedAt: new Date().toISOString(),
    accessToken: result.session.accessToken,
    refreshToken: result.session.refreshToken,
    expiresAt: result.session.expiresAt,
  };
  setSession(session);
  saveSelectedInstituicaoId(instituicaoId);
  saveSelectedCursoId(result.profile.cursoId);
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(AVATAR_INITIALS_KEY);
    } catch {
      // ignora
    }
    try {
      sessionStorage.removeItem(
        `acme-hub:first-sync-triggered:${result.profile.cpf}:${result.profile.cursoId}`
      );
    } catch {
      // ignora
    }
  }
  return session;
}
