import { ApiError } from "@/lib/api/errors";
import type { AppProfileRecord } from "@/lib/auth/account/types";
import {
  loadServerPortalCredentialsByUserId,
  persistServerPortalCredentialsByUserId,
} from "@/lib/crypto/server-sigaa-credential-store";
import { getPostgresPool } from "@/lib/db/postgres/pool";
import { buildLyceumSnapshot } from "@/lib/lyceum/build-lyceum-snapshot";
import { fetchLyceumStudentData } from "@/lib/lyceum/lyceum-client";
import { mirrorUserTables } from "@/lib/sync-mirror/mirror-user-tables";
import { assertLyceumPortalForProfile } from "@/lib/sync/assert-portal-institution";

export interface LyceumSyncResult {
  ok: true;
  portal: "lyceum";
  steps: Array<{ label: string; progress: number }>;
  stats: {
    historico: number;
    semestreAtual: number;
    notas: number;
    faltas: number;
    tarefas: number;
  };
}

export async function runLyceumSyncForProfile(
  profile: AppProfileRecord,
  passwordOverride?: string
): Promise<LyceumSyncResult> {
  assertLyceumPortalForProfile(profile);

  const supplied = passwordOverride?.trim();
  const password = supplied
    ? supplied
    : (await loadServerPortalCredentialsByUserId(profile.userId, profile.cpf))
        ?.password;

  if (!password) {
    throw new ApiError(
      "INVALID_CREDENTIALS",
      "Senha do Lyceum não encontrada no servidor — informe a senha para sincronizar.",
      401
    );
  }

  const payload = await fetchLyceumStudentData({
    username: profile.cpf,
    password,
  });

  if (supplied) {
    await persistServerPortalCredentialsByUserId(
      profile.userId,
      supplied
    ).catch(() => undefined);
  }

  const snapshot = buildLyceumSnapshot(payload, profile.cursoId);

  const pool = getPostgresPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await mirrorUserTables(
      client,
      { userId: profile.userId, cursoId: profile.cursoId },
      snapshot
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    ok: true,
    portal: "lyceum",
    steps: [
      { label: "Conectando ao Lyceum (UEMG)…", progress: 25 },
      { label: "Importando histórico e integralização…", progress: 60 },
      { label: "Atualizando matérias, notas e faltas…", progress: 85 },
      { label: "Sincronização Lyceum concluída!", progress: 100 },
    ],
    stats: {
      historico: snapshot.historico.length,
      semestreAtual: snapshot.semestreAtual.length,
      notas: snapshot.notasSynced.length,
      faltas: snapshot.faltasSynced.length,
      tarefas: snapshot.tarefasSynced.length,
    },
  };
}
