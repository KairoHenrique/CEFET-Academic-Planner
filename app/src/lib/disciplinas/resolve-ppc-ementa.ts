import { getInstituicaoForCurso } from "@/lib/auth/account/institution-catalog";

/**
 * Ementas das disciplinas obrigatórias do PPC Eng. Computação (UFCIMG Divinópolis).
 * Fonte: PPC v3 (2026) — `docs/referencias/PPC_EngComp-Div-v3.pdf`.
 */

export const EMENTAS_BY_CODIGO: Record<string, string> = {
  "01/1":
    "Limites, continuidade, derivadas e integrais de funções reais de uma variável. Regras de derivação, teoremas fundamentais do cálculo e aplicações em problemas de taxas de variação e áreas.",
  "02/1":
    "Vetores no plano e no espaço, retas e planos, matrizes, determinantes, sistemas lineares e transformações lineares. Espaços vetoriais, autovalores e autovetores com aplicações em computação.",
  "14/3":
    "Lógica proposicional e de predicados, teoria dos conjuntos, relações, funções, indução, combinatória, grafos e árvores. Fundamentos matemáticos para ciência da computação.",
  "08/3":
    "Conceitos de algoritmos, tipos de dados, variáveis, operadores, estruturas de controle, funções, arrays e introdução à modularização. Resolução de problemas com linguagem de programação.",
  "10/3":
    "Práticas de laboratório complementares à Introdução à Programação: implementação de algoritmos, depuração, entrada/saída, estruturas de controle e funções em ambiente de desenvolvimento integrado.",
  "03/8":
    "Contexto histórico, social e ético da engenharia de computação. Impactos da tecnologia na sociedade, propriedade intelectual, legislação profissional e responsabilidade do engenheiro.",
  "01/7":
    "Relação entre filosofia, tecnologia e sociedade. Ética, epistemologia aplicada e reflexão crítica sobre o papel da tecnologia na contemporaneidade.",
  "04/1":
    "Sucessões e séries numéricas, séries de potências, convergência e aplicações. Complemento ao cálculo integral para modelagem e análise numérica.",
  "03/1":
    "Funções de várias variáveis, limites, continuidade, derivadas parciais, gradiente, regra da cadeia e otimização. Aplicações em superfícies e campos escalares.",
  "04/2":
    "Cinemática, dinâmica da partícula, trabalho e energia, momentum, rotação e equilíbrio. Base mecânica para disciplinas de física aplicada e engenharia.",
  "15/3":
    "Paradigmas de programação orientada a objetos: classes, objetos, encapsulamento, herança, polimorfismo e interfaces. Projeto e implementação de sistemas modulares.",
  "11/3":
    "Laboratório de POO: implementação de classes, herança, coleções, tratamento de exceções e pequenos projetos orientados a objetos.",
  "01/5":
    "Sistemas de numeração, álgebra booleana, circuitos combinacionais e sequenciais, flip-flops, registradores e introdução à arquitetura digital.",
  "02/5":
    "Laboratório de sistemas digitais: montagem e simulação de circuitos lógicos, ULA, contadores e projetos em FPGA ou ferramentas equivalentes.",
  "01/8":
    "Método científico, elaboração de trabalhos acadêmicos, normas ABNT, pesquisa bibliográfica e comunicação científica na área de computação.",
  "05/1":
    "Equações diferenciais ordinárias de 1ª e 2ª ordem, sistemas lineares, transformada de Laplace e aplicações em modelagem de sistemas dinâmicos.",
  "06/1":
    "Integrais múltiplas, campos vetoriais, teoremas de Green, Stokes e Gauss. Aplicações em fluxo, trabalho e volume.",
  "05/2":
    "Oscilações, ondas, fluidos, termodinâmica e transferência de calor. Fundamentos para sistemas físicos e eletromecânicos.",
  "02/2":
    "Experimentos de laboratório em mecânica, oscilações, fluidos e termodinâmica com tratamento de dados, incertezas e relatórios técnicos.",
  "01/3":
    "Complexidade de algoritmos, listas, pilhas, filas, árvores binárias, tabelas hash, heaps e grafos. Análise assintótica e estruturas fundamentais.",
  "09/3":
    "Laboratório de AED I: implementação de listas, pilhas, filas, árvores e algoritmos de busca e ordenação estudados na disciplina teórica.",
  "01/4":
    "Organização de computadores, conjunto de instruções, pipeline, memória cache, hierarquia de memória e barramentos.",
  "02/4":
    "Laboratório de AOC I: programação em linguagem de montagem, simulação de ULA, sub-rotinas e interface com hardware.",
  "07/1":
    "Erros numéricos, zeros de funções, integração e derivação numérica, sistemas lineares e interpolação. Implementação computacional de métodos numéricos.",
  "01/2":
    "Eletrostática, magnetostática, indução eletromagnética, equações de Maxwell e ondas eletromagnéticas. Base para eletrônica e telecomunicações.",
  "03/2":
    "Laboratório de eletromagnetismo: experimentos de campos elétricos e magnéticos, indução e circuitos RLC.",
  "02/3":
    "Algoritmos em grafos, programação dinâmica, algoritmos gulosos, backtracking e estruturas avançadas. Análise de complexidade.",
  "13/3":
    "Paradigmas de linguagens, sintaxe e semântica, tipos, escopo, recursão, programação funcional e lógica. Comparativo entre linguagens.",
  "03/5":
    "Análise de circuitos elétricos CC e CA, leis de Kirchhoff, Thevenin/Norton, transientes e resposta em frequência.",
  "04/4":
    "Pipeline avançado, paralelismo, memória virtual, multiprocessadores e arquiteturas RISC/CISC. Desempenho de sistemas computacionais.",
  "05/4":
    "Laboratório de AOC II: cache, pipeline, paralelismo em nível de instrução e métricas de desempenho.",
  "08/1":
    "Estatística descritiva, probabilidade, variáveis aleatórias, distribuições, estimação, testes de hipóteses e regressão linear.",
  "03/3":
    "Modelo relacional, álgebra e cálculo relacional, SQL, normalização, integridade referencial, transações e projeto de banco de dados.",
  "06/3":
    "Processos de software, engenharia de requisitos, UML, arquitetura, testes, integração contínua e gestão de projetos. Desenvolvimento em equipe.",
  "04/5":
    "Sinais contínuos e discretos, convolução, transformada de Fourier, amostragem e sistemas lineares invariantes no tempo.",
  "05/5":
    "Dispositivos semicondutores, diodos, transistores, amplificadores operacionais e circuitos analógicos fundamentais.",
  "06/5":
    "Laboratório de eletrônica: montagem e análise de circuitos com diodos, transistores e op-amps.",
  "12/3":
    "Autômatos finitos, expressões regulares, gramáticas, linguagens livres de contexto, máquinas de Turing e decidibilidade.",
  "07/5":
    "Modelagem de sistemas dinâmicos, função de transferência, estabilidade, resposta temporal e frequencial, controle PID.",
  "08/5":
    "Laboratório de teoria de controle: identificação de sistemas, simulação e implementação de controladores.",
  "08/4":
    "Processos, threads, escalonamento, deadlocks, gerenciamento de memória, sistemas de arquivos e virtualização.",
  "07/4":
    "Modelo OSI/TCP-IP, protocolos de enlace e rede, roteamento, transporte confiável e aplicações de rede.",
  "11/4":
    "Laboratório de redes I: configuração de redes locais, sockets, protocolos e ferramentas de diagnóstico.",
  "01/6":
    "Busca heurística, representação de conhecimento, lógica, aprendizado de máquina introdutório, redes neurais e agentes inteligentes.",
  "04/3":
    "Análise léxica, sintática e semântica, geração de código, otimização e construção de compiladores.",
  "09/5":
    "Arquitetura de microprocessadores e microcontroladores, conjunto de instruções, interrupções, temporizadores e periféricos.",
  "10/5":
    "Laboratório de microprocessadores: programação em baixo nível, GPIO, timers e interfaces seriais.",
  "02/6":
    "Redes neurais, algoritmos evolutivos, sistemas fuzzy e técnicas bio-inspiradas para problemas de otimização e classificação.",
  "03/6":
    "Programação linear, transporte, estoques, filas, simulação e modelos de decisão para problemas de engenharia.",
  "05/3":
    "Pipeline gráfico, transformações 2D/3D, iluminação, texturização, curvas e superfícies. APIs gráficas.",
  "07/3":
    "Usabilidade, design de interfaces, ergonomia cognitiva, acessibilidade, prototipação e avaliação de sistemas interativos.",
  "09/4":
    "Comunicação entre processos, RPC, objetos distribuídos, consistência, replicação, tolerância a falhas e sistemas peer-to-peer.",
  "02/7":
    "Fundamentos de administração, estruturas organizacionais, gestão de pessoas e processos em contexto tecnológico.",
  "04/6":
    "Coleta, limpeza e visualização de dados, estatística aplicada, aprendizado supervisionado e pipelines de dados.",
  "05/7":
    "Empreendedorismo, inovação, modelagem de negócios, canvas, pitch e elaboração de plano de negócios.",
  "02/8":
    "Projeto de pesquisa, revisão bibliográfica, metodologia quali-quantitativa e elaboração de proposta para TCC/PFC.",
  "03/7":
    "Comportamento organizacional, motivação, liderança e dinâmica de grupos no ambiente de trabalho.",
  "04/7":
    "Conceitos sociológicos, trabalho, tecnologia, desigualdade e transformações sociais contemporâneas.",
  "04/8":
    "Primeira etapa do Projeto Final de Curso: definição do problema, revisão bibliográfica, cronograma e entrega parcial sob orientação.",
  PFC1:
    "Primeira etapa do Projeto Final de Curso: definição do problema, revisão bibliográfica, cronograma e entrega parcial sob orientação.",
  PFC2:
    "Segunda etapa do PFC: desenvolvimento, implementação, validação, documentação final e apresentação do trabalho de conclusão de curso.",
  ESTAGIO:
    "Estágio supervisionado obrigatório: vivência profissional em empresa ou laboratório, relatório de atividades e avaliação do supervisor.",
};

export function resolvePpcEmenta(
  codigo: string,
  nome: string,
  cargaHoraria: number,
  cursoId = "eng-computacao",
  storedEmenta?: string | null
): string {
  const chLabel = cargaHoraria > 0 ? `${cargaHoraria}h` : "conforme PPC";
  const instituicao = getInstituicaoForCurso(cursoId);

  const trimmedStored = storedEmenta?.trim() ?? "";
  if (trimmedStored && trimmedStored.toLowerCase() !== "a definir") {
    if (trimmedStored.includes("Carga horária:")) {
      return trimmedStored;
    }
    return `${trimmedStored}\n\n(Carga horária: ${chLabel} · ${instituicao.campusLabel})`;
  }

  if (cursoId !== "eng-computacao") {
    return `A definir\n\n(Carga horária: ${chLabel} · PPC ${cursoId} · ${instituicao.campusLabel})`;
  }

  const direct = EMENTAS_BY_CODIGO[codigo];
  if (direct) {
    return `${direct}\n\n(Carga horária: ${chLabel} · PPC Eng. Computação ${instituicao.shortLabel})`;
  }

  return (
    `${nome}. Componente curricular do PPC de Engenharia da Computação (${instituicao.campusLabel}). ` +
    `Conteúdo programático conforme ementário oficial da instituição.\n\n` +
    `(Carga horária: ${chLabel})`
  );
}
