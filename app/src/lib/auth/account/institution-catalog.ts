export const APP_INSTITUICAO_IDS = ["ufcimg-div", "uemg-div"] as const;

export type AppInstituicaoId = (typeof APP_INSTITUICAO_IDS)[number];

export type PortalProviderId = "sigaa" | "lyceum";

export type LmsProviderId = "ava-sigaa" | "microsoft-teams" | "moodle";

export interface InstitutionAcademicRules {
  gradeMax: number;
  passingGrade: number;
  recoveryGrade: number;
  minAttendancePercent: number;
}

export interface AppInstituicaoConfig {
  id: AppInstituicaoId;
  label: string;
  shortLabel: string;
  campusLabel: string;
  portalProvider: PortalProviderId;
  portalLabel: string;
  portalUrl: string;
  portalSyncAvailable: boolean;
  lmsProviders: readonly LmsProviderId[];
  hasRu: boolean;
  normalizeChToCefetTiers: boolean;
  rules: InstitutionAcademicRules;
}

const INSTITUICAO_CONFIGS: Record<AppInstituicaoId, AppInstituicaoConfig> = {
  "ufcimg-div": {
    id: "ufcimg-div",
    label: "UFCIMG — Divinópolis",
    shortLabel: "UFCIMG",
    campusLabel: "UFCIMG Divinópolis",
    portalProvider: "sigaa",
    portalLabel: "SIGAA",
    portalUrl: "https://sig.cefetmg.br/sigaa/",
    portalSyncAvailable: true,
    lmsProviders: ["ava-sigaa"],
    hasRu: true,
    normalizeChToCefetTiers: true,
    rules: {
      gradeMax: 100,
      passingGrade: 60,
      recoveryGrade: 40,
      minAttendancePercent: 75,
    },
  },
  "uemg-div": {
    id: "uemg-div",
    label: "UEMG — Divinópolis",
    shortLabel: "UEMG",
    campusLabel: "UEMG Divinópolis",
    portalProvider: "lyceum",
    portalLabel: "Lyceum",
    portalUrl: "https://uemg.lyceum.com.br/aluno/#/login",
    portalSyncAvailable: false,
    lmsProviders: ["microsoft-teams"],
    hasRu: false,
    normalizeChToCefetTiers: false,
    rules: {
      gradeMax: 100,
      passingGrade: 60,
      recoveryGrade: 40,
      minAttendancePercent: 75,
    },
  },
};

export const DEFAULT_INSTITUICAO_ID: AppInstituicaoId = "ufcimg-div";

export function isAppInstituicaoId(value: string): value is AppInstituicaoId {
  return (APP_INSTITUICAO_IDS as readonly string[]).includes(value);
}

export function getInstituicaoConfig(
  id: string | undefined
): AppInstituicaoConfig {
  if (id && isAppInstituicaoId(id)) {
    return INSTITUICAO_CONFIGS[id];
  }
  return INSTITUICAO_CONFIGS[DEFAULT_INSTITUICAO_ID];
}

export function resolveInstituicaoIdForCurso(
  cursoId: string | undefined
): AppInstituicaoId {
  if (cursoId && cursoId.startsWith("uemg-")) {
    return "uemg-div";
  }
  return "ufcimg-div";
}

export function getInstituicaoForCurso(
  cursoId: string | undefined
): AppInstituicaoConfig {
  return getInstituicaoConfig(resolveInstituicaoIdForCurso(cursoId));
}

export function listInstituicoes(): readonly AppInstituicaoConfig[] {
  return APP_INSTITUICAO_IDS.map((id) => INSTITUICAO_CONFIGS[id]);
}
