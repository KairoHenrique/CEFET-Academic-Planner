export const dynamic = "force-dynamic";

import { ApiError, unauthorizedError } from "@/lib/api/errors";
import { apiErrorResponse, apiSuccess } from "@/lib/api/response";
import { enforceSubscriptionAccessGate } from "@/lib/auth/access/access-gate";
import { resolveProfileFromAuthorization } from "@/lib/auth/account/resolve-profile-from-request";
import { isPostgresBackend } from "@/lib/db/backend/config";
import { ensurePostgresReady } from "@/lib/db/bootstrap-postgres";
import { runLyceumSyncForProfile } from "@/lib/lyceum/run-lyceum-sync";
import { assertLyceumPortalForProfile } from "@/lib/sync/assert-portal-institution";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = async (request: Request) => {
  try {
    if (!isPostgresBackend()) {
      throw unauthorizedError(
        "Sincronização Lyceum disponível apenas no backend Postgres/cloud."
      );
    }

    await ensurePostgresReady();

    const profile = await resolveProfileFromAuthorization(
      request.headers.get("Authorization")
    );
    if (!profile) {
      throw unauthorizedError("Faça login para sincronizar com o Lyceum.");
    }

    await enforceSubscriptionAccessGate(profile);
    assertLyceumPortalForProfile(profile);

    let password: string | undefined;
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (typeof body?.password === "string" && body.password.trim()) {
        password = body.password;
      }
    } catch {
      // Body vazio é permitido — usa senha criptografada salva no servidor.
    }

    const result = await runLyceumSyncForProfile(profile, password);
    return apiSuccess(result, 200);
  } catch (error) {
    if (error instanceof ApiError) {
      return apiErrorResponse(error);
    }
    return apiErrorResponse(error);
  }
};
