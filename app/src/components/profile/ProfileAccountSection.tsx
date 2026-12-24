"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { PlannerSelect } from "@/components/ui/PlannerSelect";
import {
  listCursosByInstituicao,
  resolveCursoLabel,
} from "@/lib/auth/account/curso-catalog";
import {
  DEFAULT_INSTITUICAO_ID,
  getInstituicaoConfig,
  listInstituicoes,
} from "@/lib/auth/account/institution-catalog";
import type { AppCursoId, AppInstituicaoId } from "@/lib/auth/account/types";
import type { PerfilAccount, PerfilAluno } from "@/lib/types/perfil-api";
import { formatCpf, formatPhone } from "@/lib/perfil/format-profile-value";

interface ProfileInfoRowProps {
  label: string;
  value: string;
  hint?: string;
}

function ProfileInfoRow({ label, value, hint }: ProfileInfoRowProps) {
  return (
    <div className="profile-info-row">
      <dt className="profile-info-label">{label}</dt>
      <dd className="profile-info-value">{value}</dd>
      {hint ? <dd className="profile-info-hint">{hint}</dd> : null}
    </div>
  );
}

interface ProfileAccountSectionProps {
  profile: PerfilAluno | null;
  account: PerfilAccount;
  isSaving: boolean;
  onSaveContact: (input: { email: string; phone: string }) => Promise<void>;
  onSwitchInstitution?: (input: {
    instituicaoId: AppInstituicaoId;
    cursoId: AppCursoId;
    portalPassword?: string;
  }) => Promise<void>;
}

export function ProfileAccountSection({
  profile,
  account,
  isSaving,
  onSaveContact,
  onSwitchInstitution,
}: ProfileAccountSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftEmail, setDraftEmail] = useState(account.email ?? "");
  const [draftPhone, setDraftPhone] = useState(account.phone ?? "");

  const currentInstituicaoId: AppInstituicaoId =
    account.instituicaoId ?? DEFAULT_INSTITUICAO_ID;
  const currentInstituicao = getInstituicaoConfig(currentInstituicaoId);
  const currentCursoId: AppCursoId =
    account.cursoId ??
    listCursosByInstituicao(currentInstituicaoId)[0] ??
    "eng-computacao";

  const [isSwitching, setIsSwitching] = useState(false);
  const [draftInstituicaoId, setDraftInstituicaoId] =
    useState<AppInstituicaoId>(currentInstituicaoId);
  const [draftCursoId, setDraftCursoId] = useState<AppCursoId>(currentCursoId);
  const [draftPortalPassword, setDraftPortalPassword] = useState("");

  useEffect(() => {
    if (!isEditing) {
      setDraftEmail(account.email ?? "");
      setDraftPhone(account.phone ?? "");
    }
  }, [account.email, account.phone, isEditing]);

  useEffect(() => {
    if (!isSwitching) {
      setDraftInstituicaoId(currentInstituicaoId);
      setDraftCursoId(currentCursoId);
      setDraftPortalPassword("");
    }
  }, [currentInstituicaoId, currentCursoId, isSwitching]);

  const instituicaoOptions = useMemo(
    () =>
      listInstituicoes().map((inst) => ({
        value: inst.id,
        label: inst.label,
      })),
    []
  );

  const cursoOptions = useMemo(
    () =>
      listCursosByInstituicao(draftInstituicaoId).map((id) => ({
        value: id,
        label: resolveCursoLabel(id),
      })),
    [draftInstituicaoId]
  );

  const draftInstituicao = getInstituicaoConfig(draftInstituicaoId);

  const handleDraftInstituicaoChange = (next: AppInstituicaoId) => {
    setDraftInstituicaoId(next);
    const cursos = listCursosByInstituicao(next);
    if (!cursos.includes(draftCursoId) && cursos[0]) {
      setDraftCursoId(cursos[0]);
    }
  };

  const handleSave = async () => {
    try {
      await onSaveContact({ email: draftEmail, phone: draftPhone });
      setIsEditing(false);
    } catch {
      // Erro exibido pelo modal pai.
    }
  };

  const handleSaveInstitution = async () => {
    if (!onSwitchInstitution) return;
    try {
      await onSwitchInstitution({
        instituicaoId: draftInstituicaoId,
        cursoId: draftCursoId,
        portalPassword: draftPortalPassword.trim()
          ? draftPortalPassword
          : undefined,
      });
      setIsSwitching(false);
      setDraftPortalPassword("");
    } catch {
      // Erro exibido pelo modal pai.
    }
  };

  return (
    <section className="profile-modal-section" aria-labelledby="profile-dados-title">
      <div className="profile-section-heading">
        <h3 id="profile-dados-title" className="profile-modal-section-title">
          Dados da conta
        </h3>
        {!isEditing ? (
          <button
            type="button"
            className="profile-edit-link"
            onClick={() => {
              setIsSwitching(false);
              setIsEditing(true);
            }}
            disabled={isSaving}
          >
            <Icon name="edit" size={12} />
            Editar contato
          </button>
        ) : (
          <div className="profile-contact-actions">
            <button
              type="button"
              className="profile-edit-link"
              onClick={() => void handleSave()}
              disabled={isSaving}
            >
              {isSaving ? "Salvando…" : "Salvar"}
            </button>
            <button
              type="button"
              className="profile-cancel-link"
              onClick={() => setIsEditing(false)}
              disabled={isSaving}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {isEditing ? (
        <div className="profile-contact-edit">
          <Input
            label="E-mail da conta"
            type="email"
            value={draftEmail}
            onChange={(event) => setDraftEmail(event.target.value)}
            placeholder="seu@email.com"
            disabled={isSaving}
          />
          <Input
            label="Celular"
            type="tel"
            inputMode="tel"
            value={draftPhone}
            onChange={(event) => setDraftPhone(event.target.value)}
            placeholder="(31) 99999-9999"
            disabled={isSaving}
          />
        </div>
      ) : null}

      <dl className="profile-info-list">
        <ProfileInfoRow label="Instituição" value={currentInstituicao.label} />
        <ProfileInfoRow label="Matrícula" value={profile?.matricula ?? "—"} />
        <ProfileInfoRow label="CPF" value={formatCpf(account.cpf)} />
        <ProfileInfoRow
          label="E-mail da conta"
          value={account.email ?? "Não informado"}
        />
        <ProfileInfoRow label="Celular" value={formatPhone(account.phone)} />
        <ProfileInfoRow
          label="Curso"
          value={profile?.curso ?? resolveCursoLabel(currentCursoId)}
        />
      </dl>

      {onSwitchInstitution && account.instituicaoId ? (
        <div style={{ marginTop: 14 }}>
          {!isSwitching ? (
            <button
              type="button"
              className="profile-edit-link"
              onClick={() => {
                setIsEditing(false);
                setIsSwitching(true);
              }}
              disabled={isSaving}
            >
              <Icon name="sync" size={12} />
              Trocar faculdade / curso
            </button>
          ) : (
            <div className="profile-contact-edit" style={{ marginTop: 8 }}>
              <PlannerSelect
                id="profile-instituicao"
                label="Instituição"
                value={draftInstituicaoId}
                options={instituicaoOptions}
                fullWidth
                onChange={handleDraftInstituicaoChange}
              />
              <PlannerSelect
                id="profile-curso"
                label="Curso"
                value={draftCursoId}
                options={cursoOptions}
                fullWidth
                onChange={setDraftCursoId}
              />
              <PasswordInput
                label={`Senha do ${draftInstituicao.portalLabel} (opcional)`}
                autoComplete="new-password"
                value={draftPortalPassword}
                onChange={(event) => setDraftPortalPassword(event.target.value)}
                placeholder={`Informe se a senha do ${draftInstituicao.portalLabel} for diferente`}
                disabled={isSaving}
              />
              <p className="form-hint" style={{ margin: 0 }}>
                Os dados de cada curso ficam isolados. Após trocar, clique em{" "}
                <strong>Sync {draftInstituicao.portalLabel}</strong> para importar o novo portal.
              </p>
              <div className="profile-contact-actions" style={{ marginTop: 4 }}>
                <button
                  type="button"
                  className="profile-edit-link"
                  onClick={() => void handleSaveInstitution()}
                  disabled={isSaving}
                >
                  {isSaving ? "Salvando…" : "Salvar troca"}
                </button>
                <button
                  type="button"
                  className="profile-cancel-link"
                  onClick={() => setIsSwitching(false)}
                  disabled={isSaving}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
