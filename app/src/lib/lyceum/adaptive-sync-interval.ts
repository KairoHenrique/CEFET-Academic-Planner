export const UEMG_MAX_ACCOUNTS_PER_TICK = 15;

/**
 * Intervalo adaptativo de sync automático da UEMG (Lyceum) conforme o número
 * de contas ativas (últimos 15 dias) rodando na Cloudflare Workers:
 * - até 15 alunos ativos: a cada 15 min (todos em 1 tick)
 * - 16 a 30 alunos ativos: a cada 30 min (15/tick × 2 ticks)
 * - acima de 30 alunos ativos: a cada 60 min (15/tick × 4 ticks = até 60/h)
 */
export function resolveAdaptiveUemgSyncIntervalMinutes(
  activeCount: number
): number {
  if (activeCount <= 15) return 15;
  if (activeCount <= 30) return 30;
  return 60;
}

/** Margem de jitter (minutos) para não pular um tick por alguns segundos. */
export function resolveUemgCooldownThresholdMinutes(
  intervalMinutes: number
): number {
  if (intervalMinutes <= 15) return 14;
  if (intervalMinutes <= 30) return 28;
  return 55;
}
