/** Ordem de estudo para o CRC-PE Analista, pensada para quem começa sem base em Português e Matemática. */
export type PriorityStep = { title: string; why: string; topics: string[]; query: string; core?: boolean };
export type PriorityTrack = { id: string; title: string; intro: string; steps: PriorityStep[]; later?: string };

export const priorities: PriorityTrack[] = [
  {
    id: "sem-base",
    title: "Comece por aqui",
    intro: "Rende mais questões e não exige base anterior.",
    steps: [
      { title: "Mapeamento e melhoria de processos", why: "É o assunto com a maior média dos específicos.", topics: ["2|1|0"], query: "mapeamento", core: true },
      { title: "Licitações: fases, modalidades, dispensa e inexigibilidade", why: "Texto de lei: Lei nº 14.133/2021.", topics: ["2|4|0"], query: "14.133", core: true },
      { title: "Planejamento estratégico, SWOT, BSC e indicadores", why: "Poucos conceitos, que se repetem de prova em prova.", topics: ["2|0|2"], query: "estratégico", core: true },
      { title: "Legislação: improbidade primeiro, depois as outras normas", why: "São 10 questões garantidas pelo edital. Improbidade caiu em todas as provas analisadas.", topics: ["1|0|1", "1|0|4", "1|0|6", "1|0|8", "1|0|10", "1|0|11"], query: "legislação e ética", core: true },
    ],
  },
  {
    id: "logico",
    title: "Raciocínio Lógico, do zero",
    intro: "Três destes assuntos somam cerca de metade da disciplina.",
    steps: [
      { title: "Proposições, negação, equivalência e tabela-verdade", why: "Comece aqui: quase não usa conta.", topics: ["0|1|11"], query: "proposições", core: true },
      { title: "Frações, porcentagem e regra de três", why: "Caem menos, mas são a base dos próximos.", topics: ["0|1|2"], query: "porcentagem" },
      { title: "Contagem: arranjos, combinações e permutações", why: "É o assunto que apareceu em mais provas.", topics: ["0|1|6"], query: "contagem", core: true },
      { title: "Probabilidade", why: "Só depois de contagem.", topics: ["0|1|7"], query: "probabilidade", core: true },
    ],
    later: "Juros, descontos, diagramas lógicos e gráficos: não caíram nas provas analisadas.",
  },
  {
    id: "portugues",
    title: "Português, do zero",
    intro: "A ordem importa: cada passo prepara o seguinte.",
    steps: [
      { title: "Interpretação e significado das palavras", why: "Um pouco todo dia.", topics: ["0|0|1", "0|0|5"], query: "significado", core: true },
      { title: "Classes de palavras, sujeito, verbo e complementos", why: "É a base que falta para os próximos.", topics: ["0|0|6", "0|0|11"], query: "classes de palavras" },
      { title: "Conectivos e tipos de oração", why: "Ajuda também na interpretação.", topics: ["0|0|8", "0|0|12"], query: "conectores" },
      { title: "Pontuação e crase", why: "Regras curtas, depois de entender a oração.", topics: ["0|0|14", "0|0|16"], query: "pontuação" },
      { title: "Reescrita de frases", why: "Cai muito, mas junta tudo acima. Por isso fica por último.", topics: ["0|0|18"], query: "reescrita", core: true },
    ],
  },
  {
    id: "informatica",
    title: "Informática, o básico",
    intro: "Encaixe nos dias de menos energia.",
    steps: [
      { title: "Word, Excel, PowerPoint e Teams", why: "Apareceu em quase todas as provas.", topics: ["0|2|3"], query: "planilhas", core: true },
      { title: "Hardware, software e periféricos", why: "Conceitos curtos e repetidos.", topics: ["0|2|1"], query: "hardware", core: true },
      { title: "Vírus, golpes, antivírus e firewall", why: "Vale decorar a diferença entre as pragas virtuais.", topics: ["0|2|13"], query: "firewall", core: true },
    ],
  },
];
