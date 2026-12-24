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

  const handleSaveContact = async (input: { email: string; phone: string }) => {
    await patchProfileAsync({
      email: input.email.trim() || null,
      phone: input.phone.trim() || null,
    });
  };

  const handleSwitchInstitution = async (input: {
    instituicaoId: AppInstituicaoId;
    cursoId: AppCursoId;
    portalPassword?: string;
  }) => {
    await patchProfileAsync({
      instituicaoId: input.instituicaoId,
      cursoId: input.cursoId,
      portalPassword: input.portalPassword,
    });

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
          onSaveContact={handleSaveContact}
          onSwitchInstitution={handleSwitchInstitution}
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
