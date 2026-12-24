import { getPostgresPool } from "@/lib/db/postgres/pool";
import {
  accountExistsError,
  internalError,
  notFoundError,
  validationError,
} from "@/lib/api/errors";
import type {
  AppCursoId,
  AppInstituicaoId,
  AppProfileRecord,
} from "@/lib/auth/account/types";
import {
  isAppInstituicaoId,
  resolveInstituicaoIdForCurso,
} from "@/lib/auth/account/institution-catalog";

interface ProfileRow {
  user_id: string;
  cpf: string;
  email: string;
  telefone: string;
  instituicao_id?: AppInstituicaoId | null;
  curso_id: AppCursoId;
  created_at: Date;
}

const RESOLVED_CURSO_ID_SQL = `CASE
  WHEN COALESCE(p.instituicao_id, 'ufcimg-div') = 'ufcimg-div'
   AND p.curso_id NOT LIKE 'uemg-%'
  THEN COALESCE(
    CASE
      WHEN LOWER(a.curso) LIKE '%computa%' THEN 'eng-computacao'
      WHEN LOWER(a.curso) LIKE '%mecatr%' THEN 'eng-mecatronica'
      WHEN LOWER(a.curso) LIKE '%moda%' THEN 'design-moda'
    END,
    p.curso_id
  )
  ELSE p.curso_id
END`;

const SIGAA_FIRST_ORDER_SQL = `ORDER BY CASE
  WHEN COALESCE(p.instituicao_id, 'ufcimg-div') = 'ufcimg-div'
   AND p.curso_id NOT LIKE 'uemg-%'
  THEN 0 ELSE 1 END, p.created_at ASC`;

const SIGAA_FIRST_ORDER_UNALIASED_SQL = `ORDER BY CASE
  WHEN COALESCE(instituicao_id, 'ufcimg-div') = 'ufcimg-div'
   AND curso_id NOT LIKE 'uemg-%'
  THEN 0 ELSE 1 END, created_at ASC`;

function mapProfileRow(row: ProfileRow): AppProfileRecord {
  const instituicaoId =
    row.instituicao_id && isAppInstituicaoId(row.instituicao_id)
      ? row.instituicao_id
      : resolveInstituicaoIdForCurso(row.curso_id);
  return {
    userId: row.user_id,
    cpf: row.cpf,
    email: row.email,
    telefone: row.telefone,
    instituicaoId,
    cursoId: row.curso_id,
    createdAt: row.created_at.toISOString(),
  };
}

export async function findProfileByEmail(
  email: string
): Promise<AppProfileRecord | null> {
  const pool = getPostgresPool();
  const result = await pool.query<ProfileRow>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE lower(p.email) = lower($1)
     ${SIGAA_FIRST_ORDER_SQL}
     LIMIT 1`,
    [email]
  );

  const row = result.rows[0];
  return row ? mapProfileRow(row) : null;
}

export async function findProfileByEmailAndCurso(
  email: string,
  cursoId: AppCursoId
): Promise<AppProfileRecord | null> {
  const pool = getPostgresPool();
  const result = await pool.query<ProfileRow>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE lower(p.email) = lower($1) AND p.curso_id = $2
     LIMIT 1`,
    [email, cursoId]
  );

  const row = result.rows[0];
  return row ? mapProfileRow(row) : null;
}

export async function findCpfByUserId(userId: string): Promise<string | null> {
  const pool = getPostgresPool();
  const result = await pool.query<{ cpf: string }>(
    `SELECT cpf FROM app_profiles WHERE user_id = $1 LIMIT 1`,
    [userId]
  );

  return result.rows[0]?.cpf ?? null;
}

export async function hasEncryptedPasswordByUserId(
  userId: string
): Promise<boolean> {
  const pool = getPostgresPool();
  const result = await pool.query<{ has_password: boolean }>(
    `SELECT (
       sigaa_password_enc IS NOT NULL
       AND length(trim(sigaa_password_enc)) > 0
     ) AS has_password
     FROM app_profiles
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );

  return Boolean(result.rows[0]?.has_password);
}

export async function findEncryptedPasswordByUserId(
  userId: string
): Promise<string | null> {
  const pool = getPostgresPool();
  const result = await pool.query<{ sigaa_password_enc: string }>(
    `SELECT sigaa_password_enc
     FROM app_profiles
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );

  return result.rows[0]?.sigaa_password_enc ?? null;
}

export async function updateSigaaPasswordEncByUserId(
  userId: string,
  sigaaPasswordEnc: string
): Promise<void> {
  const pool = getPostgresPool();
  const result = await pool.query(
    `UPDATE app_profiles
     SET sigaa_password_enc = $2, updated_at = now()
     WHERE user_id = $1`,
    [userId, sigaaPasswordEnc]
  );

  if ((result.rowCount ?? 0) === 0) {
    throw new Error("Perfil não encontrado para atualizar credencial do portal.");
  }
}

export async function clearSigaaPasswordEncByUserId(
  userId: string
): Promise<void> {
  const pool = getPostgresPool();
  await pool.query(
    `UPDATE app_profiles
     SET sigaa_password_enc = NULL, updated_at = now()
     WHERE user_id = $1`,
    [userId]
  );
}

export async function hasEncryptedPasswordByCpf(cpf: string): Promise<boolean> {
  const pool = getPostgresPool();
  const result = await pool.query<{ has_password: boolean }>(
    `SELECT (
       sigaa_password_enc IS NOT NULL
       AND length(trim(sigaa_password_enc)) > 0
     ) AS has_password
     FROM app_profiles
     WHERE cpf = $1
     ${SIGAA_FIRST_ORDER_UNALIASED_SQL}
     LIMIT 1`,
    [cpf]
  );

  return Boolean(result.rows[0]?.has_password);
}

export async function findEncryptedPasswordByCpf(
  cpf: string
): Promise<string | null> {
  const pool = getPostgresPool();
  const result = await pool.query<{ sigaa_password_enc: string }>(
    `SELECT sigaa_password_enc
     FROM app_profiles
     WHERE cpf = $1
     ${SIGAA_FIRST_ORDER_UNALIASED_SQL}
     LIMIT 1`,
    [cpf]
  );

  return result.rows[0]?.sigaa_password_enc ?? null;
}

export async function updateSigaaPasswordEnc(
  cpf: string,
  sigaaPasswordEnc: string
): Promise<void> {
  const pool = getPostgresPool();
  const result = await pool.query(
    `UPDATE app_profiles
     SET sigaa_password_enc = $2, updated_at = now()
     WHERE user_id = (
       SELECT user_id FROM app_profiles
       WHERE cpf = $1
       ${SIGAA_FIRST_ORDER_UNALIASED_SQL}
       LIMIT 1
     )`,
    [cpf, sigaaPasswordEnc]
  );

  if ((result.rowCount ?? 0) === 0) {
    throw new Error("Perfil não encontrado para atualizar credencial SIGAA.");
  }
}

export async function clearSigaaPasswordEnc(cpf: string): Promise<void> {
  const pool = getPostgresPool();
  await pool.query(
    `UPDATE app_profiles
     SET sigaa_password_enc = NULL, updated_at = now()
     WHERE user_id = (
       SELECT user_id FROM app_profiles
       WHERE cpf = $1
       ${SIGAA_FIRST_ORDER_UNALIASED_SQL}
       LIMIT 1
     )`,
    [cpf]
  );
}

export async function findProfileByCpfAndCurso(
  cpf: string,
  cursoId: AppCursoId
): Promise<AppProfileRecord | null> {
  const pool = getPostgresPool();
  const result = await pool.query<ProfileRow>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE p.cpf = $1 AND p.curso_id = $2
     LIMIT 1`,
    [cpf, cursoId]
  );

  const row = result.rows[0];
  return row ? mapProfileRow(row) : null;
}

export async function findProfileByCpf(
  cpf: string
): Promise<AppProfileRecord | null> {
  const pool = getPostgresPool();
  const result = await pool.query<ProfileRow>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE p.cpf = $1
     ${SIGAA_FIRST_ORDER_SQL}
     LIMIT 1`,
    [cpf]
  );

  const row = result.rows[0];
  return row ? mapProfileRow(row) : null;
}

/** Lookup mínimo para sync/worker — só tenant ids (minimização LGPD). */
export async function findSyncTenantByCpf(
  cpf: string
): Promise<{ userId: string; cursoId: AppCursoId } | null> {
  const pool = getPostgresPool();
  const result = await pool.query<{ user_id: string; curso_id: string }>(
    `SELECT p.user_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE p.cpf = $1
     ${SIGAA_FIRST_ORDER_SQL}
     LIMIT 1`,
    [cpf]
  );

  const row = result.rows[0];
  if (!row?.user_id) {
    return null;
  }

  const cursoId = row.curso_id;
  if (!cursoId) {
    return { userId: row.user_id, cursoId: "eng-computacao" };
  }

  return {
    userId: row.user_id,
    cursoId: cursoId as AppCursoId,
  };
}

export async function findProfileByUserId(
  userId: string
): Promise<AppProfileRecord | null> {
  const pool = getPostgresPool();
  const result = await pool.query<ProfileRow>(
    `SELECT p.user_id, p.cpf, p.email, p.telefone, p.instituicao_id,
            ${RESOLVED_CURSO_ID_SQL} as curso_id, p.created_at
     FROM app_profiles p
     LEFT JOIN aluno a ON a.user_id = p.user_id
     WHERE p.user_id = $1
     LIMIT 1`,
    [userId]
  );

  const row = result.rows[0];
  return row ? mapProfileRow(row) : null;
}

export async function insertAppProfile(input: {
  userId: string;
  cpf: string;
  email: string;
  telefone: string;
  cursoId: AppCursoId;
  sigaaPasswordEnc: string;
  legalConsent: {
    termsVersion: string;
    privacyVersion: string;
  };
}): Promise<AppProfileRecord> {
  const pool = getPostgresPool();
  const acceptedAt = new Date();
  const instituicaoId = resolveInstituicaoIdForCurso(input.cursoId);
  const result = await pool.query<ProfileRow>(
    `INSERT INTO app_profiles (
       user_id, cpf, email, telefone, instituicao_id, curso_id, sigaa_password_enc,
       terms_version, terms_accepted_at, privacy_version, privacy_accepted_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING user_id, cpf, email, telefone, instituicao_id, curso_id, created_at`,
    [
      input.userId,
      input.cpf,
      input.email,
      input.telefone,
      instituicaoId,
      input.cursoId,
      input.sigaaPasswordEnc,
      input.legalConsent.termsVersion,
      acceptedAt,
      input.legalConsent.privacyVersion,
      acceptedAt,
    ]
  );

  const row = result.rows[0];
  if (!row) {
    throw new Error("Falha ao persistir perfil do aluno.");
  }

  return mapProfileRow(row);
}

export async function deleteProfileByUserId(userId: string): Promise<void> {
  const pool = getPostgresPool();
  await pool.query("DELETE FROM app_profiles WHERE user_id = $1", [userId]);
}

export async function updateProfileContact(
  userId: string,
  input: {
    email?: string | null;
    telefone?: string | null;
  }
): Promise<AppProfileRecord> {
  const pool = getPostgresPool();
  const current = await findProfileByUserId(userId);
  if (!current) {
    throw notFoundError("Perfil não encontrado.");
  }

  const nextEmail =
    input.email !== undefined ? input.email ?? current.email : current.email;
  const nextTelefone =
    input.telefone !== undefined
      ? input.telefone ?? current.telefone
      : current.telefone;

  if (!nextEmail?.trim()) {
    throw validationError("E-mail de contato é obrigatório.");
  }
  if (!nextTelefone?.trim()) {
    throw validationError("Telefone de contato é obrigatório.");
  }

  if (nextEmail.toLowerCase() !== current.email.toLowerCase()) {
    const existing = await findProfileByEmailAndCurso(nextEmail, current.cursoId);
    if (existing && existing.userId !== userId) {
      throw accountExistsError("Já existe uma conta com este e-mail neste curso.");
    }
  }

  const result = await pool.query<ProfileRow>(
    `UPDATE app_profiles
     SET email = $2, telefone = $3, updated_at = now()
     WHERE user_id = $1
     RETURNING user_id, cpf, email, telefone, instituicao_id, curso_id, created_at`,
    [userId, nextEmail, nextTelefone]
  );

  const row = result.rows[0];
  if (!row) {
    throw internalError("Falha ao atualizar perfil.");
  }

  return mapProfileRow(row);
}

/** Atualiza last_seen_at no maximo a cada 1h (barato; usado pelo withDb). */
export async function touchProfileLastSeenAt(userId: string): Promise<void> {
  if (!userId.trim()) return;
  await getPostgresPool().query(
    `UPDATE app_profiles
     SET last_seen_at = now()
     WHERE user_id = $1
       AND (last_seen_at IS NULL OR last_seen_at < now() - interval '1 hour')`,
    [userId]
  );
}

