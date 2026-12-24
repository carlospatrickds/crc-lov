import type { ExamId, StudySession, StudyTopic } from "@/lib/study-types";

type Area = { label: string; questions: number; groups: RegExp };

const crc: Area[] = [
  { label: "Conhecimentos básicos", questions: 20, groups: /^19\.2\.2 / },
  { label: "Conhecimentos complementares", questions: 10, groups: /^19\.2\.3 / },
  { label: "Conhecimentos específicos", questions: 30, groups: /^19\.2\.[45]\./ },
];
const ufpe: Area[] = [
  { label: "Português", questions: 20, groups: /^Português/ },
  { label: "Raciocínio Lógico", questions: 5, groups: /^Raciocínio/ },
  { label: "Legislação do servidor", questions: 10, groups: /^Legislação/ },
  { label: "Conhecimentos específicos", questions: 45, groups: /^Conhecimentos específicos/ },
];

/** Questões por área: CRC-PE, Edital nº 1/2026, item 10.1; UFPE nível E, Edital nº 12/2026, item 9.2.2. */
const EXAM_AREAS: Partial<Record<ExamId, Area[]>> = { CRC: crc, ASSISTENTE: crc, CONTADOR_C: crc, UFPE: ufpe, CONTADOR_U: ufpe };

/** Quantas questões a área do grupo tem na prova objetiva. O edital do CRC-PE só informa por área, não por disciplina. */
export function questionsLabel(exam: ExamId, group: string): string | null {
  const area = EXAM_AREAS[exam]?.find((item) => item.groups.test(group));
  if (area) return `${area.questions} questões na prova`;
  return EXAM_AREAS[exam] ? "só na prova discursiva" : null;
}

type Estimate = { section: RegExp; questions: number; exams: number; repeats?: string };

/**
 * Estimativa por disciplina no CRC-PE; o edital só fixa o total de cada área.
 * Básicos: proporção mais comum em 18 concursos da Quadrix de 2022 a 2026 (11 deles exatamente 50/25/25), sem atualidades.
 * Analista: 16 provas de administrador e analista administrativo. Só contam as questões que cabem nos seis itens do CRC-PE,
 * levadas à escala de 30, com peso maior para as recentes e para o CRC-SP, e combinadas com o número de subitens do edital.
 * `exams` diz em quantas provas o assunto apareceu. Menos de quatro é base fraca.
 * Assistente (CRMV-TO, CREMAM, CRC-SP) e Contador (CRA-SP, CORE-SE, CRC-AM): três provas de 2025 por cargo, mesmo método.
 */
const BASIC: Estimate[] = [
  { section: /Língua Portuguesa/, questions: 10, exams: 18 },
  { section: /Raciocínio Lógico/, questions: 5, exams: 18 },
  { section: /Informática/, questions: 5, exams: 18 },
];
const ESTIMATES: Partial<Record<ExamId, Estimate[]>> = {
  CRC: [
    ...BASIC,
    { section: /^1 /, questions: 4, exams: 14, repeats: "departamentalização e estrutura (8 provas); missão, visão e análise SWOT (7); balanced scorecard (7)" },
    { section: /^2 /, questions: 7, exams: 12, repeats: "mapeamento e modelagem de processos (11 provas); gestão e ferramentas da qualidade (10), com PDCA em 5" },
    { section: /^3 /, questions: 4, exams: 2 },
    { section: /^4 /, questions: 6, exams: 3 },
    { section: /^5 /, questions: 4, exams: 10, repeats: "modalidades de licitação (8 provas); dispensa e inexigibilidade (7)" },
    { section: /^6 /, questions: 5, exams: 2 },
  ],
  ASSISTENTE: [...BASIC, ...[11, 4, 7, 3, 5].map((questions, index) => ({ section: new RegExp(`^${index + 1} `), questions, exams: 3 }))],
  CONTADOR_C: [...BASIC, ...[7, 4, 5, 7, 7].map((questions, index) => ({ section: new RegExp(`^${index + 1} `), questions, exams: 3 }))],
};

/** Estimativa de questões de uma disciplina, ou null quando não há base para estimar. */
export function estimateFor(exam: ExamId, group: string, section: string) {
  const estimates = ESTIMATES[exam];
  if (!estimates || !/^19\.2\.(2|4\.\d+|5\.\d+) /.test(group)) return null;
  const found = estimates.find((item) => item.section.test(section));
  return found ? { questions: found.questions, repeats: found.repeats ?? null, note: found.exams < 4 ? "estimativa com pouca base" : `estimado com ${found.exams} provas da Quadrix` } : null;
}

/** Tira do nome do grupo a marcação "· 20q", já que a quantidade aparece por extenso. */
export const groupName = (group: string) => group.replace(/ · \d+q$/, "");

/** Compara a parte do tempo líquido dada a cada área com a parte dela na prova objetiva. */
export function compareWithExam(topics: StudyTopic[], sessions: StudySession[], exam: ExamId) {
  const areas = EXAM_AREAS[exam];
  if (!areas) return null;
  const areaOf = new Map<string, number>();
  for (const topic of topics) {
    if (topic.exam !== exam) continue;
    const index = areas.findIndex((area) => area.groups.test(topic.group));
    if (index >= 0) areaOf.set(topic.title, index);
  }
  const minutes = areas.map(() => 0);
  let outside = 0;
  for (const session of sessions) {
    const index = areaOf.get(session.topic);
    if (index === undefined) outside += session.minutes;
    else minutes[index] = (minutes[index] ?? 0) + session.minutes;
  }
  const total = minutes.reduce((sum, value) => sum + value, 0);
  const questions = areas.reduce((sum, area) => sum + area.questions, 0);
  const rows = areas.map((area, index) => ({
    label: area.label,
    questions: area.questions,
    minutes: minutes[index] ?? 0,
    target: Math.round((area.questions / questions) * 100),
    actual: total ? Math.round(((minutes[index] ?? 0) / total) * 100) : 0,
  }));
  // Com menos de uma hora, qualquer proporção é acaso.
  const behind = total >= 60 ? [...rows].sort((a, b) => b.target - b.actual - (a.target - a.actual))[0] : undefined;
  return { rows, total, outside, questions, behind: behind && behind.target - behind.actual >= 10 ? behind : null };
}
