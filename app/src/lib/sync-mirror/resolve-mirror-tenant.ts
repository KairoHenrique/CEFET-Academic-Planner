import type pg from "pg";
import { normalizeSigaaUsername } from "@/lib/db/connection-manager";
import {
  getInstituicaoConfig,
  resolveInstituicaoIdForCurso,
} from "@/lib/auth/account/institution-catalog";

export interface MirrorTenant {
  userId: string;
  cursoId: string;
}

export type MirrorTenantLookupResult =
  | { kind: "ok"; tenant: MirrorTenant }
  | { kind: "not_found" }
  | { kind: "non_sigaa"; instituicaoId: string };

/**
 * Resolve o tenant do mirror SIGAA: CPF → conta do app.
 * - Sem conta cadastrada: `not_found`.
 * - Conta que não usa SIGAA (ex.: UEMG / Lyceum): `non_sigaa` —
 *   mirror abortado para impedir vazamento entre faculdades.
 */
export async function lookupSigaaMirrorTenantByCpf(
  pool: pg.Pool,
  username: string
): Promise<MirrorTenantLookupResult> {
  const cpf = normalizeSigaaUsername(username);
  if (!/^\d{11}$/.test(cpf)) {
    return { kind: "not_found" };
  }

  const result = await pool.query(
    `SELECT user_id, curso_id, instituicao_id
     FROM app_profiles
     WHERE cpf = $1
     ORDER BY CASE
       WHEN COALESCE(instituicao_id, 'ufcimg-div') = 'ufcimg-div'
        AND curso_id NOT LIKE 'uemg-%'
       THEN 0 ELSE 1 END,
       created_at ASC
     LIMIT 1`,
    [cpf]
  );
  const row = result.rows[0] as
    | { user_id: string; curso_id: string; instituicao_id?: string | null }
    | undefined;

  if (!row?.user_id) {
    return { kind: "not_found" };
  }

  const cursoId = row.curso_id || "eng-computacao";
  const instituicaoId =
    row.instituicao_id?.trim() || resolveInstituicaoIdForCurso(cursoId);
  const instituicao = getInstituicaoConfig(instituicaoId);

  if (instituicao.portalProvider !== "sigaa" || cursoId.startsWith("uemg-")) {
    return { kind: "non_sigaa", instituicaoId };
  }

  return { kind: "ok", tenant: { userId: row.user_id, cursoId } };
}

export async function resolveMirrorTenantByCpf(
  pool: pg.Pool,
  username: string
): Promise<MirrorTenant | null> {
  const lookup = await lookupSigaaMirrorTenantByCpf(pool, username);
  return lookup.kind === "ok" ? lookup.tenant : null;
}
