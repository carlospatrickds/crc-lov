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

/**
 * Estimativa por disciplina no CRC-PE; o edital só fixa o total de cada área.
 * Básicos: média das proporções de seis provas da Quadrix de 2025 (CRC-SP, CRC-AM, CRA-SP, CRMV-TO, CREMAM e CORE-SE), sem atualidades.
 * Específicos: questões dessas provas que cabem nos itens do CRC-PE, combinadas com o número de subitens do edital, porque a amostra por cargo é pequena:
 * Analista: CRA-SP e CRO-AC. Assistente: CRMV-TO, CREMAM e CRC-SP. Contador: CRA-SP, CORE-SE e CRC-AM (certo/errado vale meia questão).
 * Licitações (Analista) e Ética (Contador) não eram itens daquelas provas: usam só a proporção de subitens.
 */
const BASIC: [RegExp, number][] = [[/Língua Portuguesa/, 9], [/Raciocínio Lógico/, 6], [/Informática/, 5]];
const ESTIMATES: Partial<Record<ExamId, [RegExp, number][]>> = {
  CRC: [...BASIC, [/^1 /, 6], [/^2 /, 6], [/^3 /, 3], [/^4 /, 6], [/^5 /, 5], [/^6 /, 4]],
  ASSISTENTE: [...BASIC, [/^1 /, 11], [/^2 /, 4], [/^3 /, 7], [/^4 /, 3], [/^5 /, 5]],
  CONTADOR_C: [...BASIC, [/^1 /, 7], [/^2 /, 4], [/^3 /, 5], [/^4 /, 7], [/^5 /, 7]],
};

/** Quantidade estimada de questões de uma disciplina, ou null quando não há base para estimar. */
export function estimatedQuestions(exam: ExamId, group: string, section: string): number | null {
  const estimates = ESTIMATES[exam];
  if (!estimates || !/^19\.2\.(2|4\.\d+|5\.\d+) /.test(group)) return null;
  return estimates.find(([pattern]) => pattern.test(section))?.[1] ?? null;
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
