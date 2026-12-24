import type { ResolvedSubscriptionAccess } from "@/lib/billing/access/resolve-subscription-access";
import type { AppInstituicaoId } from "@/lib/auth/account/institution-catalog";

export type { AppInstituicaoId };

export type AppCursoId =
  | "eng-computacao"
  | "eng-mecatronica"
  | "design-moda"
  | "uemg-eng-computacao";

export interface AppProfileRecord {
  userId: string;
  cpf: string;
  email: string;
  telefone: string;
  instituicaoId: AppInstituicaoId;
  cursoId: AppCursoId;
  createdAt: string;
}

export interface RegisterAccountInput {
  email: string;
  telefone: string;
  cpf: string;
  instituicaoId?: AppInstituicaoId;
  cursoId: AppCursoId;
  password: string;
  /** Matrícula do amigo (opcional) — indicação B74. */
  friendMatricula?: string;
  legalConsent: {
    termsVersion: string;
    privacyVersion: string;
  };
}

export interface LoginAccountInput {
  cpf: string;
  password: string;
  instituicaoId?: AppInstituicaoId;
  cursoId?: AppCursoId;
}

export interface AuthSessionPayload {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  tokenType: string;
}

export interface AccountAuthResult {
  profile: AppProfileRecord;
  session: AuthSessionPayload;
  subscription: ResolvedSubscriptionAccess;
}
