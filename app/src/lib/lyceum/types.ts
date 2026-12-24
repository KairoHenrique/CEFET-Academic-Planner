export interface LyceumAlunoVinculo {
  codAluno: string;
  matricula?: string | null;
  situacaoAluno?: string | null;
  nomeAluno?: string | null;
  codCurso?: string | null;
  nomeCurso?: string | null;
  serie?: string | number | null;
}

export interface LyceumDadosAcademicos {
  codAluno?: string | null;
  codPessoa?: number | string | null;
  nomeCompleto?: string | null;
  unidadeFisica?: string | null;
  unidadeEns?: string | null;
  curso?: string | null;
  codCurso?: string | null;
  codTurno?: string | null;
  descrTurno?: string | null;
  curriculo?: string | null;
  codSerie?: number | null;
  descrSerie?: string | null;
  situacaoAluno?: string | null;
  situacaoDetalhe?: string | null;
  numDiscMatr?: number | null;
  totCredCumpr?: number | null;
  anoIngresso?: number | null;
  semestreIngresso?: number | null;
}

export interface LyceumCabecalhoHistorico {
  nomeAluno?: string | null;
  ALUNO?: string | null;
  CURSO?: string | null;
  nomeCurso?: string | null;
  CURRICULO?: string | null;
  CARGA_HORARIA?: number | null;
  CREDITOS?: number | null;
  totalCreditosCursado?: number | null;
  totalCargaHorariaCursada?: number | null;
  IND_REND_ALUNO?: number | string | null;
}

export interface LyceumHistoricoItem {
  aluno?: string | null;
  ano?: number | null;
  semestre?: number | null;
  disciplina: string;
  nomeDisciplina: string;
  orderSerie?: number | null;
  serie?: number | null;
  situacao: string;
  notaFinal?: string | number | null;
  cargaHoraria?: number | string | null;
  creditos?: number | string | null;
  percentualPresenca?: number | string | null;
}

export interface LyceumAtividadesComplementaresResponse {
  listaAtividadesComplementares?: unknown[];
  acumprir?: string | number | null;
  cumprida?: string | number | null;
  cumprida_max_aluno?: string | number | null;
}

export interface LyceumAtividadesExtensaoResponse {
  listaAtividadesExtensao?: unknown[];
  acumprir?: string | number | null;
  cumprida?: string | number | null;
}

export interface LyceumHorarioAulaItem {
  codDisciplina?: string | null;
  nomeDisciplina?: string | null;
  turma?: string | null;
  dependencia?: string | null;
  nomeDocente?: string | null;
  horaIni?: string | null;
  horaFim?: string | null;
  diaSemana?: number | string | null;
  ano?: number | null;
  semestre?: number | null;
}

export interface LyceumBoletimProva {
  codigoProva?: string | null;
  nomeProva?: string | null;
  dataProva?: string | number | null;
  nota?: number | string | null;
  notaMaxProva?: number | string | null;
}

export interface LyceumBoletimFaltaDiaria {
  dataAula?: string | null;
  qtd?: number | string | null;
}

export interface LyceumBoletimDisciplina {
  codDisciplina?: string | null;
  nomeDisciplina?: string | null;
  turma?: string | null;
  situacaoDetalhe?: string | null;
  situacaoMatricula?: string | null;
  media?: number | string | null;
  temNota?: "S" | "N" | null;
  temFreq?: "S" | "N" | null;
  aulasPrevistas?: number | null;
  aulasMinistradas?: number | null;
  faltas?: Array<{
    faltasAcumuladas?: number | null;
    percentualPresenca?: number | null;
  }> | null;
  provas?: LyceumBoletimProva[] | null;
  frequencia?: {
    faltasDiarias?: LyceumBoletimFaltaDiaria[] | null;
  } | null;
}

export interface LyceumFrequenciaSummaryItem {
  componenteCurricular?: string | null;
  codDisciplina?: string | null;
  codigoTurma?: string | null;
  ano?: number | null;
  semestre?: number | null;
  numeroFaltas?: number | null;
  percentualFrequencia?: number | null;
}

export interface LyceumDisciplinaMatriculada {
  codDisciplina?: string | null;
  nomeDisciplina?: string | null;
  situacaoMatricula?: string | null;
  anoSemestre?: string | null;
  turma?: string | null;
  nomeDocente?: string | null;
  dataInicio?: string | number | null;
}

export interface LyceumTrabalhoItem {
  nome_prova?: string | null;
  NomeDisciplina?: string | null;
  codDisciplina?: string | null;
  turma?: string | null;
  prova?: string | null;
  descricao_periodo_letivo?: string | null;
  dt_limite?: string | number | null;
}

export interface LyceumTarefaItem {
  id?: string | number | null;
  titulo?: string | null;
  nome?: string | null;
  descricao?: string | null;
  codDisciplina?: string | null;
  nomeDisciplina?: string | null;
  dataFim?: string | number | null;
  dtEntrega?: string | number | null;
}

export interface LyceumIndiceRendimentoItem {
  indiceRendimento?: string | null;
  descricao?: string | null;
  valor?: number | string | null;
  classificacao?: string | null;
}

export interface LyceumFullPayload {
  codPessoa: string;
  codAluno: string;
  vinculo: LyceumAlunoVinculo;
  dadosAcademicos: LyceumDadosAcademicos | null;
  cabecalhoHistorico: LyceumCabecalhoHistorico | null;
  historico: LyceumHistoricoItem[];
  atividadesComplementares: LyceumAtividadesComplementaresResponse | null;
  atividadesExtensao: LyceumAtividadesExtensaoResponse | null;
  disciplinasMatriculadas: LyceumDisciplinaMatriculada[];
  horarios: LyceumHorarioAulaItem[];
  boletim: LyceumBoletimDisciplina[];
  frequencias: LyceumFrequenciaSummaryItem[];
  trabalhos: LyceumTrabalhoItem[];
  tarefas: LyceumTarefaItem[];
  indicesRendimento: LyceumIndiceRendimentoItem[];
}
