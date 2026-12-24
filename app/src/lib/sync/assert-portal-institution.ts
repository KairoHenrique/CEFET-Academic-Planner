import { ApiError } from "@/lib/api/errors";
import { normalizeCpf } from "@/lib/auth/account/cpf";
import {
  getInstituicaoConfig,
  getInstituicaoForCurso,
  type AppInstituicaoId,
} from "@/lib/auth/account/institution-catalog";
import { findProfileByCpf } from "@/lib/auth/account/profile-repository";
import { isPostgresBackend } from "@/lib/db/backend/config";

export function isSigaaCursoId(cursoId: string | undefined): boolean {
  return getInstituicaoForCurso(cursoId).portalProvider === "sigaa";
}

export function assertSigaaPortalForProfile(profile: {
  instituicaoId?: AppInstituicaoId;
  cursoId?: string;
}): void {
  const instituicao = profile.instituicaoId
    ? getInstituicaoConfig(profile.instituicaoId)
    : getInstituicaoForCurso(profile.cursoId);

  if (instituicao.portalProvider !== "sigaa") {
    throw new ApiError(
      "VALIDATION_ERROR",
      `Sincronização automática com o ${instituicao.portalLabel} (${instituicao.shortLabel}) deve usar a rota /api/sync/${instituicao.portalProvider}.`,
      422
    );
  }
}

export function assertLyceumPortalForProfile(profile: {
  instituicaoId?: AppInstituicaoId;
  cursoId?: string;
}): void {
  const instituicao = profile.instituicaoId
    ? getInstituicaoConfig(profile.instituicaoId)
    : getInstituicaoForCurso(profile.cursoId);

  if (instituicao.portalProvider !== "lyceum") {
    throw new ApiError(
      "VALIDATION_ERROR",
      `Conta ${instituicao.shortLabel} usa o portal ${instituicao.portalLabel}, não o Lyceum.`,
      422
    );
  }
}

export async function assertSigaaPortalForCpf(cpf: string): Promise<void> {
  if (!isPostgresBackend()) return;
  const normalized = normalizeCpf(cpf);
  if (!/^\d{11}$/.test(normalized)) return;

  const profile = await findProfileByCpf(normalized);
  if (!profile) return;

  assertSigaaPortalForProfile(profile);
}
