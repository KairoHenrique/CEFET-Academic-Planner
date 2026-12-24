import { normalizeCpf } from "@/lib/auth/account/cpf";
import type { AppCursoId } from "@/lib/auth/account/types";

const INTERNAL_DOMAIN = "accounts.acme-hub.internal";

export function buildInternalAuthEmail(
  cpfRaw: string,
  cursoId?: AppCursoId
): string {
  const cpf = normalizeCpf(cpfRaw);
  if (cursoId) {
    return `cpf.${cpf}.${cursoId}@${INTERNAL_DOMAIN}`;
  }
  return `cpf.${cpf}@${INTERNAL_DOMAIN}`;
}
