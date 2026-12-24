import type { ExamId, StudyTopic } from "@/lib/study-types";
import { EXAM_LABELS } from "@/lib/study-types";
import { localDateString } from "@/lib/study-utils";

/** A trilha some do site a partir do dia da prova. UFPE, nível E: Edital nº 12/2026, Anexo V. */
const EXAM_DAY: Partial<Record<ExamId, string>> = { UFPE: "2027-01-24", CONTADOR_U: "2027-01-24" };

/** Para onde vai quem ainda estava em uma trilha encerrada. */
export const EXAM_SUCCESSOR: Partial<Record<ExamId, ExamId>> = { UFPE: "CRC", CONTADOR_U: "CONTADOR_C" };

export function isExamOpen(exam: ExamId, today = localDateString()) {
  const day = EXAM_DAY[exam];
  return !day || today < day;
}

export function openTopics(topics: StudyTopic[], today = localDateString()) {
  return topics.filter((topic) => isExamOpen(topic.exam, today));
}

export function openExams(today = localDateString()) {
  return (Object.entries(EXAM_LABELS) as [ExamId, string][]).filter(([id]) => isExamOpen(id, today));
}
