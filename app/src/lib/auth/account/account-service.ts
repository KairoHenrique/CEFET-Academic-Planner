import {
  accountExistsError,
  authUnavailableError,
  internalError,
  invalidCredentialsError,
  unauthorizedError,
  validationError,
} from "@/lib/api/errors";
import { assertCloudAccountAuthAvailable } from "@/lib/auth/account/cloud-auth-guard";
import { buildInternalAuthEmail } from "@/lib/auth/account/internal-auth-email";
import {
  deleteProfileByUserId,
  findProfileByCpf,
  findProfileByCpfAndCurso,
  findProfileByEmailAndCurso,
  insertAppProfile,
} from "@/lib/auth/account/profile-repository";
import {
  createAnonSupabaseClient,
  mapSupabaseSession,
} from "@/lib/auth/account/supabase-auth-client";
import type {
  AccountAuthResult,
  AppCursoId,
  AuthSessionPayload,
  LoginAccountInput,
  RegisterAccountInput,
} from "@/lib/auth/account/types";
import {
  ensureTrialRecordForCpf,
  resolveTrialSubscriptionForCpf,
} from "@/lib/auth/trial/trial-service";
import {
  resolveSubscriptionAccessForCpf,
  type ResolvedSubscriptionAccess,
} from "@/lib/billing/access/resolve-subscription-access";
import { applyReferralRewardOnRegister } from "@/lib/billing/referrals/apply-referral-rewards";
import { createPendingReferralForRegister } from "@/lib/billing/referrals/create-pending-referral";
import {
  persistServerPortalCredentialsByUserId,
  sealServerSigaaPassword,
} from "@/lib/crypto/server-sigaa-credential-store";
import { ensurePostgresReady } from "@/lib/db/bootstrap-postgres";
import { resolveInstituicaoIdForCurso } from "@/lib/auth/account/institution-catalog";
import { createServerSupabaseClient } from "@/lib/supabase/client";
import { enqueueWelcomeAccountEmail, enqueueSupportRegisterNotifyEmail } from "@/lib/email/enqueue-account-email";
import { assertCredentialHardeningForRuntime } from "@/lib/security/credential-hardening";

async function resolveAccountSubscription(
  cpf: string
): Promise<ResolvedSubscriptionAccess> {
  // Garante o registro de trial (idempotente) para contas sem histórico…
  const existingTrial = await resolveTrialSubscriptionForCpf(cpf);
  if (!existingTrial) {
    await ensureTrialRecordForCpf(cpf);
  }
  // …mas retorna o acesso real: assinatura paga ativa tem precedência sobre trial.
  return resolveSubscriptionAccessForCpf(cpf);
}

/**
 * Renova access/refresh via Supabase (usado pelo app mobile · M3).
 * Logout continua só no client (não há revogação server-side no MVP).
 */
export async function refreshAccountSession(
  refreshToken: string
): Promise<AuthSessionPayload> {
  assertCloudAccountAuthAvailable();
  const token = refreshToken.trim();
  if (!token) {
    throw validationError("refreshToken é obrigatório.");
  }

  const supabase = createAnonSupabaseClient();
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: token,
  });

  if (error || !data.session) {
    throw unauthorizedError("Sessão expirada. Faça login novamente.");
  }

  return mapSupabaseSession(data.session);
}

async function signInWithInternalEmail(
  cpf: string,
  password: string,
  cursoId?: AppCursoId,
  knownAuthEmail?: string
): Promise<AccountAuthResult> {
  const profile = cursoId
    ? await findProfileByCpfAndCurso(cpf, cursoId)
    : await findProfileByCpf(cpf);
  if (!profile) {
    throw invalidCredentialsError("CPF ou senha incorretos.");
  }

  // Cybersec: Verifica se a conta está bloqueada por excesso de tentativas
  const lockoutKey = `${cpf}:${profile.cursoId}`;
  const { checkAccountLockout, recordFailedLogin, resetFailedLogin } = await import("@/lib/security/rate-limit");
  await checkAccountLockout(lockoutKey);

  let authEmail = knownAuthEmail;
  if (!authEmail) {
    const admin = createServerSupabaseClient();
    const { data: authUserData } = await admin.auth.admin.getUserById(
      profile.userId
    );
    authEmail = authUserData.user?.email ?? buildInternalAuthEmail(cpf);
  }

  const supabase = createAnonSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (error || !data.session) {
    // Cybersec: Registra falha de login para possível bloqueio da conta
    await recordFailedLogin(lockoutKey);
    throw invalidCredentialsError("CPF ou senha incorretos.");
  }

  // Cybersec: Reset das falhas ao logar com sucesso
  await resetFailedLogin(lockoutKey);

  await persistServerPortalCredentialsByUserId(profile.userId, password).catch(
    () => undefined
  );
  const subscription = await resolveAccountSubscription(cpf);

  return {
    profile,
    session: mapSupabaseSession(data.session),
    subscription,
  };
}

export async function registerAccount(
  input: RegisterAccountInput
): Promise<AccountAuthResult> {
  assertCloudAccountAuthAvailable();
  assertCredentialHardeningForRuntime("cadastro cloud");
  await ensurePostgresReady();

  const existingCpf = await findProfileByCpfAndCurso(input.cpf, input.cursoId);
  if (existingCpf) {
    throw accountExistsError("Já existe uma conta com este CPF neste curso.");
  }

  const existingEmail = await findProfileByEmailAndCurso(
    input.email,
    input.cursoId
  );
  if (existingEmail) {
    throw accountExistsError("Já existe uma conta com este e-mail neste curso.");
  }

  const authEmail = buildInternalAuthEmail(input.cpf, input.cursoId);
  const admin = createServerSupabaseClient();
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email: authEmail,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        cpf: input.cpf,
        instituicao_id: resolveInstituicaoIdForCurso(input.cursoId),
        curso_id: input.cursoId,
        contact_email: input.email,
      },
    });

  if (createError || !created.user) {
    if (createError?.message?.toLowerCase().includes("already")) {
      throw accountExistsError("Já existe uma conta com este CPF neste curso.");
    }
    throw internalError("Não foi possível criar a conta.");
  }

  const userId = created.user.id;

  try {
    const profile = await insertAppProfile({
      userId,
      cpf: input.cpf,
      email: input.email,
      telefone: input.telefone,
      cursoId: input.cursoId,
      sigaaPasswordEnc: sealServerSigaaPassword(input.password),
      legalConsent: input.legalConsent,
    });

    if (input.friendMatricula) {
      await createPendingReferralForRegister({
        referredUserId: userId,
        referredCpf: input.cpf,
        friendMatricula: input.friendMatricula,
      });
    }

    await ensureTrialRecordForCpf(input.cpf);
    if (input.friendMatricula) {
      await applyReferralRewardOnRegister({
        referredUserId: userId,
        referredCpf: input.cpf,
      });
    }
    await enqueueWelcomeAccountEmail(profile).catch(() => undefined);
    await enqueueSupportRegisterNotifyEmail(profile).catch(() => undefined);
    const sessionResult = await signInWithInternalEmail(
      input.cpf,
      input.password,
      input.cursoId,
      authEmail
    );
    return {
      profile,
      session: sessionResult.session,
      subscription: sessionResult.subscription,
    };
  } catch (error) {
    await admin.auth.admin.deleteUser(userId);
    await deleteProfileByUserId(userId).catch(() => undefined);
    throw error;
  }
}

export async function loginAccount(
  input: LoginAccountInput
): Promise<AccountAuthResult> {
  assertCloudAccountAuthAvailable();
  assertCredentialHardeningForRuntime("login cloud");
  await ensurePostgresReady();
  return signInWithInternalEmail(input.cpf, input.password, input.cursoId);
}

export function guardCloudAccountRoute(): void {
  try {
    assertCloudAccountAuthAvailable();
  } catch {
    throw authUnavailableError(
      "Cadastro/login cloud indisponível neste ambiente."
    );
  }
}
