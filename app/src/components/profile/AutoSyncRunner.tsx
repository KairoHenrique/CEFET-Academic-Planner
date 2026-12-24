"use client";

import { useEffect, useRef } from "react";
import { usePerfil } from "@/hooks/usePerfil";
import { useAutoSync } from "@/hooks/useAutoSync";
import { useSync } from "@/hooks/useSync";
import { getSession } from "@/lib/auth/session";

/** Sync automático no primeiro acesso de contas ainda não sincronizadas. */
export function AutoSyncRunner() {
  const { data } = usePerfil();
  const sync = useSync();
  const triggeredRef = useRef(false);

  useAutoSync(data?.sync, sync.startSync, sync.syncing);

  useEffect(() => {
    if (data === undefined || data.profile !== null || sync.syncing) {
      return;
    }

    const session = getSession();
    if (!session) return;

    const baseKey = session.cpf?.trim() || session.username?.trim();
    if (!baseKey) return;

    const storageKey = `acme-hub:first-sync-triggered:${baseKey}:${session.cursoId ?? "default"}`;
    if (triggeredRef.current) return;

    try {
      if (sessionStorage.getItem(storageKey) === "1") {
        return;
      }
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // sessionStorage indisponível — ref ainda evita loop nesta montagem.
    }

    triggeredRef.current = true;
    void sync.startSync(undefined, {
      mode: "full",
      trigger: "first_login",
      background: false,
    });
  }, [data, sync]);

  return null;
}
