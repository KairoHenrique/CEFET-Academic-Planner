import { validationError } from "@/lib/api/errors";
import { resolveInstituicaoIdForCurso } from "@/lib/auth/account/institution-catalog";
import {
  updateProfileContact,
  updateProfileInstitutionAndCourse,
} from "@/lib/auth/account/profile-repository";
import { runWithQueryCursoId } from "@/lib/auth/account/query-curso-context";
import type { AppProfileRecord } from "@/lib/auth/account/types";
import {
  persistServerSigaaCredentials,
  sealServerSigaaPassword,
} from "@/lib/crypto/server-sigaa-credential-store";
import { buildPerfilCloud } from "@/lib/perfil/build-perfil-cloud";
import {
  normalizeOptionalEmail,
  normalizeOptionalPhone,
} from "@/lib/perfil/normalize-contact-patch";
import { pgMergeNotificationPreferences } from "@/lib/notifications/notification-preferences-store";
import { pgMergeSubjectPriorities } from "@/lib/priority/subject-priorities-store";
import type { PatchPerfilBody, PerfilResponse } from "@/lib/types/perfil-api";

export async function patchPerfilCloud(
  profile: AppProfileRecord,
  body: PatchPerfilBody
): Promise<PerfilResponse> {
  const hasAccountPatch = body.email !== undefined || body.phone !== undefined;
  const hasInstitutionPatch = body.cursoId !== undefined;
  const hasPortalPasswordPatch = Boolean(body.portalPassword?.trim());
  const hasNotificationPatch = body.notifications !== undefined;
  const hasPriorityPatch = body.subjectPriorities !== undefined;

  if (
    !hasAccountPatch &&
    !hasInstitutionPatch &&
    !hasPortalPasswordPatch &&
    !hasNotificationPatch &&
    !hasPriorityPatch
  ) {
    throw validationError("Nenhuma alteração informada.");
  }

  let updatedProfile = profile;

  if (hasAccountPatch) {
    updatedProfile = await updateProfileContact(profile.userId, {
      email:
        body.email !== undefined
          ? normalizeOptionalEmail(body.email)
          : undefined,
      telefone:
        body.phone !== undefined
          ? normalizeOptionalPhone(body.phone)
          : undefined,
    });
  }

  if (hasInstitutionPatch && body.cursoId) {
    const nextCursoId = body.cursoId;
    const nextInstituicaoId = resolveInstituicaoIdForCurso(nextCursoId);
    const changed =
      nextCursoId !== updatedProfile.cursoId ||
      nextInstituicaoId !== updatedProfile.instituicaoId;
    const sigaaPasswordEnc = body.portalPassword?.trim()
      ? sealServerSigaaPassword(body.portalPassword)
      : undefined;

    updatedProfile = await updateProfileInstitutionAndCourse(
      updatedProfile.userId,
      {
        instituicaoId: nextInstituicaoId,
        cursoId: nextCursoId,
        sigaaPasswordEnc,
        clearCrossInstitutionState: changed,
      }
    );
  } else if (hasPortalPasswordPatch && body.portalPassword) {
    await persistServerSigaaCredentials(
      updatedProfile.cpf,
      body.portalPassword
    );
  }

  if (hasNotificationPatch && body.notifications) {
    await pgMergeNotificationPreferences(
      updatedProfile.userId,
      body.notifications
    );
  }

  if (hasPriorityPatch && body.subjectPriorities) {
    await pgMergeSubjectPriorities(
      updatedProfile.userId,
      body.subjectPriorities
    );
  }

  return runWithQueryCursoId(updatedProfile.cursoId, () =>
    buildPerfilCloud(updatedProfile)
  );
}
