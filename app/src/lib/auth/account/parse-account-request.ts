import { validationError } from "@/lib/api/errors";
import { isAppCursoId } from "@/lib/auth/account/curso-catalog";
import {
  isAppInstituicaoId,
  resolveInstituicaoIdForCurso,
} from "@/lib/auth/account/institution-catalog";
import { isValidCpf, normalizeCpf } from "@/lib/auth/account/cpf";
import {
  isValidEmail,
  isValidTelefone,
  normalizeEmail,
  normalizeTelefone,
} from "@/lib/auth/account/contact-fields";
import type { LoginAccountInput, RegisterAccountInput } from "@/lib/auth/account/types";
import {
  isValidFriendMatricula,
  normalizeFriendMatricula,
} from "@/lib/billing/referrals/normalize-friend-matricula";
import { parseLegalConsent } from "@/lib/legal/parse-legal-consent";

function readStringField(
  body: Record<string, unknown>,
  field: string
): string {
  const value = body[field];
  if (typeof value !== "string") {
    throw validationError(`Campo "${field}" é obrigatório.`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw validationError(`Campo "${field}" é obrigatório.`);
  }

  return trimmed;
}

function parseOptionalFriendMatricula(
  payload: Record<string, unknown>
): string | undefined {
  const raw = payload.friendMatricula;
  if (raw == null || raw === "") {
    return undefined;
  }
  if (typeof raw !== "string") {
    throw validationError("Matrícula do amigo inválida.");
  }

  const matricula = normalizeFriendMatricula(raw);
  if (!matricula) {
    return undefined;
  }

  if (!isValidFriendMatricula(matricula)) {
    throw validationError(
      "Matrícula do amigo inválida. Use a matrícula do SIGAA (sem espaços)."
    );
  }

  return matricula;
}

export function parseRegisterAccountRequest(
  body: unknown
): RegisterAccountInput {
  if (!body || typeof body !== "object") {
    throw validationError("Corpo JSON inválido.");
  }

  const payload = body as Record<string, unknown>;
  const email = normalizeEmail(readStringField(payload, "email"));
  const telefone = normalizeTelefone(readStringField(payload, "telefone"));
  const cpf = normalizeCpf(readStringField(payload, "cpf"));
  const cursoIdRaw = readStringField(payload, "cursoId");
  const password = readStringField(payload, "password");
  const friendMatricula = parseOptionalFriendMatricula(payload);

  if (!isValidEmail(email)) {
    throw validationError("E-mail inválido.");
  }

  if (!isValidTelefone(telefone)) {
    throw validationError("Telefone inválido. Use DDD + número (10 ou 11 dígitos).");
  }

  if (!isValidCpf(cpf)) {
    throw validationError("CPF inválido.");
  }

  if (!isAppCursoId(cursoIdRaw)) {
    throw validationError("Curso inválido.");
  }

  const resolvedInstituicaoId = resolveInstituicaoIdForCurso(cursoIdRaw);
  const rawInstituicaoId = payload.instituicaoId;
  if (rawInstituicaoId != null && rawInstituicaoId !== "") {
    if (
      typeof rawInstituicaoId !== "string" ||
      !isAppInstituicaoId(rawInstituicaoId.trim())
    ) {
      throw validationError("Instituição inválida.");
    }
    if (rawInstituicaoId.trim() !== resolvedInstituicaoId) {
      throw validationError("Curso não pertence à instituição selecionada.");
    }
  }

  if (password.length < 4) {
    throw validationError("Senha do portal muito curta.");
  }

  const legalConsent = parseLegalConsent(payload);

  return {
    email,
    telefone,
    cpf,
    instituicaoId: resolvedInstituicaoId,
    cursoId: cursoIdRaw,
    password,
    friendMatricula,
    legalConsent,
  };
}

export function parseLoginAccountRequest(body: unknown): LoginAccountInput {
  if (!body || typeof body !== "object") {
    throw validationError("Corpo JSON inválido.");
  }

  const payload = body as Record<string, unknown>;
  const cpf = normalizeCpf(readStringField(payload, "cpf"));
  const password = readStringField(payload, "password");

  if (!isValidCpf(cpf)) {
    throw validationError("CPF inválido.");
  }

  if (password.length < 4) {
    throw validationError("Senha inválida.");
  }

  let cursoId: LoginAccountInput["cursoId"];
  const rawCursoId = payload.cursoId;
  if (rawCursoId != null && rawCursoId !== "") {
    if (typeof rawCursoId !== "string" || !isAppCursoId(rawCursoId.trim())) {
      throw validationError("Curso inválido.");
    }
    cursoId = rawCursoId.trim() as NonNullable<LoginAccountInput["cursoId"]>;
  }

  let instituicaoId: LoginAccountInput["instituicaoId"];
  const rawInstituicaoId = payload.instituicaoId;
  if (rawInstituicaoId != null && rawInstituicaoId !== "") {
    if (
      typeof rawInstituicaoId !== "string" ||
      !isAppInstituicaoId(rawInstituicaoId.trim())
    ) {
      throw validationError("Instituição inválida.");
    }
    instituicaoId = rawInstituicaoId.trim() as NonNullable<
      LoginAccountInput["instituicaoId"]
    >;
    if (cursoId && resolveInstituicaoIdForCurso(cursoId) !== instituicaoId) {
      throw validationError("Curso não pertence à instituição selecionada.");
    }
  } else if (cursoId) {
    instituicaoId = resolveInstituicaoIdForCurso(cursoId);
  }

  return { cpf, password, instituicaoId, cursoId };
}
