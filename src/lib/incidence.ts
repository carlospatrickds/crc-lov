import { incidence } from "@/data/incidence";
import type { StudyTopic } from "@/lib/study-types";

/** Média em linguagem comum: "≈ 2 questões por prova" ou "≈ 1 questão a cada 3 provas". */
export function frequencyText(average: number) {
  if (average >= 0.85) {
    const count = Math.round(average);
    return `≈ ${count} ${count === 1 ? "questão" : "questões"} por prova`;
  }
  return `≈ 1 questão a cada ${Math.max(2, Math.round(1 / average))} provas`;
}

/** Texto de incidência de um tópico do CRC-PE, ou null quando ele não foi medido. */
export function topicIncidence(topic: StudyTopic): { main: string; detail: string } | null {
  if (!["CRC", "ASSISTENTE", "CONTADOR_C"].includes(topic.exam)) return null;
  const key = `${topic.groupIndex}|${topic.sectionIndex}|${topic.itemIndex}`;
  if (topic.groupIndex > 1 && topic.exam !== "CRC") return null;
  for (const group of incidence) {
    const row = group.rows.find((item) => item.topics.includes(key));
    if (!row) continue;
    const detail = `caiu em ${row.exams} de ${group.exams} provas${row.topics.length > 1 ? ", somado ao tópico vizinho" : ""}`;
    return row.exams ? { main: frequencyText(row.average), detail } : { main: "Não caiu", detail: `em nenhuma das ${group.exams} provas analisadas` };
  }
  return null;
}
