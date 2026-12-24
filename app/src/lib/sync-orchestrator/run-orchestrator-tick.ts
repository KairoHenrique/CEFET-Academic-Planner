import { isPostgresBackend } from "@/lib/db/backend/config";
import { getPostgresPool } from "@/lib/db/postgres/pool";
import { isSqliteAllowed } from "@/lib/db/backend/sqlite-guard";
import {
  isAppInstituicaoId,
  resolveInstituicaoIdForCurso,
} from "@/lib/auth/account/institution-catalog";
import type { AppCursoId, AppProfileRecord } from "@/lib/auth/account/types";
import {
  UEMG_MAX_ACCOUNTS_PER_TICK,
  resolveAdaptiveUemgSyncIntervalMinutes,
  resolveUemgCooldownThresholdMinutes,
} from "@/lib/lyceum/adaptive-sync-interval";
import { runLyceumSyncForProfile } from "@/lib/lyceum/run-lyceum-sync";
import {
  enqueueCloudSyncJob,
  isCloudSyncWorkerConfigured,
} from "@/lib/sync-queue/cloud-sync-queue";
import { kickSyncQueueDispatcher } from "@/lib/sync-queue/sync-queue-dispatcher";
import { enqueueSyncJob } from "@/lib/sync-queue/enqueue-sync-job";
import { pgReclaimStaleSyncJobs } from "@/lib/sync-queue/reclaim-stale-sync-jobs";
import {
  pgGetOrchestratorState,
  pgSetOrchestratorState,
  readEffectiveSyncPolicyAsync,
} from "@/lib/sync-policy/app-config-store";
import {
  createEmptyOrchestratorState,
  planOrchestratorTick,
  type OrchestratorState,
} from "@/lib/sync-orchestrator/plan-orchestrator-tick";
import { resolveNextAcademicSemesterLabel } from "@/lib/academic/resolve-academic-semester";

export interface OrchestratorTickResult {
  ok: true;
  plan: ReturnType<typeof planOrchestratorTick>;
  executed: Array<{ action: string; status: "done" | "skipped" | "queued" }>;
}

async function loadOrchestratorState(): Promise<OrchestratorState> {
  const state = createEmptyOrchestratorState();
  if (!isPostgresBackend()) {
    return state;
  }

  state.calendarioLastAt = await pgGetOrchestratorState("global.calendario");
  for (const cursoId of [
    "eng-computacao",
    "eng-mecatronica",
    "design-moda",
  ] as const) {
    state.turmasLastAtByCurso[cursoId] = await pgGetOrchestratorState(
      `global.turmas.${cursoId}`
    );
  }
  state.lastTickAt = await pgGetOrchestratorState("orchestrator.last_tick");
  return state;
}

async function persistOrchestratorState(
  state: OrchestratorState,
  nowIso: string
): Promise<void> {
  if (!isPostgresBackend()) return;

  await pgSetOrchestratorState("orchestrator.last_tick", nowIso);
}

async function listEligibleCpfsForDeepSync(): Promise<string[]> {
  if (!isPostgresBackend()) {
    return [];
  }

  const pool = getPostgresPool();
  // So quem usou o app nos ultimos 15 dias (last_seen_at) e pertence ao SIGAA (UFCIMG).
  const result = await pool.query<{ cpf: string }>(
    `SELECT cpf FROM app_profiles
     WHERE sigaa_password_enc IS NOT NULL
       AND length(trim(sigaa_password_enc)) > 0
       AND COALESCE(instituicao_id, 'ufcimg-div') = 'ufcimg-div'
       AND curso_id NOT LIKE 'uemg-%'
       AND last_seen_at IS NOT NULL
       AND last_seen_at >= now() - interval '15 days'
     ORDER BY cpf`
  );
  return result.rows.map((row) => row.cpf);
}

async function listEligibleUemgProfilesForSync(
  force: boolean
): Promise<AppProfileRecord[]> {
  if (!isPostgresBackend()) {
    return [];
  }

  const pool = getPostgresPool();
  const countRes = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total
     FROM app_profiles
     WHERE sigaa_password_enc IS NOT NULL
       AND length(trim(sigaa_password_enc)) > 0
       AND COALESCE(instituicao_id, 'ufcimg-div') = 'uemg-div'
       AND last_seen_at IS NOT NULL
       AND last_seen_at >= now() - interval '15 days'`
  );
  const activeCount = Number(countRes.rows[0]?.total ?? 0);
  if (activeCount === 0) return [];

  if (activeCount > 60) {
    console.warn(
      `[orchestrator] UEMG atingiu ${activeCount} contas ativas — recomenda-se mover o batch horário para o Servidor ACME.`
    );
  }

  const intervalMinutes = resolveAdaptiveUemgSyncIntervalMinutes(activeCount);
  const thresholdMinutes = resolveUemgCooldownThresholdMinutes(intervalMinutes);

  const result = await pool.query<{
    user_id: string;
    cpf: string;
    email: string;
    telefone: string;
    instituicao_id: string | null;
    curso_id: string;
    created_at: Date;
  }>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id, p.curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN configuracoes c
       ON c.user_id = p.user_id AND c.chave = 'sync.last_at'
     WHERE p.sigaa_password_enc IS NOT NULL
       AND length(trim(p.sigaa_password_enc)) > 0
       AND COALESCE(p.instituicao_id, 'ufcimg-div') = 'uemg-div'
       AND p.last_seen_at IS NOT NULL
       AND p.last_seen_at >= now() - interval '15 days'
       AND (
         $2::boolean = true
         OR c.valor IS NULL
         OR (
           CASE
             WHEN c.valor ~ '^\\d{4}-\\d{2}-\\d{2}T' THEN c.valor::timestamptz
             ELSE NULL
           END
         ) IS NULL
         OR (
           CASE
             WHEN c.valor ~ '^\\d{4}-\\d{2}-\\d{2}T' THEN c.valor::timestamptz
             ELSE NULL
           END
         ) < now() - ($3::int * interval '1 minute')
       )
     ORDER BY COALESCE(
       CASE
         WHEN c.valor ~ '^\\d{4}-\\d{2}-\\d{2}T' THEN c.valor::timestamptz
         ELSE NULL
       END,
       to_timestamp(0)
     ) ASC
     LIMIT $1`,
    [UEMG_MAX_ACCOUNTS_PER_TICK, force, thresholdMinutes]
  );

  return result.rows.map((row) => {
    const cursoId = row.curso_id as AppCursoId;
    const instituicaoId =
      row.instituicao_id && isAppInstituicaoId(row.instituicao_id)
        ? row.instituicao_id
        : resolveInstituicaoIdForCurso(cursoId);
    return {
      userId: row.user_id,
      cpf: row.cpf,
      email: row.email,
      telefone: row.telefone,
      instituicaoId,
      cursoId,
      createdAt: row.created_at.toISOString(),
    };
  });
}

/**
 * B72e — cloud sem SQLite: catálogo global e deep sync viram jobs async no
 * worker hospedado, usando a credencial selada de um CPF elegível.
 */
async function dispatchGlobalActionToWorker(
  robot: "turmas" | "calendario",
  credentialCpf: string | undefined,
  idempotencyKey: string
): Promise<boolean> {
  if (!credentialCpf || !isCloudSyncWorkerConfigured()) {
    return false;
  }

  try {
    await enqueueCloudSyncJob({
      username: credentialCpf,
      mode: "lite",
      lane: "normal",
      trigger: "auto",
      robot,
      idempotencyKey,
    });
    return true;
  } catch (error) {
    console.error(
      `[orchestrator] Dispatch ${robot} ao worker falhou:`,
      error instanceof Error ? error.message : error
    );
    return false;
  }
}

async function dispatchDeepSyncToWorker(
  cpf: string,
  idempotencyKey: string
): Promise<boolean> {
  if (!isCloudSyncWorkerConfigured()) {
    return false;
  }

  try {
    const result = await enqueueCloudSyncJob({
      username: cpf,
      mode: "deep",
      lane: "normal",
      trigger: "auto",
      idempotencyKey,
    });
    return !result.reused;
  } catch (error) {
    console.error(
      "[orchestrator] Dispatch deep sync ao worker falhou:",
      error instanceof Error ? error.message : error
    );
    return false;
  }
}

async function markGlobalActionDone(
  actionType: "run_global_calendario" | "run_global_turmas",
  cursoId: string | null,
  nowIso: string
): Promise<void> {
  if (!isPostgresBackend()) return;

  if (actionType === "run_global_calendario") {
    await pgSetOrchestratorState("global.calendario", nowIso);
    return;
  }

  if (cursoId) {
    await pgSetOrchestratorState(`global.turmas.${cursoId}`, nowIso);
  }
}

export async function runSyncOrchestratorTick(options?: {
  force?: boolean;
  now?: Date;
}): Promise<OrchestratorTickResult> {
  const now = options?.now ?? new Date();

  if (isPostgresBackend()) {
    await pgReclaimStaleSyncJobs(getPostgresPool());
  }

  const policy = await readEffectiveSyncPolicyAsync();
  const state = await loadOrchestratorState();
  const eligibleCpfs = await listEligibleCpfsForDeepSync();

  const targetSemester = resolveNextAcademicSemesterLabel(now);
  let hasTurmas = false;
  
  if (isPostgresBackend()) {
    const pool = getPostgresPool();
    const result = await pool.query<{ count: string }>(
      `SELECT count(*) as count FROM turmas_ofertadas WHERE semestre = $1`,
      [targetSemester]
    );
    hasTurmas = parseInt(result.rows[0].count, 10) > 0;
  } else {
    const { getTurmasOfertadas } = await import("@/lib/db/queries");
    hasTurmas = getTurmasOfertadas(targetSemester).length > 0;
  }

  const plan = planOrchestratorTick({
    now,
    policy,
    state,
    eligibleCpfs,
    hasTurmas,
    force: options?.force,
  });

  const executed: OrchestratorTickResult["executed"] = [];
  const cloudMode = !isSqliteAllowed();
  const credentialCpf = eligibleCpfs[0];
  const dayKey = plan.now.slice(0, 10);

  for (const action of plan.actions) {
    if (action.type === "run_global_calendario") {
      const dispatched = cloudMode
        ? await dispatchGlobalActionToWorker(
            "calendario",
            credentialCpf,
            `orchestrator-calendario:${dayKey}`
          )
        : false;

      if (cloudMode && !dispatched) {
        executed.push({
          action: `global_calendario:${action.reason}`,
          status: "skipped",
        });
        continue;
      }

      await markGlobalActionDone("run_global_calendario", null, plan.now);
      executed.push({
        action: `global_calendario:${action.reason}`,
        status: dispatched ? "queued" : "done",
      });
      continue;
    }

    if (action.type === "run_global_turmas") {
      const dispatched = cloudMode
        ? await dispatchGlobalActionToWorker(
            "turmas",
            credentialCpf,
            `orchestrator-turmas:${action.cursoId}:${dayKey}`
          )
        : false;

      if (cloudMode && !dispatched) {
        executed.push({
          action: `global_turmas:${action.cursoId}:${action.reason}`,
          status: "skipped",
        });
        continue;
      }

      await markGlobalActionDone(
        "run_global_turmas",
        action.cursoId,
        plan.now
      );
      executed.push({
        action: `global_turmas:${action.cursoId}:${action.reason}`,
        status: dispatched ? "queued" : "done",
      });
      continue;
    }

    if (action.type === "enqueue_r1_deep") {
      if (!isSqliteAllowed()) {
        const dispatched = await dispatchDeepSyncToWorker(
          action.cpf,
          `orchestrator-deep:${action.cpf}:${dayKey}`
        );
        executed.push({
          action: `enqueue_deep:${action.cpf}`,
          status: dispatched ? "queued" : "skipped",
        });
        continue;
      }

      try {
        await enqueueSyncJob({
          username: action.cpf,
          mode: "deep",
          trigger: "auto",
          skipCooldown: true,
          idempotencyKey: `orchestrator-deep:${action.cpf}:${plan.now.slice(0, 10)}`,
        });
        executed.push({
          action: `enqueue_deep:${action.cpf}`,
          status: "queued",
        });
      } catch {
        executed.push({
          action: `enqueue_deep:${action.cpf}`,
          status: "skipped",
        });
      }
    }
  }

  // UEMG (Lyceum) roda leve via HTTP/JSON — sincroniza a cada ~1h para contas ativas.
  const uemgProfiles = await listEligibleUemgProfilesForSync(
    Boolean(options?.force)
  );
  for (const profile of uemgProfiles) {
    try {
      await runLyceumSyncForProfile(profile);
      executed.push({
        action: `lyceum_sync:${profile.cpf}`,
        status: "done",
      });
    } catch (error) {
      console.error(
        "[orchestrator] Sync Lyceum falhou:",
        error instanceof Error ? error.message : error
      );
      executed.push({
        action: `lyceum_sync:${profile.cpf}`,
        status: "skipped",
      });
    }
  }

  await persistOrchestratorState(state, plan.now);

  if (isSqliteAllowed()) {
    kickSyncQueueDispatcher(policy.workerMaxConcurrent);
  }

  return { ok: true, plan, executed };
}
