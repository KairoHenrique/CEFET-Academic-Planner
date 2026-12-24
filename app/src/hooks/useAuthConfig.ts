"use client";

import { useEffect, useState } from "react";
import { getAuthConfig } from "@/lib/api/client";
import { listInstituicoes } from "@/lib/auth/account/institution-catalog";
import type {
  AuthCursoOption,
  AuthInstituicaoOption,
} from "@/lib/types/auth-api";

export interface AuthConfigState {
  loading: boolean;
  mode: "cloud" | "sigaa";
  instituicoes: AuthInstituicaoOption[];
  cursos: AuthCursoOption[];
}

const FALLBACK_INSTITUICOES: AuthInstituicaoOption[] = listInstituicoes().map(
  (inst) => ({
    id: inst.id,
    label: inst.label,
    shortLabel: inst.shortLabel,
    campusLabel: inst.campusLabel,
    portalProvider: inst.portalProvider,
    portalLabel: inst.portalLabel,
    portalSyncAvailable: inst.portalSyncAvailable,
    hasRu: inst.hasRu,
  })
);

const DEFAULT_STATE: AuthConfigState = {
  loading: true,
  mode: "sigaa",
  instituicoes: [],
  cursos: [],
};

const AUTH_CONFIG_TIMEOUT_MS = 8_000;

function fallbackSigaaMode(): AuthConfigState {
  return {
    loading: false,
    mode: "sigaa",
    instituicoes: [],
    cursos: [],
  };
}

export function useAuthConfig(): AuthConfigState {
  const [state, setState] = useState<AuthConfigState>(DEFAULT_STATE);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      AUTH_CONFIG_TIMEOUT_MS
    );

    void getAuthConfig({ signal: controller.signal })
      .then((config) => {
        if (cancelled) return;
        setState({
          loading: false,
          mode: config.mode,
          instituicoes:
            config.instituicoes && config.instituicoes.length > 0
              ? config.instituicoes
              : FALLBACK_INSTITUICOES,
          cursos: config.cursos,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState(fallbackSigaaMode());
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  return state;
}
