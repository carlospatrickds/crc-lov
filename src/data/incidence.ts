/**
 * Incidência por assunto em provas da Quadrix de 2022 a 2026, classificadas pelo enunciado de cada questão.
 * average: média de questões por prova, levada ao tamanho da disciplina na prova do CRC-PE e só com o que está no edital.
 * exams (linha): em quantas provas o assunto apareceu. Legislação: média entre as provas cujo edital incluía a norma.
 * topics: final do id do tópico, igual nas três trilhas do CRC-PE; os que começam com 2| são só do Analista.
 */
export type IncidenceRow = { topics: string[]; label: string; average: number; exams: number };
export type IncidenceGroup = { id: string; label: string; exams: number; items: number; rows: IncidenceRow[] };

export const incidence: IncidenceGroup[] = [
  {
    "id": "portugues",
    "label": "Português",
    "exams": 15,
    "items": 247,
    "rows": [
      {
        "topics": [
          "0|0|1"
        ],
        "label": "Interpretação de textos",
        "average": 2.21,
        "exams": 12
      },
      {
        "topics": [
          "0|0|18"
        ],
        "label": "Reescrita de frases",
        "average": 1.42,
        "exams": 12
      },
      {
        "topics": [
          "0|0|11"
        ],
        "label": "Estrutura das orações (funções sintáticas)",
        "average": 0.85,
        "exams": 10
      },
      {
        "topics": [
          "0|0|5"
        ],
        "label": "Significado e troca de palavras",
        "average": 0.84,
        "exams": 12
      },
      {
        "topics": [
          "0|0|12"
        ],
        "label": "Coordenação e subordinação",
        "average": 0.81,
        "exams": 9
      },
      {
        "topics": [
          "0|0|8"
        ],
        "label": "Coesão e conectores",
        "average": 0.8,
        "exams": 11
      },
      {
        "topics": [
          "0|0|16"
        ],
        "label": "Pontuação",
        "average": 0.66,
        "exams": 12
      },
      {
        "topics": [
          "0|0|6"
        ],
        "label": "Classes de palavras e pronomes",
        "average": 0.64,
        "exams": 8
      },
      {
        "topics": [
          "0|0|14"
        ],
        "label": "Regência e crase",
        "average": 0.55,
        "exams": 10
      },
      {
        "topics": [
          "0|0|2"
        ],
        "label": "Tipos de texto e figuras de linguagem",
        "average": 0.38,
        "exams": 8
      },
      {
        "topics": [
          "0|0|4"
        ],
        "label": "Ortografia oficial",
        "average": 0.3,
        "exams": 6
      },
      {
        "topics": [
          "0|0|9"
        ],
        "label": "Tempos e modos verbais",
        "average": 0.28,
        "exams": 5
      },
      {
        "topics": [
          "0|0|13"
        ],
        "label": "Concordância",
        "average": 0.25,
        "exams": 7
      }
    ]
  },
  {
    "id": "logico",
    "label": "Raciocínio Lógico",
    "exams": 14,
    "items": 115,
    "rows": [
      {
        "topics": [
          "0|1|11"
        ],
        "label": "Proposições, conectivos e tabela-verdade",
        "average": 0.99,
        "exams": 10
      },
      {
        "topics": [
          "0|1|6"
        ],
        "label": "Contagem (arranjos, combinações, permutações)",
        "average": 0.97,
        "exams": 11
      },
      {
        "topics": [
          "0|1|7"
        ],
        "label": "Probabilidade",
        "average": 0.67,
        "exams": 9
      },
      {
        "topics": [
          "0|1|1"
        ],
        "label": "Operações com conjuntos numéricos",
        "average": 0.63,
        "exams": 5
      },
      {
        "topics": [
          "0|1|2"
        ],
        "label": "Razão, porcentagem e regra de três",
        "average": 0.54,
        "exams": 5
      },
      {
        "topics": [
          "0|1|13"
        ],
        "label": "Média, moda e mediana",
        "average": 0.39,
        "exams": 5
      },
      {
        "topics": [
          "0|1|4"
        ],
        "label": "Progressões (PA e PG)",
        "average": 0.32,
        "exams": 4
      },
      {
        "topics": [
          "0|1|3"
        ],
        "label": "Funções e equações",
        "average": 0.31,
        "exams": 4
      },
      {
        "topics": [
          "0|1|9"
        ],
        "label": "Argumentação (dedução)",
        "average": 0.17,
        "exams": 2
      },
      {
        "topics": [
          "0|1|10"
        ],
        "label": "Diagramas lógicos",
        "average": 0,
        "exams": 0
      },
      {
        "topics": [
          "0|1|14"
        ],
        "label": "Interpretação de gráficos e tabelas",
        "average": 0,
        "exams": 0
      },
      {
        "topics": [
          "0|1|16"
        ],
        "label": "Juros simples e compostos",
        "average": 0,
        "exams": 0
      },
      {
        "topics": [
          "0|1|17"
        ],
        "label": "Descontos e taxas",
        "average": 0,
        "exams": 0
      }
    ]
  },
  {
    "id": "informatica",
    "label": "Informática",
    "exams": 15,
    "items": 126,
    "rows": [
      {
        "topics": [
          "0|2|3"
        ],
        "label": "Word, Excel, PowerPoint, Teams e Meet",
        "average": 1.11,
        "exams": 13
      },
      {
        "topics": [
          "0|2|1"
        ],
        "label": "Hardware, software e periféricos",
        "average": 0.87,
        "exams": 13
      },
      {
        "topics": [
          "0|2|13"
        ],
        "label": "Vírus, golpes, antivírus e firewall",
        "average": 0.76,
        "exams": 11
      },
      {
        "topics": [
          "0|2|8"
        ],
        "label": "Navegadores",
        "average": 0.47,
        "exams": 9
      },
      {
        "topics": [
          "0|2|9"
        ],
        "label": "E-mail e busca",
        "average": 0.4,
        "exams": 7
      },
      {
        "topics": [
          "0|2|5"
        ],
        "label": "Windows",
        "average": 0.36,
        "exams": 8
      },
      {
        "topics": [
          "0|2|7"
        ],
        "label": "Redes, internet e intranet",
        "average": 0.31,
        "exams": 6
      },
      {
        "topics": [
          "0|2|11"
        ],
        "label": "Arquivos e pastas",
        "average": 0.31,
        "exams": 5
      },
      {
        "topics": [
          "0|2|12"
        ],
        "label": "Armazenamento em nuvem",
        "average": 0.17,
        "exams": 2
      },
      {
        "topics": [
          "0|2|17"
        ],
        "label": "Inteligência artificial",
        "average": 0.11,
        "exams": 2
      },
      {
        "topics": [
          "0|2|18"
        ],
        "label": "Uso responsável e proteção de dados",
        "average": 0.07,
        "exams": 1
      },
      {
        "topics": [
          "0|2|14"
        ],
        "label": "Senhas seguras e autenticação em dois fatores",
        "average": 0.03,
        "exams": 1
      },
      {
        "topics": [
          "0|2|15"
        ],
        "label": "Backup",
        "average": 0.03,
        "exams": 1
      }
    ]
  },
  {
    "id": "legislacao",
    "label": "Legislação",
    "exams": 14,
    "items": 218,
    "rows": [
      {
        "topics": [
          "1|0|11",
          "1|0|12"
        ],
        "label": "Lei e regimento do conselho (aqui, Decreto-Lei nº 9.295/1946 e Regimento do CRC-PE)",
        "average": 2.5,
        "exams": 5
      },
      {
        "topics": [
          "1|0|4"
        ],
        "label": "Improbidade (Lei nº 8.429/1992)",
        "average": 1.72,
        "exams": 14
      },
      {
        "topics": [
          "1|0|1",
          "1|0|2"
        ],
        "label": "Ética e princípios da Administração",
        "average": 1.53,
        "exams": 8
      },
      {
        "topics": [
          "1|0|6"
        ],
        "label": "Processo administrativo (Lei nº 9.784/1999)",
        "average": 1.47,
        "exams": 12
      },
      {
        "topics": [
          "1|0|8"
        ],
        "label": "Acesso à Informação (Lei nº 12.527/2011)",
        "average": 1.43,
        "exams": 9
      },
      {
        "topics": [
          "1|0|10"
        ],
        "label": "LGPD (Lei nº 13.709/2018)",
        "average": 1.36,
        "exams": 8
      }
    ]
  },
  {
    "id": "especificos",
    "label": "Específicos (Analista)",
    "exams": 16,
    "items": 251,
    "rows": [
      {
        "topics": [
          "2|1|0"
        ],
        "label": "Mapeamento, modelagem e melhoria de processos",
        "average": 4.23,
        "exams": 11
      },
      {
        "topics": [
          "2|4|0"
        ],
        "label": "Fases, modalidades e contratação direta",
        "average": 3.05,
        "exams": 9
      },
      {
        "topics": [
          "2|0|2"
        ],
        "label": "Planejamento estratégico, SWOT, BSC e indicadores",
        "average": 2.61,
        "exams": 12
      },
      {
        "topics": [
          "2|1|2"
        ],
        "label": "Gestão da qualidade e ISO",
        "average": 1.51,
        "exams": 5
      },
      {
        "topics": [
          "2|1|1"
        ],
        "label": "PDCA, 5S, Pareto e Ishikawa",
        "average": 1.26,
        "exams": 7
      },
      {
        "topics": [
          "2|0|1"
        ],
        "label": "Estrutura, departamentalização e delegação",
        "average": 0.81,
        "exams": 9
      },
      {
        "topics": [
          "2|4|1"
        ],
        "label": "Contratos administrativos",
        "average": 0.81,
        "exams": 5
      },
      {
        "topics": [
          "2|0|0"
        ],
        "label": "Funções administrativas, eficiência e eficácia",
        "average": 0.58,
        "exams": 5
      },
      {
        "topics": [
          "2|4|2"
        ],
        "label": "Fiscalização de contratos",
        "average": 0.13,
        "exams": 1
      }
    ]
  }
];
