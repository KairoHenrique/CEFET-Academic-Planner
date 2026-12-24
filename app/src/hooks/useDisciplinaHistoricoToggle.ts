"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, patchDisciplinaHistorico } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";

export function useDisciplinaHistoricoToggle(code: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (completed: boolean) =>
      patchDisciplinaHistorico(code, completed),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.disciplina(code) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.mapa() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.mapaGrafo() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.integralizacao() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard() }),
      ]);
    },
  });

  const error =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error
        ? "Não foi possível atualizar o status da disciplina."
        : null;

  return {
    setCompleted: (completed: boolean) => mutation.mutateAsync(completed),
    isPending: mutation.isPending,
    error,
  };
}
