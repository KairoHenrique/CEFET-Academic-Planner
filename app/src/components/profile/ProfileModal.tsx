"use client";

import { Modal } from "@/components/ui/Modal";
import { ProfileModalBody } from "@/components/profile/ProfileModalBody";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { saveSelectedInstituicaoId } from "@/lib/auth/selected-institution";
import {
  AVATAR_INITIALS_KEY,
  getSession,
  setSession,
} from "@/lib/auth/session";
import type { AppCursoId, AppInstituicaoId } from "@/lib/auth/account/types";
import type { NotificationPreferences, PerfilResponse } from "@/lib/types/perfil-api";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  data: PerfilResponse | undefined;
  loading: boolean;
}

export function ProfileModal({
  open,
  onClose,
  data,
  loading,
}: ProfileModalProps) {
  const { patchProfile, patchProfileAsync, isSaving, error } = useProfileSettings();

  const handleSaveAccount = async (input: {
    email?: string;
    phone?: string;
    instituicaoId?: AppInstituicaoId;
    cursoId?: AppCursoId;
    portalPassword?: string;
  }) => {
    const patch: {
      email?: string | null;
      phone?: string | null;
      instituicaoId?: AppInstituicaoId;
      cursoId?: AppCursoId;
      portalPassword?: string;
    } = {};

    if (input.email !== undefined) {
      patch.email = input.email.trim() || null;
    }
    if (input.phone !== undefined) {
      patch.phone = input.phone.trim() || null;
    }
    if (input.instituicaoId !== undefined && input.cursoId !== undefined) {
      patch.instituicaoId = input.instituicaoId;
      patch.cursoId = input.cursoId;
    }
    if (input.portalPassword !== undefined) {
      patch.portalPassword = input.portalPassword;
    }

    await patchProfileAsync(patch);

    if (input.cursoId && input.instituicaoId) {
      const current = getSession();
      if (current) {
        setSession({
          ...current,
          instituicaoId: input.instituicaoId,
          cursoId: input.cursoId,
        });
      }
      saveSelectedInstituicaoId(input.instituicaoId);
      try {
        localStorage.removeItem(AVATAR_INITIALS_KEY);
      } catch {
        // ignora
      }

      onClose();
      window.location.reload();
    }
  };

  const handleToggleNotification = (
    key: keyof NotificationPreferences,
    enabled: boolean
  ) => {
    patchProfile({ notifications: { [key]: enabled } });
  };

  return (
    <Modal open={open} onClose={onClose} title="Meu perfil">
      {loading && <p className="profile-modal-loading">Carregando perfil…</p>}
      {!loading && data && (
        <ProfileModalBody
          data={data}
          isSaving={isSaving}
          saveError={error}
          onSaveAccount={handleSaveAccount}
          onToggleNotification={handleToggleNotification}
          onClose={onClose}
        />
      )}
      {!loading && !data && (
        <p className="profile-modal-loading">Não foi possível carregar o perfil.</p>
      )}
    </Modal>
  );
}
