import type { AppInstituicaoId } from "@/lib/auth/account/types";
import { getPostgresPool } from "@/lib/db/postgres/pool";
import { pgGetAluno } from "@/lib/db/postgres/queries-read";
import { resolveAdaptiveUemgSyncIntervalMinutes } from "@/lib/lyceum/adaptive-sync-interval";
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

export async function resolveCloudSyncIntervalMinutesForInstitution(
  instituicaoId: AppInstituicaoId
): Promise<number> {
  if (instituicaoId === "uemg-div") {
    try {
      const pool = getPostgresPool();
      const result = await pool.query<{ total: number }>(
        `SELECT COUNT(*)::int AS total
         FROM app_profiles
         WHERE sigaa_password_enc IS NOT NULL
           AND length(trim(sigaa_password_enc)) > 0
           AND COALESCE(instituicao_id, 'ufcimg-div') = 'uemg-div'
           AND last_seen_at IS NOT NULL
           AND last_seen_at >= now() - interval '15 days'`
      );
      return resolveAdaptiveUemgSyncIntervalMinutes(
        Number(result.rows[0]?.total ?? 0)
      );
    } catch {
      return 15;
    }
  }
  return resolveCloudSyncIntervalMinutes();
}
