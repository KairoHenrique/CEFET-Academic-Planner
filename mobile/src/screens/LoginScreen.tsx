import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type {
  AppCursoId,
  AppInstituicaoId,
  AuthCursoOption,
  AuthInstituicaoOption,
} from "@acme/api-contracts";
import { getAuthConfig } from "../auth/api";
import {
  DEFAULT_AUTH_CURSOS,
  DEFAULT_AUTH_INSTITUICOES,
  DEFAULT_INSTITUICAO_ID,
  getInstituicaoMeta,
  getSavedCursoId,
  getSavedInstituicaoId,
  resolveInstituicaoIdForCurso,
  saveSelectedCursoId,
  saveSelectedInstituicaoId,
} from "../auth/institution-catalog";
import { AuthModeTabs, type AuthPanelMode } from "../features/auth/AuthModeTabs";
import { CloudLoginForm } from "../features/auth/CloudLoginForm";
import { LegalFooterLinks } from "../features/auth/LegalConsentField";
import { LoginCard } from "../features/auth/LoginCard";
import { RegisterForm } from "../features/auth/RegisterForm";
import { brand } from "../theme/brand";

type Props = {
  apiConfigured: boolean;
  initialMode?: AuthPanelMode;
};

/**
 * Auth F28 — mesmo `/login` do site: seleção de instituição + curso persistida + Entrar | Criar conta.
 */
export function LoginScreen({
  apiConfigured,
  initialMode = "login",
}: Props) {
  const [panel, setPanel] = useState<AuthPanelMode>(initialMode);
  const [instituicoes, setInstituicoes] = useState<
    readonly AuthInstituicaoOption[]
  >(DEFAULT_AUTH_INSTITUICOES);
  const [cursos, setCursos] =
    useState<readonly AuthCursoOption[]>(DEFAULT_AUTH_CURSOS);
  const [instituicaoId, setInstituicaoId] = useState<AppInstituicaoId>(
    DEFAULT_INSTITUICAO_ID
  );
  const [cursoId, setCursoId] = useState<AppCursoId>("eng-computacao");

  useEffect(() => {
    let active = true;
    void (async () => {
      const savedInst = await getSavedInstituicaoId();
      const savedCurso = await getSavedCursoId(savedInst);
      if (!active) return;
      setInstituicaoId(savedInst);
      setCursoId(savedCurso);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!apiConfigured) return;
    void getAuthConfig()
      .then((config) => {
        if (config.instituicoes?.length) setInstituicoes(config.instituicoes);
        if (config.cursos?.length) {
          setCursos(
            config.cursos.map((c) => ({
              ...c,
              instituicaoId:
                c.instituicaoId ?? resolveInstituicaoIdForCurso(c.id),
            }))
          );
        }
      })
      .catch(() => {
        // Mantém fallback local.
      });
  }, [apiConfigured]);

  const selectedInstituicao = useMemo<AuthInstituicaoOption>(() => {
    const found = instituicoes.find((item) => item.id === instituicaoId);
    return found ?? getInstituicaoMeta(instituicaoId);
  }, [instituicoes, instituicaoId]);

  const filteredCursos = useMemo(
    () =>
      cursos.filter(
        (curso) =>
          (curso.instituicaoId ?? resolveInstituicaoIdForCurso(curso.id)) ===
          instituicaoId
      ),
    [cursos, instituicaoId]
  );

  const effectiveCursoId = useMemo<AppCursoId>(() => {
    if (filteredCursos.some((curso) => curso.id === cursoId)) {
      return cursoId;
    }
    return filteredCursos[0]?.id ?? "eng-computacao";
  }, [filteredCursos, cursoId]);

  const handleInstituicaoChange = (next: AppInstituicaoId) => {
    setInstituicaoId(next);
    void saveSelectedInstituicaoId(next);
    void (async () => {
      const savedCurso = await getSavedCursoId(next);
      const nextCursos = cursos.filter(
        (curso) =>
          (curso.instituicaoId ?? resolveInstituicaoIdForCurso(curso.id)) ===
          next
      );
      const valid = nextCursos.some((curso) => curso.id === savedCurso)
        ? savedCurso
        : nextCursos[0]?.id ?? savedCurso;
      setCursoId(valid);
      void saveSelectedCursoId(valid);
    })();
  };

  const handleCursoChange = (next: AppCursoId) => {
    setCursoId(next);
    void saveSelectedCursoId(next);
  };

  const subtitle =
    panel === "register"
      ? `Cadastre-se com CPF e senha do ${selectedInstituicao.portalLabel}.`
      : `Entre com CPF e senha do ${selectedInstituicao.portalLabel}.`;

  return (
    <LoginCard
      institutionLabel={selectedInstituicao.shortLabel}
      subtitle={subtitle}
      foot={<LegalFooterLinks />}
    >
      {!apiConfigured ? (
        <View style={styles.warnBox}>
          <Text style={styles.warn}>
            Falta EXPO_PUBLIC_API_BASE_URL no mobile/.env
          </Text>
        </View>
      ) : null}

      <View style={styles.instWrap}>
        <Text style={styles.instLabel}>Instituição</Text>
        <View style={styles.instRow}>
          {instituicoes.map((inst) => {
            const active = inst.id === instituicaoId;
            return (
              <Pressable
                key={inst.id}
                style={[styles.instPill, active && styles.instPillActive]}
                onPress={() => handleInstituicaoChange(inst.id)}
              >
                <Text
                  style={[
                    styles.instPillText,
                    active && styles.instPillTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {inst.shortLabel} — Divinópolis
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <AuthModeTabs mode={panel} onChange={setPanel} />

      {panel === "login" ? (
        <CloudLoginForm
          apiConfigured={apiConfigured}
          instituicao={selectedInstituicao}
          cursos={filteredCursos}
          cursoId={effectiveCursoId}
          onCursoChange={handleCursoChange}
        />
      ) : (
        <RegisterForm
          instituicao={selectedInstituicao}
          cursos={filteredCursos}
          cursoId={effectiveCursoId}
          onCursoChange={handleCursoChange}
          apiConfigured={apiConfigured}
          onGoToLogin={() => setPanel("login")}
        />
      )}
    </LoginCard>
  );
}

const styles = StyleSheet.create({
  warnBox: {
    marginBottom: 4,
  },
  warn: {
    color: brand.danger,
    textAlign: "center",
    fontSize: 13,
    fontFamily: brand.fontBody,
  },
  instWrap: {
    gap: 6,
  },
  instLabel: {
    fontSize: 12,
    fontFamily: brand.fontBodyBold,
    fontWeight: "700",
    color: brand.textSecondary,
  },
  instRow: {
    flexDirection: "row",
    gap: 8,
  },
  instPill: {
    flex: 1,
    minHeight: 42,
    borderRadius: brand.radiusMd,
    borderWidth: 1,
    borderColor: brand.border,
    backgroundColor: "rgba(0,0,0,0.25)",
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  instPillActive: {
    borderColor: brand.gold,
    backgroundColor: "rgba(212,168,67,0.16)",
  },
  instPillText: {
    fontSize: 12,
    fontFamily: brand.fontBodySemi,
    fontWeight: "600",
    color: brand.textSecondary,
  },
  instPillTextActive: {
    color: brand.gold200,
    fontFamily: brand.fontBodyBold,
    fontWeight: "700",
  },
});
