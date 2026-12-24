import type { StudyTopic, WrongQuestion } from "@/lib/study-types";
import { localDateString, normalizeText } from "@/lib/study-utils";

/** Mesma revisão espaçada da estratégia do Plano: 1, 7 e 30 dias. */
export const REVIEW_DAYS = [1, 7, 30] as const;

export const ERROR_CAUSES = ["Não sabia o conteúdo", "Confundi conceitos", "Errei a interpretação", "Distração ou pressa"] as const;

export type WrongQuestionInput = Pick<WrongQuestion, "exam" | "subject" | "topic" | "question" | "myAnswer" | "rightAnswer" | "explanation" | "questionMarks" | "explanationMarks" | "cause">;

export function addDays(date: string, days: number) {
  const day = new Date(`${date}T12:00:00`);
  day.setDate(day.getDate() + days);
  return localDateString(day);
}

export function newSchedule(today = localDateString()): Pick<WrongQuestion, "createdAt" | "step" | "nextReview" | "misses"> {
  return { createdAt: today, step: 0, nextReview: addDays(today, REVIEW_DAYS[0]), misses: 1 };
}

/** Acertar no dia certo avança a revisão; acertar antes da hora não muda a data. Errar recomeça do primeiro dia. */
export function gradeReview(item: WrongQuestion, correct: boolean, today = localDateString()): WrongQuestion {
  if (!correct) return { ...item, step: 0, nextReview: addDays(today, REVIEW_DAYS[0]), misses: item.misses + 1 };
  if (item.nextReview === null || item.nextReview > today) return item;
  const step = item.step + 1;
  const days = REVIEW_DAYS[step];
  return { ...item, step, nextReview: days === undefined ? null : addDays(today, days) };
}

export const isDue = (item: WrongQuestion, today = localDateString()) => item.nextReview !== null && item.nextReview <= today;

export function reviewLabel(item: WrongQuestion, today = localDateString()) {
  if (item.nextReview === null) return "Aprendida";
  if (item.nextReview <= today) return "Revisar hoje";
  if (item.nextReview === addDays(today, 1)) return "Revisar amanhã";
  return `Revisar em ${new Date(`${item.nextReview}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
}

const withoutNumber = (value: string) => value.replace(/^\d+(\.\d+)*\s+(—\s+)?/, "").replace(/\s+\(aplicável ao cargo\)$/, "");

/** Nome da disciplina. Na UFPE a seção sozinha não diz a matéria, então o grupo vem junto. */
export function subjectOf(topic: Pick<StudyTopic, "group" | "section">) {
  const section = withoutNumber(topic.section);
  if (/^\d|específicos/i.test(topic.group)) return section;
  const group = topic.group.replace(/\s+·.*$/, "");
  return group === section ? section : `${group} · ${section}`;
}

export const topicName = (topic: Pick<StudyTopic, "title">) => withoutNumber(topic.title);

export type WrongFilter = "due" | "all" | "learned";

export function filterWrong(items: WrongQuestion[], filter: WrongFilter, subject: string, query: string, today = localDateString()) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  return items
    .filter((item) => (filter === "due" ? isDue(item, today) : filter === "learned" ? item.nextReview === null : true))
    .filter((item) => !subject || item.subject === subject)
    .filter((item) => {
      const text = normalizeText(`${item.subject} ${item.topic} ${item.question} ${item.explanation}`);
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => (a.nextReview ?? "9999").localeCompare(b.nextReview ?? "9999") || b.createdAt.localeCompare(a.createdAt));
}
