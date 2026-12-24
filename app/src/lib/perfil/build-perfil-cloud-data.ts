import type { AppInstituicaoId } from "@/lib/auth/account/types";
import { getPostgresPool } from "@/lib/db/postgres/pool";
import { pgGetAluno } from "@/lib/db/postgres/queries-read";
import { pgGetNotificationPreferences } from "@/lib/notifications/notification-preferences-store";
import { getSyncAutoIntervalMinutes } from "@/lib/sync/sync-preferences";
import type { NotificationPreferences } from "@/lib/types/perfil-api";

export async function resolveCloudPerfilAluno() {
  return pgGetAluno();
}

export async function resolveCloudNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  return pgGetNotificationPreferences(userId);
}

export async function resolveCloudSyncLastAt(
  userId?: string
): Promise<string | null> {
  if (!userId?.trim()) return null;
  try {
    const pool = getPostgresPool();
    const result = await pool.query<{ valor: string }>(
      `SELECT valor FROM configuracoes WHERE user_id = $1 AND chave = 'sync.last_at' LIMIT 1`,
      [userId]
    );
    const raw = result.rows[0]?.valor?.trim();
    return raw ? raw : null;
  } catch {
    return null;
  }
}

export function resolveCloudSyncIntervalMinutes(): number {
  return getSyncAutoIntervalMinutes();
}

export function resolveCloudSyncIntervalMinutesForInstitution(
  instituicaoId: AppInstituicaoId
): number {
  if (instituicaoId === "uemg-div") {
    return 60;
  }
  return resolveCloudSyncIntervalMinutes();
}
