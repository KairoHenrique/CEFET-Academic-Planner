import type {
  AppCursoId,
  AppInstituicaoId,
  AppProfileRecord,
  AuthSessionPayload,
} from "@/lib/auth/account/types";
import type { PortalProviderId } from "@/lib/auth/account/institution-catalog";
import type { ResolvedSubscriptionAccess } from "@/lib/billing/access/resolve-subscription-access";

export interface AuthInstituicaoOption {
  id: AppInstituicaoId;
  label: string;
  shortLabel: string;
  campusLabel: string;
  portalProvider: PortalProviderId;
  portalLabel: string;
  portalSyncAvailable: boolean;
  hasRu: boolean;
}

export interface AuthCursoOption {
  id: AppCursoId;
  label: string;
  instituicaoId: AppInstituicaoId;
}

export interface AuthConfigResponse {
  ok: true;
  mode: "cloud" | "sigaa";
  instituicoes?: AuthInstituicaoOption[];
  cursos: AuthCursoOption[];
}

export interface AccountAuthResponse {
  ok: true;
  profile: AppProfileRecord;
  session: AuthSessionPayload;
  subscription: ResolvedSubscriptionAccess;
}

export interface RegisterAccountBody {
  email: string;
  telefone: string;
  cpf: string;
  instituicaoId?: AppInstituicaoId;
  cursoId: AppCursoId;
  password: string;
  /** Matrícula do amigo (opcional). */
  friendMatricula?: string;
  acceptedLegal: {
    terms: boolean;
    privacy: boolean;
    termsVersion: string;
    privacyVersion: string;
  };
}

export interface LoginAccountBody {
  cpf: string;
  password: string;
  instituicaoId?: AppInstituicaoId;
  cursoId?: AppCursoId;
}
