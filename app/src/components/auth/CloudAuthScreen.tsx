"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthModeTabs } from "@/components/auth/AuthModeTabs";
import { CloudLoginForm } from "@/components/auth/CloudLoginForm";
import { LoginCard } from "@/components/auth/LoginCard";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { LegalFooterLinks } from "@/components/legal/LegalFooterLinks";
import { PlannerSelect } from "@/components/ui/PlannerSelect";
import {
  DEFAULT_INSTITUICAO_ID,
  getInstituicaoConfig,
  listInstituicoes,
  type AppInstituicaoId,
} from "@/lib/auth/account/institution-catalog";
import type { AppCursoId } from "@/lib/auth/account/types";
import {
  getSavedCursoId,
  getSavedInstituicaoId,
  saveSelectedCursoId,
  saveSelectedInstituicaoId,
} from "@/lib/auth/selected-institution";
import type {
  AuthCursoOption,
  AuthInstituicaoOption,
} from "@/lib/types/auth-api";

interface CloudAuthScreenProps {
  instituicoes?: readonly AuthInstituicaoOption[];
  cursos: readonly AuthCursoOption[];
}

type AuthPanelMode = "login" | "register";

export function CloudAuthScreen({
  instituicoes,
  cursos,
}: CloudAuthScreenProps) {
  const searchParams = useSearchParams();
  const [panel, setPanel] = useState<AuthPanelMode>("login");
  const [instituicaoId, setInstituicaoId] = useState<AppInstituicaoId>(
    DEFAULT_INSTITUICAO_ID
  );
  const [cursoId, setCursoId] = useState<AppCursoId>("eng-computacao");

  useEffect(() => {
    if (searchParams.get("mode") === "register") {
      setPanel("register");
    }
  }, [searchParams]);

  useEffect(() => {
    const savedInst = getSavedInstituicaoId();
    setInstituicaoId(savedInst);
    setCursoId(getSavedCursoId(savedInst));
  }, []);

  const availableInstituicoes = useMemo<AuthInstituicaoOption[]>(() => {
    if (instituicoes && instituicoes.length > 0) {
      return [...instituicoes];
    }
    return listInstituicoes().map((inst) => ({
      id: inst.id,
      label: inst.label,
      shortLabel: inst.shortLabel,
      campusLabel: inst.campusLabel,
      portalProvider: inst.portalProvider,
      portalLabel: inst.portalLabel,
      portalSyncAvailable: inst.portalSyncAvailable,
      hasRu: inst.hasRu,
    }));
  }, [instituicoes]);

  const selectedInstituicao = useMemo<AuthInstituicaoOption>(() => {
    const found = availableInstituicoes.find(
      (item) => item.id === instituicaoId
    );
    if (found) return found;
    const fallback = getInstituicaoConfig(instituicaoId);
    return {
      id: fallback.id,
      label: fallback.label,
      shortLabel: fallback.shortLabel,
      campusLabel: fallback.campusLabel,
      portalProvider: fallback.portalProvider,
      portalLabel: fallback.portalLabel,
      portalSyncAvailable: fallback.portalSyncAvailable,
      hasRu: fallback.hasRu,
    };
  }, [availableInstituicoes, instituicaoId]);

  const instituicaoOptions = useMemo(
    () =>
      availableInstituicoes.map((inst) => ({
        value: inst.id,
        label: inst.label,
      })),
    [availableInstituicoes]
  );

  const filteredCursos = useMemo(
    () => cursos.filter((curso) => curso.instituicaoId === instituicaoId),
    [cursos, instituicaoId]
  );

  const effectiveCursoId = useMemo<AppCursoId>(() => {
    if (filteredCursos.some((curso) => curso.id === cursoId)) {
      return cursoId;
    }
    return filteredCursos[0]?.id ?? getSavedCursoId(instituicaoId);
  }, [filteredCursos, cursoId, instituicaoId]);

  const handleInstituicaoChange = (next: AppInstituicaoId) => {
    setInstituicaoId(next);
    saveSelectedInstituicaoId(next);
    const nextCursos = cursos.filter((curso) => curso.instituicaoId === next);
    const saved = getSavedCursoId(next);
    const nextCurso =
      nextCursos.some((curso) => curso.id === saved)
        ? saved
        : nextCursos[0]?.id ?? saved;
    setCursoId(nextCurso);
    saveSelectedCursoId(nextCurso);
  };

  const handleCursoChange = (next: AppCursoId) => {
    setCursoId(next);
    saveSelectedCursoId(next);
  };

  const portalLabel = selectedInstituicao.portalLabel;
  const subtitle =
    panel === "register"
      ? `Cadastre-se com CPF e senha do ${portalLabel}.`
      : `Entre com CPF e senha do ${portalLabel}.`;

  return (
    <LoginCard
      institutionLabel={selectedInstituicao.shortLabel}
      subtitle={subtitle}
      foot={<LegalFooterLinks />}
    >
      <div className="form-field" style={{ marginBottom: 16 }}>
        <PlannerSelect
          id="auth-instituicao"
          label="Instituição"
          value={instituicaoId}
          options={instituicaoOptions}
          fullWidth
          onChange={handleInstituicaoChange}
        />
      </div>
      <AuthModeTabs mode={panel} onChange={setPanel} />
      {panel === "login" ? (
        <CloudLoginForm
          instituicao={selectedInstituicao}
          cursos={filteredCursos}
          cursoId={effectiveCursoId}
          onCursoChange={handleCursoChange}
        />
      ) : (
        <RegisterForm
          instituicao={selectedInstituicao}
          cursos={filteredCursos}
          cursoId={effectiveCursoId}
          onCursoChange={handleCursoChange}
        />
      )}
    </LoginCard>
  );
}
