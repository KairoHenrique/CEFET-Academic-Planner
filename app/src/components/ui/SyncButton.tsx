"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { SyncProgress } from "@/components/ui/SyncProgress";
import {
  getInstituicaoConfig,
  getInstituicaoForCurso,
  type AppInstituicaoConfig,
} from "@/lib/auth/account/institution-catalog";
import { getSyncCredentials, saveSyncCredentials } from "@/lib/auth/credentials";
import { needsSyncPassword } from "@/lib/auth/sync-session";
import { getSession, isCloudSession } from "@/lib/auth/session";
import { useSync } from "@/hooks/useSync";

export function SyncButton() {
  const sync = useSync();
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [instituicao, setInstituicao] = useState<AppInstituicaoConfig>(() =>
    getInstituicaoConfig("ufcimg-div")
  );

  useEffect(() => {
    const session = getSession();
    const resolved = session?.instituicaoId
      ? getInstituicaoConfig(session.instituicaoId)
      : getInstituicaoForCurso(session?.cursoId);
    setInstituicao(resolved);
  }, []);

  if (!instituicao.portalSyncAvailable) {
    return (
      <div className="navbar-sync-wrap">
        <button
          type="button"
          className="navbar-sync-btn"
          disabled
          title={`Sincronização automática com o ${instituicao.portalLabel} (${instituicao.shortLabel}) em desenvolvimento`}
        >
          <Icon name="sync" size={15} />
          <span>{instituicao.portalLabel} em breve</span>
        </button>
      </div>
    );
  }

  const runSync = async (credentials?: {
    username: string;
    password: string;
    savePassword?: boolean;
  }) => {
    sync.resetError();
    const ok = await     sync.startSync(credentials, {
      mode: "lite",
      trigger: "manual",
    });
    if (ok) {
      setPasswordPromptOpen(false);
      setPassword("");
    }
  };

  const handleClick = () => {
    // Cloud: identidade vem da sessão e a senha SIGAA está no servidor —
    // dispara direto, sem exigir senha/credencial local.
    if (isCloudSession()) {
      void runSync();
      return;
    }

    const creds = getSyncCredentials();
    if (!creds?.username) {
      void runSync();
      return;
    }

    if (needsSyncPassword(creds.username)) {
      setPasswordPromptOpen(true);
      return;
    }

    void runSync();
  };

  const handlePasswordSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const creds = getSyncCredentials();
    if (!creds?.username || !password.trim()) return;

    saveSyncCredentials(
      { username: creds.username, password, savePassword: creds.savePassword },
      creds.savePassword === true
    );

    void runSync({
      username: creds.username,
      password,
      savePassword: creds.savePassword,
    });
  };

  return (
    <div className="navbar-sync-wrap">
      <button
        type="button"
        className="navbar-sync-btn"
        data-tutorial-id="sync-sigaa"
        onClick={handleClick}
        disabled={sync.syncing}
        title={`Sincronizar com ${instituicao.portalLabel}`}
        aria-busy={sync.syncing}
        aria-expanded={passwordPromptOpen}
      >
        <Icon
          name="sync"
          size={15}
          className={sync.syncing ? "sync-icon-spinning" : undefined}
        />
        <span>
          {sync.syncing
            ? "Sincronizando"
            : `Sync ${instituicao.portalLabel}`}
        </span>
      </button>

      {passwordPromptOpen && !sync.syncing && (
        <form className="navbar-sync-password" onSubmit={handlePasswordSubmit}>
          <PasswordInput
            label={`Senha ${instituicao.portalLabel}`}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Sessão expirada — informe a senha"
          />
          <button type="submit" className="btn-gold btn-sm">
            Confirmar sync
          </button>
        </form>
      )}

      {sync.syncing && (
        <div className="navbar-sync-progress" role="status" aria-live="polite">
          <SyncProgress progress={sync.progress} stepLabel={sync.stepLabel} />
        </div>
      )}

      {sync.error && !sync.syncing && !passwordPromptOpen && (
        <p className="navbar-sync-error" role="alert">
          {sync.error}
        </p>
      )}
    </div>
  );
}
