"use client";

import { Icon } from "@/components/ui/Icon";
import { useDisciplinaHistoricoToggle } from "@/hooks/useDisciplinaHistoricoToggle";
import type { DisciplinaHistoricoDto } from "@/lib/types/disciplinas-api";

interface SubjectManualCompletionBarProps {
  code: string;
  historico?: DisciplinaHistoricoDto;
}

export function SubjectManualCompletionBar({
  code,
  historico,
}: SubjectManualCompletionBarProps) {
  const { setCompleted, isPending, error } = useDisciplinaHistoricoToggle(code);

  const syncedCompleted = Boolean(historico?.syncedCompleted);
  const manual = Boolean(historico?.manual);
  const completed = Boolean(historico?.completed);

  const handleToggle = (next: boolean) => {
    void setCompleted(next).catch(() => undefined);
  };

  return (
    <div
      className="card"
      style={{
        padding: "14px 18px",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
      role="region"
      aria-label="Status no histórico do curso"
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Icon
          name={completed ? "check" : "books"}
          size={18}
          aria-hidden
        />
        <div>
          {syncedCompleted ? (
            <p style={{ margin: 0, fontWeight: 600, fontSize: "0.92rem" }}>
              Aprovada no histórico oficial
              {historico?.semestre ? ` · ${historico.semestre}` : ""}
            </p>
          ) : manual ? (
            <p style={{ margin: 0, fontWeight: 600, fontSize: "0.92rem" }}>
              Já concluída (marcada manualmente)
            </p>
          ) : (
            <p style={{ margin: 0, fontWeight: 600, fontSize: "0.92rem" }}>
              Já cursou ou aproveitou esta matéria?
            </p>
          )}
          <p
            style={{
              margin: "2px 0 0",
              fontSize: "0.8rem",
              opacity: 0.78,
            }}
          >
            {syncedCompleted
              ? manual
                ? "Também existe uma marcação manual redundante salva neste curso."
                : "Preservada automaticamente na sincronização do portal."
              : manual
                ? "Não é apagada ao sincronizar e já desbloqueia dependentes no Mapa."
                : "Útil para transferência ou equivalência ainda não refletida no histórico."}
          </p>
          {error ? (
            <p
              role="alert"
              style={{
                margin: "6px 0 0",
                fontSize: "0.8rem",
                color: "var(--danger, #f87171)",
              }}
            >
              {error}
            </p>
          ) : null}
        </div>
      </div>

      {manual ? (
        <button
          type="button"
          className="btn-outline"
          disabled={isPending}
          onClick={() => handleToggle(false)}
        >
          {isPending
            ? "Salvando…"
            : syncedCompleted
              ? "Remover marcação manual"
              : "Desmarcar"}
        </button>
      ) : !syncedCompleted ? (
        <button
          type="button"
          className="btn-outline"
          disabled={isPending}
          onClick={() => handleToggle(true)}
        >
          <Icon name="check" size={14} aria-hidden />
          {isPending ? "Salvando…" : "Marcar como já feita"}
        </button>
      ) : null}
    </div>
  );
}
