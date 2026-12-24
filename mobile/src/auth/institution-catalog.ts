import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  AppCursoId,
  AppInstituicaoId,
  AuthCursoOption,
  AuthInstituicaoOption,
} from "@acme/api-contracts";

export const INSTITUTION_STORAGE_KEY = "acme-hub:selected-institution";
export const CURSO_STORAGE_KEY = "acme-hub:selected-curso";

export const DEFAULT_INSTITUICAO_ID: AppInstituicaoId = "ufcimg-div";

export const DEFAULT_AUTH_INSTITUICOES: readonly AuthInstituicaoOption[] = [
  {
    id: "ufcimg-div",
    label: "UFCIMG — Divinópolis",
    shortLabel: "UFCIMG",
    campusLabel: "UFCIMG Divinópolis",
    portalProvider: "sigaa",
    portalLabel: "SIGAA",
    portalSyncAvailable: true,
    hasRu: true,
  },
  {
    id: "uemg-div",
    label: "UEMG — Divinópolis",
    shortLabel: "UEMG",
    campusLabel: "UEMG Divinópolis",
    portalProvider: "lyceum",
    portalLabel: "Lyceum",
    portalSyncAvailable: true,
    hasRu: false,
  },
];

export const DEFAULT_AUTH_CURSOS: readonly AuthCursoOption[] = [
  {
    id: "eng-computacao",
    label: "Engenharia da Computação",
    instituicaoId: "ufcimg-div",
  },
  {
    id: "eng-mecatronica",
    label: "Engenharia Mecatrônica",
    instituicaoId: "ufcimg-div",
  },
  {
    id: "design-moda",
    label: "Design de Moda",
    instituicaoId: "ufcimg-div",
  },
  {
    id: "uemg-eng-computacao",
    label: "Engenharia da Computação",
    instituicaoId: "uemg-div",
  },
];

const CURSO_LABELS: Record<AppCursoId, string> = {
  "eng-computacao": "Engenharia da Computação",
  "eng-mecatronica": "Engenharia Mecatrônica",
  "design-moda": "Design de Moda",
  "uemg-eng-computacao": "Engenharia da Computação",
};

export function isAppInstituicaoId(value: string): value is AppInstituicaoId {
  return value === "ufcimg-div" || value === "uemg-div";
}

export function isAppCursoId(value: string): value is AppCursoId {
  return (
    value === "eng-computacao" ||
    value === "eng-mecatronica" ||
    value === "design-moda" ||
    value === "uemg-eng-computacao"
  );
}

export function resolveInstituicaoIdForCurso(
  cursoId?: string | null
): AppInstituicaoId {
  if (cursoId && cursoId.startsWith("uemg-")) {
    return "uemg-div";
  }
  return "ufcimg-div";
}

export function getInstituicaoMeta(
  instituicaoId?: AppInstituicaoId | null
): AuthInstituicaoOption {
  const found = DEFAULT_AUTH_INSTITUICOES.find(
    (item) => item.id === instituicaoId
  );
  return found ?? DEFAULT_AUTH_INSTITUICOES[0];
}

export function getInstituicaoMetaForCurso(
  cursoId?: string | null
): AuthInstituicaoOption {
  return getInstituicaoMeta(resolveInstituicaoIdForCurso(cursoId));
}

export function resolveCursoLabel(cursoId?: string | null): string {
  if (cursoId && isAppCursoId(cursoId)) {
    return CURSO_LABELS[cursoId];
  }
  return CURSO_LABELS["eng-computacao"];
}

export function listCursosByInstituicao(
  instituicaoId: AppInstituicaoId
): AppCursoId[] {
  return DEFAULT_AUTH_CURSOS.filter(
    (curso) => curso.instituicaoId === instituicaoId
  ).map((curso) => curso.id);
}

export function resolveChDisplayLabel(
  tipoCh: string,
  cursoId?: string | null
): string {
  if (tipoCh === "Flexibilizada" && cursoId === "uemg-eng-computacao") {
    return "Eletiva";
  }
  return tipoCh;
}

export async function getSavedInstituicaoId(): Promise<AppInstituicaoId> {
  try {
    const raw = (await AsyncStorage.getItem(INSTITUTION_STORAGE_KEY))?.trim();
    if (raw && isAppInstituicaoId(raw)) {
      return raw;
    }
  } catch {
    // AsyncStorage indisponível
  }
  return DEFAULT_INSTITUICAO_ID;
}

export async function saveSelectedInstituicaoId(
  id: AppInstituicaoId
): Promise<void> {
  try {
    await AsyncStorage.setItem(INSTITUTION_STORAGE_KEY, id);
  } catch {
    // AsyncStorage indisponível
  }
}

export async function getSavedCursoId(
  instituicaoId: AppInstituicaoId
): Promise<AppCursoId> {
  const cursos = listCursosByInstituicao(instituicaoId);
  const fallback = cursos[0] ?? "eng-computacao";
  try {
    const raw = (await AsyncStorage.getItem(CURSO_STORAGE_KEY))?.trim();
    if (raw && isAppCursoId(raw) && cursos.includes(raw)) {
      return raw;
    }
  } catch {
    // AsyncStorage indisponível
  }
  return fallback;
}

export async function saveSelectedCursoId(cursoId: AppCursoId): Promise<void> {
  try {
    await AsyncStorage.setItem(CURSO_STORAGE_KEY, cursoId);
  } catch {
    // AsyncStorage indisponível
  }
}
