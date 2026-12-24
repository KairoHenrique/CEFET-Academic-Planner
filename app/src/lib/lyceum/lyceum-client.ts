import { ApiError } from "@/lib/api/errors";
import { LyceumCookieJar } from "@/lib/lyceum/cookie-jar";
import { encryptLyceumPassword } from "@/lib/lyceum/encrypt-password";
import type {
  LyceumAlunoVinculo,
  LyceumAtividadesComplementaresResponse,
  LyceumAtividadesExtensaoResponse,
  LyceumBoletimDisciplina,
  LyceumCabecalhoHistorico,
  LyceumDadosAcademicos,
  LyceumDisciplinaMatriculada,
  LyceumFrequenciaSummaryItem,
  LyceumFullPayload,
  LyceumHistoricoItem,
  LyceumHorarioAulaItem,
  LyceumIndiceRendimentoItem,
  LyceumTarefaItem,
  LyceumTrabalhoItem,
} from "@/lib/lyceum/types";

export const LYCEUM_BASE_URL = "https://uemg.lyceum.com.br/aluno";
const LYCEUM_TIMEOUT_MS = 20_000;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

interface FetchOptions {
  method?: "GET" | "POST";
  body?: string;
  contentType?: string;
  lyceumUsuario: string;
  transacao: string;
}

async function fetchWithCookies(
  jar: LyceumCookieJar,
  url: string,
  options: FetchOptions
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LYCEUM_TIMEOUT_MS);

  const headers: Record<string, string> = {
    Accept: "application/json, text/plain, */*",
    "accept-language-portal": "pt_br",
    "x-lyceum-usuario": options.lyceumUsuario,
    "x-lyceum-transacao": options.transacao,
    "User-Agent": USER_AGENT,
  };

  const cookieHeader = jar.toCookieHeader();
  if (cookieHeader) {
    headers.Cookie = cookieHeader;
  }
  if (options.contentType) {
    headers["Content-Type"] = options.contentType;
  }

  try {
    const response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body,
      redirect: "manual",
      signal: controller.signal,
    });
    jar.absorbResponse(response);
    return response;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    throw new ApiError(
      "SIGAA_OFFLINE",
      `Não foi possível conectar ao Lyceum (UEMG): ${msg}`,
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLyceumJson<T>(
  jar: LyceumCookieJar,
  path: string,
  lyceumUsuario: string,
  transacao: string
): Promise<T> {
  const response = await fetchWithCookies(jar, `${LYCEUM_BASE_URL}${path}`, {
    lyceumUsuario,
    transacao,
  });

  if (response.status === 401 || response.status === 403) {
    throw new ApiError(
      "INVALID_CREDENTIALS",
      "Sessão expirada ou acesso negado pelo Lyceum.",
      401
    );
  }
  if (!response.ok) {
    throw new ApiError(
      "SIGAA_OFFLINE",
      `Lyceum retornou HTTP ${response.status} em ${path}.`,
      502
    );
  }

  const text = await response.text();
  if (!text.trim()) {
    return null as T;
  }
  return JSON.parse(text) as T;
}

function unwrapContentArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") {
    const content = (value as Record<string, unknown>).content;
    if (Array.isArray(content)) return content as T[];
  }
  return [];
}

function selectActiveVinculo(
  vinculos: LyceumAlunoVinculo[]
): LyceumAlunoVinculo | null {
  if (vinculos.length === 0) return null;

  const active = vinculos.find(
    (item) => item.situacaoAluno?.trim().toLowerCase() === "ativo"
  );
  if (active) return active;

  const comp = vinculos.find((item) =>
    item.nomeCurso?.toLowerCase().includes("computa")
  );
  return comp ?? vinculos[0];
}

export async function fetchLyceumStudentData(input: {
  username: string;
  password: string;
}): Promise<LyceumFullPayload> {
  const username = input.username.trim();
  const password = input.password;
  if (!username || !password) {
    throw new ApiError(
      "INVALID_CREDENTIALS",
      "Informe CPF e senha do Lyceum.",
      401
    );
  }

  const jar = new LyceumCookieJar();
  const loginTransacao = `${LYCEUM_BASE_URL}/#/login`;

  // 1) Bootstrap cookies GoCache + JSESSIONID
  await fetchWithCookies(jar, `${LYCEUM_BASE_URL}/`, {
    lyceumUsuario: "null",
    transacao: loginTransacao,
  });
  await fetchWithCookies(
    jar,
    `${LYCEUM_BASE_URL}/apix/comum/recurso?aplicacao=ALUNO_RESP&objeto=JAVASCRIPT`,
    { lyceumUsuario: "null", transacao: loginTransacao }
  );

  // 2) Chave pública RSA para encriptar apenas a senha
  const keyResp = await fetchWithCookies(
    jar,
    `${LYCEUM_BASE_URL}/config-properties/public-key`,
    { lyceumUsuario: "null", transacao: loginTransacao }
  );
  const publicKeyPem = await keyResp.text();
  if (!keyResp.ok || !publicKeyPem.includes("BEGIN PUBLIC KEY")) {
    throw new ApiError(
      "SIGAA_OFFLINE",
      "Não foi possível obter a chave pública do Lyceum.",
      502
    );
  }

  const encryptedPassword = encryptLyceumPassword(password, publicKeyPem);

  // 3) POST /aluno/auth
  const formBody = new URLSearchParams({
    username,
    password: encryptedPassword,
    recaptchaResponse: "",
  }).toString();

  const authResp = await fetchWithCookies(jar, `${LYCEUM_BASE_URL}/auth`, {
    method: "POST",
    contentType: "application/x-www-form-urlencoded",
    body: formBody,
    lyceumUsuario: "null",
    transacao: loginTransacao,
  });

  const userData = jar.parseUserDataCookie();
  if (!authResp.ok || !userData?.id) {
    throw new ApiError(
      "INVALID_CREDENTIALS",
      "CPF ou senha do Lyceum incorretos.",
      401
    );
  }

  const codPessoa = userData.id;
  const lyceumUsuario = `responsavel: ${codPessoa}`;
  const homeTransacao = `${LYCEUM_BASE_URL}/#/home`;

  // 4) Vínculos do aluno para localizar codAluno ativo
  const vinculosRaw = await fetchLyceumJson<unknown>(
    jar,
    `/apix/api/rest/alunos/user/${encodeURIComponent(codPessoa)}`,
    lyceumUsuario,
    homeTransacao
  );
  const vinculos = unwrapContentArray<LyceumAlunoVinculo>(vinculosRaw);
  const vinculo = selectActiveVinculo(vinculos);
  if (!vinculo?.codAluno) {
    throw new ApiError(
      "NOT_FOUND",
      "Nenhum vínculo de aluno encontrado no Lyceum para este CPF.",
      404
    );
  }

  const codAluno = String(vinculo.codAluno);
  const encPessoa = encodeURIComponent(codPessoa);
  const encAluno = encodeURIComponent(codAluno);

  // 5) Coleta paralela dos módulos acadêmicos (somente leitura)
  const [
    dadosAcademicosRes,
    cabecalhoHistoricoRes,
    historicoRes,
    ativCompRes,
    ativExtRes,
    disciplinasMatRes,
    horariosRes,
    boletimRes,
    frequenciasRes,
    trabalhosRes,
    tarefasRes,
    indicesRes,
  ] = await Promise.allSettled([
    fetchLyceumJson<LyceumDadosAcademicos>(
      jar,
      `/apix/pessoas/codAluno/${encAluno}/obterDadosAcademicos`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home`
    ),
    fetchLyceumJson<LyceumCabecalhoHistorico>(
      jar,
      `/apix/matricula/aluno/${encAluno}/listarCabecalhoHistorico`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/historico`
    ),
    fetchLyceumJson<LyceumHistoricoItem[]>(
      jar,
      `/apix/matricula/aluno/${encAluno}/listarHistoricoSimplificado`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/historico`
    ),
    fetchLyceumJson<LyceumAtividadesComplementaresResponse>(
      jar,
      `/apix/matricula/listar-atividades-complementares?idAluno=${encAluno}&idPessoa=${encPessoa}`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/historico`
    ),
    fetchLyceumJson<LyceumAtividadesExtensaoResponse>(
      jar,
      `/apix/matricula/listar-atividades-extensao?idAluno=${encAluno}`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/historico`
    ),
    fetchLyceumJson<LyceumDisciplinaMatriculada[]>(
      jar,
      `/apix/matricula/obterDisciplinasMatriculadasPreMatriculadas?codAluno=${encAluno}&codPessoa=${encPessoa}`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/disciplinas`
    ),
    fetchLyceumJson<unknown>(
      jar,
      `/apix/api/rest/alunos/codPessoa/${encPessoa}/codAluno/${encAluno}/dia/0/HorariosAula?page=0&size=1000`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/aulas`
    ),
    fetchLyceumJson<LyceumBoletimDisciplina[]>(
      jar,
      `/apix/pessoas/${encPessoa}/alunos/${encAluno}/boletim`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/boletim`
    ),
    fetchLyceumJson<unknown>(
      jar,
      `/apix/api/rest/alunos/codAluno/${encAluno}/codPessoa/${encPessoa}/Frequencias?page=0&size=1000`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/frequencia`
    ),
    fetchLyceumJson<LyceumTrabalhoItem[]>(
      jar,
      `/apix/matricula/codAluno/${encAluno}/obter-trabalhos`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/trabalhos`
    ),
    fetchLyceumJson<unknown>(
      jar,
      `/apix/api/rest/tarefas/listByTarefasAluno/${encAluno}?page=0&size=1000`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/tarefa-list`
    ),
    fetchLyceumJson<LyceumIndiceRendimentoItem[]>(
      jar,
      `/apix/matricula/codPessoa/${encPessoa}/codAluno/${encAluno}/obter-indice-aluno`,
      lyceumUsuario,
      `${LYCEUM_BASE_URL}/#/home/indice-rendimentos`
    ),
  ]);

  if (
    dadosAcademicosRes.status === "rejected" &&
    historicoRes.status === "rejected"
  ) {
    throw new ApiError(
      "SIGAA_OFFLINE",
      "Lyceum indisponível no momento — tente novamente em alguns minutos.",
      502
    );
  }

  return {
    codPessoa,
    codAluno,
    vinculo,
    dadosAcademicos:
      dadosAcademicosRes.status === "fulfilled"
        ? dadosAcademicosRes.value
        : null,
    cabecalhoHistorico:
      cabecalhoHistoricoRes.status === "fulfilled"
        ? cabecalhoHistoricoRes.value
        : null,
    historico:
      historicoRes.status === "fulfilled" && Array.isArray(historicoRes.value)
        ? historicoRes.value
        : [],
    atividadesComplementares:
      ativCompRes.status === "fulfilled" ? ativCompRes.value : null,
    atividadesExtensao:
      ativExtRes.status === "fulfilled" ? ativExtRes.value : null,
    disciplinasMatriculadas:
      disciplinasMatRes.status === "fulfilled" &&
      Array.isArray(disciplinasMatRes.value)
        ? disciplinasMatRes.value
        : [],
    horarios:
      horariosRes.status === "fulfilled"
        ? unwrapContentArray<LyceumHorarioAulaItem>(horariosRes.value)
        : [],
    boletim:
      boletimRes.status === "fulfilled" && Array.isArray(boletimRes.value)
        ? boletimRes.value
        : [],
    frequencias:
      frequenciasRes.status === "fulfilled"
        ? unwrapContentArray<LyceumFrequenciaSummaryItem>(frequenciasRes.value)
        : [],
    trabalhos:
      trabalhosRes.status === "fulfilled" && Array.isArray(trabalhosRes.value)
        ? trabalhosRes.value
        : [],
    tarefas:
      tarefasRes.status === "fulfilled"
        ? unwrapContentArray<LyceumTarefaItem>(tarefasRes.value)
        : [],
    indicesRendimento:
      indicesRes.status === "fulfilled" && Array.isArray(indicesRes.value)
        ? indicesRes.value
        : [],
  };
}
