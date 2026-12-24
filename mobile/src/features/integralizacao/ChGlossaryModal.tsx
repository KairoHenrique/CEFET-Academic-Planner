import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  getInstituicaoMetaForCurso,
  resolveCursoLabel,
} from "../../auth/institution-catalog";
import { getSession } from "../../auth/session";
import { brand } from "../../theme/brand";

type GlossaryEntry = {
  title: string;
  summary: string;
  description: string;
  examples: string[];
  ppcHours: number;
  regulation?: string;
};

type PpcHoursByType = {
  obrigatoria: number;
  optativa: number;
  complementar: number;
  extensao: number;
  flexibilizada: number;
  total: number;
};

function ppcHoursForCurso(cursoId?: string | null): PpcHoursByType {
  switch (cursoId) {
    case "eng-mecatronica":
      return {
        obrigatoria: 3450,
        optativa: 270,
        complementar: 150,
        extensao: 435,
        flexibilizada: 0,
        total: 4305,
      };
    case "design-moda":
      return {
        obrigatoria: 1888,
        optativa: 250,
        complementar: 125,
        extensao: 262,
        flexibilizada: 75,
        total: 2600,
      };
    case "uemg-eng-computacao":
      return {
        obrigatoria: 3525,
        optativa: 225,
        complementar: 150,
        extensao: 405,
        flexibilizada: 90,
        total: 4395,
      };
    case "eng-computacao":
    default:
      return {
        obrigatoria: 3105,
        optativa: 360,
        complementar: 375,
        extensao: 450,
        flexibilizada: 30,
        total: 4320,
      };
  }
}

function buildGlossary(cursoId?: string | null): {
  badge: string;
  intro: string;
  entries: GlossaryEntry[];
  isUemg: boolean;
} {
  const inst = getInstituicaoMetaForCurso(cursoId);
  const isUemg = inst.id === "uemg-div";
  const hours = ppcHoursForCurso(cursoId);
  const cursoLabel = resolveCursoLabel(cursoId);
  const totalFormatted = hours.total.toLocaleString("pt-BR");
  const regulationBase = `${cursoLabel} — ${inst.campusLabel} (PPC · ${totalFormatted} h totais)`;

  const entries: GlossaryEntry[] = [
    {
      title: "Obrigatória",
      summary:
        "Disciplinas e componentes da matriz curricular que você precisa cursar e aprovar.",
      description: `No ${inst.portalLabel}, somam-se as horas dos componentes curriculares obrigatórios do PPC — núcleo básico, profissionalizante e específico, incluindo laboratórios, TCC/PFC e estágio previstos na grade.`,
      examples: [
        "Disciplinas da grade obrigatória do seu PPC",
        "Laboratórios, TCC/PFC e estágio curricular previstos na matriz",
      ],
      ppcHours: hours.obrigatoria,
      regulation: regulationBase,
    },
    {
      title: isUemg ? "Optativa" : "Optativa (eletiva)",
      summary:
        "Disciplinas optativas do catálogo do seu curso, escolhidas na matrícula.",
      description: isUemg
        ? "Componentes optativos listados no PPC de Engenharia da Computação (UEMG Divinópolis), totalizando 225 h (15 créditos)."
        : `Componentes optativos listados no PPC do curso. No ${inst.portalLabel}, contam aqui apenas eletivas do catálogo do curso.`,
      examples: [
        "Optativas do catálogo do PPC do seu curso",
        "Disciplinas homologadas pelo colegiado do curso",
      ],
      ppcHours: hours.optativa,
      regulation: isUemg
        ? regulationBase
        : `Resoluções ${inst.shortLabel} · catálogo de optativas do PPC`,
    },
    {
      title: "Complementar (ACC)",
      summary:
        "Atividades Complementares de Curso (ACC) homologadas fora da grade rígida.",
      description: `Inclui iniciação científica, monitoria, extensão comunitária, eventos e cursos com validação do colegiado. Você pode cadastrar horas que o ${inst.portalLabel} ainda não refletiu.`,
      examples: [
        `IC/PIC e monitoria em disciplina da ${inst.shortLabel}`,
        "Cursos, semanas acadêmicas e eventos com certificado homologado",
      ],
      ppcHours: hours.complementar,
      regulation: isUemg
        ? regulationBase
        : `DECOM ${inst.shortLabel} · Res. CEPE 24/08, CEPE 39/10, CGRAD 17/11 e 19/11`,
    },
    {
      title: "Extensão universitária",
      summary:
        "Ações de extensão (universidade ↔ sociedade), com meta proporcional do PPC.",
      description: `Atividades extensionistas registradas no ${inst.portalLabel} e vinculadas à política de extensão da ${inst.shortLabel}.`,
      examples: [
        `Projeto extensionista da ${inst.shortLabel} com CH lançada em Extensão`,
        "Ação comunitária validada no histórico escolar",
      ],
      ppcHours: hours.extensao,
      regulation: isUemg
        ? regulationBase
        : `Res. CEPE 04/22 · Política de Extensão ${inst.shortLabel}`,
    },
    isUemg
      ? {
          title: "Eletiva",
          summary:
            "Disciplinas eletivas (Eletiva I e II) cursadas em outros cursos de graduação.",
          description:
            "Para enriquecimento cultural e atualização, o PPC exige 90 h (6 créditos) em disciplinas eletivas de qualquer outro curso de graduação da UEMG que não pertençam à matriz de Engenharia da Computação.",
          examples: [
            "Eletiva I (45h) e Eletiva II (45h) cursadas em outro curso de graduação",
            "Disciplina fora da matriz de Eng. Computação validada como eletiva",
          ],
          ppcHours: hours.flexibilizada,
          regulation: regulationBase,
        }
      : {
          title: "Flexibilizada",
          summary:
            "CH de vivências especiais previstas no PPC e validadas pelo colegiado.",
          description:
            "Horas reconhecidas por experiências ou equivalências fora do fluxo padrão da grade — intercâmbio homologado, validação de competência ou atividade flexibilizada prevista no regulamento do curso.",
          examples: [
            "Intercâmbio ou equivalência de disciplina aprovada pelo colegiado",
            "Atividade flexibilizada prevista no PPC com validação formal",
          ],
          ppcHours: hours.flexibilizada,
          regulation: regulationBase,
        },
  ];

  return {
    badge: `${inst.shortLabel} · ${cursoLabel}`,
    intro: `O ${inst.portalLabel} agrupa sua formação em cinco tipos de carga horária. Os totais exigidos vêm do PPC do seu curso; o progresso é atualizado pelo histórico escolar e pelas horas homologadas.`,
    entries,
    isUemg,
  };
}

type Props = {
  open: boolean;
  onClose: () => void;
};

/** Espelho de `ChGlossaryModal` + `ChGlossaryContent`. */
export function ChGlossaryModal({ open, onClose }: Props) {
  const cursoId = getSession()?.cursoId;
  const { badge, intro, entries, isUemg } = buildGlossary(cursoId);

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Entenda suas horas</Text>
            <Text style={styles.badge}>{badge}</Text>
          </View>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>{intro}</Text>
            {entries.map((entry) => (
              <View key={entry.title} style={styles.item}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>{entry.title}</Text>
                  <Text style={styles.itemHours}>{entry.ppcHours}h</Text>
                </View>
                <Text style={styles.summary}>{entry.summary}</Text>
                <Text style={styles.description}>{entry.description}</Text>
                <Text style={styles.examplesLabel}>Exemplos</Text>
                {entry.examples.map((ex) => (
                  <Text key={ex} style={styles.example}>
                    · {ex}
                  </Text>
                ))}
                {entry.regulation ? (
                  <Text style={styles.regulation}>
                    <Text style={styles.regulationLabel}>Referência: </Text>
                    {entry.regulation}
                  </Text>
                ) : null}
              </View>
            ))}
            {isUemg ? (
              <Text style={styles.footer}>
                Fonte: PPC Engenharia da Computação — UEMG Divinópolis (Res. COEPE/UEMG nº 293/2021 · Currículo Div 16).
              </Text>
            ) : (
              <Text style={styles.footer}>
                Fontes: PPC UFCIMG Divinópolis, portal DECOM —{" "}
                <Text
                  style={styles.link}
                  onPress={() =>
                    void Linking.openURL(
                      "https://www.decom.cefetmg.br/ensino/graduacao/engenharia-de-computacao/atividades-complementares/"
                    )
                  }
                >
                  Atividades Complementares
                </Text>
                {" · "}
                <Text
                  style={styles.link}
                  onPress={() =>
                    void Linking.openURL("https://www.dedc.cefetmg.br/faq/")
                  }
                >
                  Extensão (DEDC)
                </Text>
              </Text>
            )}
          </ScrollView>
          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>Fechar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "92%",
    backgroundColor: brand.bgSecondary,
    borderTopLeftRadius: brand.radiusLg,
    borderTopRightRadius: brand.radiusLg,
    borderWidth: 1,
    borderColor: brand.border,
    padding: 16,
    paddingBottom: 24,
  },
  header: {
    marginBottom: 12,
    gap: 6,
  },
  title: {
    fontSize: 17,
    fontFamily: brand.fontBodyBold,
    fontWeight: "700",
    color: brand.text,
  },
  badge: {
    alignSelf: "flex-start",
    fontSize: 11,
    fontFamily: brand.fontBodySemi,
    fontWeight: "600",
    color: brand.gold200,
    backgroundColor: "rgba(212,168,67,0.12)",
    borderWidth: 1,
    borderColor: "rgba(212,168,67,0.35)",
    borderRadius: brand.radiusSm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: "hidden",
  },
  scroll: { maxHeight: 520 },
  intro: {
    fontSize: 13,
    fontFamily: brand.fontBody,
    color: brand.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  item: {
    borderWidth: 1,
    borderColor: brand.borderMuted,
    borderRadius: brand.radiusMd,
    padding: 12,
    marginBottom: 10,
    gap: 6,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    alignItems: "flex-start",
  },
  itemTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: brand.fontBodyBold,
    fontWeight: "700",
    color: brand.text,
  },
  itemHours: {
    fontSize: 13,
    fontFamily: brand.fontDisplayExtra,
    fontWeight: "700",
    color: brand.gold300,
  },
  summary: {
    fontSize: 13,
    fontFamily: brand.fontBodySemi,
    fontWeight: "600",
    color: brand.textSecondary,
    lineHeight: 18,
  },
  description: {
    fontSize: 12,
    fontFamily: brand.fontBody,
    color: brand.textMuted,
    lineHeight: 17,
  },
  examplesLabel: {
    marginTop: 4,
    fontSize: 11,
    fontFamily: brand.fontBodyBold,
    fontWeight: "700",
    color: brand.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  example: {
    fontSize: 12,
    fontFamily: brand.fontBody,
    color: brand.textSecondary,
    lineHeight: 17,
  },
  regulation: {
    marginTop: 4,
    fontSize: 11,
    fontFamily: brand.fontBody,
    color: brand.textMuted,
    lineHeight: 15,
  },
  regulationLabel: {
    fontFamily: brand.fontBodySemi,
    fontWeight: "600",
    color: brand.textSecondary,
  },
  footer: {
    marginTop: 4,
    marginBottom: 12,
    fontSize: 11,
    fontFamily: brand.fontBody,
    color: brand.textMuted,
    lineHeight: 16,
  },
  link: {
    color: brand.gold200,
    textDecorationLine: "underline",
  },
  closeBtn: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: "center",
    borderRadius: brand.radiusMd,
    borderWidth: 1,
    borderColor: brand.border,
  },
  closeText: {
    fontFamily: brand.fontBodySemi,
    fontWeight: "600",
    color: brand.textSecondary,
  },
});
