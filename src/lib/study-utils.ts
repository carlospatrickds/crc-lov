import type { ExamId, FocusTimer, StudySession, StudyState, StudyTopic } from "@/lib/study-types";
import { openTopics } from "@/lib/exam-calendar";
import { NOTE_STORAGE_KEYS } from "@/lib/study-types";

export function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function getNextTopic(topics: StudyTopic[], state: StudyState): StudyTopic | undefined {
  const open = openTopics(topics);
  const selected = state.selectedTopicId ? open.find((topic) => topic.id === state.selectedTopicId) : undefined;
  if (selected) return selected;
  const preferred = open.find((topic) => topic.exam === state.preferredExam && !state.done[topic.id]);
  return preferred ?? open.find((topic) => !state.done[topic.id]) ?? open[0];
}

/** O bloco mostrado na tela inicial: o do cronômetro aberto, senão o escolhido ou sugerido. */
export function getCurrentTopic(topics: StudyTopic[], state: StudyState): StudyTopic | undefined {
  const timerTopic = state.timer ? topics.find((topic) => topic.id === state.timer?.topicId) : undefined;
  return timerTopic ?? getNextTopic(topics, state);
}

/** Sessão pronta para registrar a partir do cronômetro, só com o tempo líquido. */
export function sessionFromTimer(timer: FocusTimer, topic: StudyTopic, details: Partial<Pick<StudySession, "questions" | "correct" | "focus">> = {}): Omit<StudySession, "id"> {
  const window = timerWindow(timer);
  return {
    date: window.startedAt?.slice(0, 10) ?? localDateString(),
    exam: topic.examLabel,
    subject: topic.section,
    minutes: Math.max(1, Math.round(elapsedForTimer(timer) / 60)),
    topic: topic.title,
    questions: 0,
    correct: 0,
    focus: "Não informado",
    notes: "Sessão realizada no modo de foco.",
    source: "focus",
    ...details,
    ...window,
  };
}

export function getTopicProgress(topics: StudyTopic[], done: Record<string, boolean>) {
  const completed = topics.filter((topic) => done[topic.id]).length;
  return {
    completed,
    total: topics.length,
    percent: topics.length ? Math.round((completed / topics.length) * 100) : 0,
  };
}

export function elapsedForTimer(timer: FocusTimer, now = Date.now()) {
  const active = timer.running && timer.startedAt ? Math.max(0, (now - timer.startedAt) / 1000) : 0;
  return Math.min(timer.totalSeconds, Math.floor(timer.elapsedSeconds + active));
}

export function remainingForTimer(timer: FocusTimer, now = Date.now()) {
  return Math.max(0, timer.totalSeconds - elapsedForTimer(timer, now));
}

export function formatTimer(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}min` : `${hours}h`;
}

export function daysUntil(date: string, now = new Date()) {
  const target = new Date(`${date}T12:00:00`);
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}

export function backupFromState(state: StudyState) {
  const legacyNotes: Record<string, unknown[]> = {};
  for (const [category, key] of Object.entries(NOTE_STORAGE_KEYS)) {
    legacyNotes[key] = state.notes[category as keyof typeof state.notes];
  }
  return {
    done: state.done,
    links: state.links,
    sessions: state.sessions,
    ...legacyNotes,
    reading: state.reading,
    quizResults: state.quizResults,
    wrongQuestions: state.wrongQuestions,
    distractions: state.distractions,
    preferredExam: state.preferredExam,
    selectedTopicId: state.selectedTopicId,
    preferredDuration: state.preferredDuration,
    profile: state.profile,
    exportedAt: new Date().toISOString(),
    app: "CRC-PE · Painel de estudos",
  };
}

export function sessionsToCsv(state: StudyState) {
  const rows: unknown[][] = [
    ["data", "concurso", "disciplina", "minutos", "topico", "questoes", "acertos", "foco", "observacoes", "inicio", "fim", "minutos_corridos", "pausas"],
    ...state.sessions.map((session) => [
      session.date,
      session.exam,
      session.subject,
      session.minutes,
      session.topic,
      session.questions,
      session.correct,
      session.focus,
      session.notes,
      session.startedAt?.replace("T", " ") ?? "",
      session.endedAt?.replace("T", " ") ?? "",
      sessionSpan(session) ?? "",
      session.pauses ?? "",
    ]),
  ];
  return `\ufeff${rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\n")}`;
}

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

export function isLocalDateTime(value: unknown): value is string {
  return typeof value === "string" && LOCAL_DATE_TIME.test(value) && !Number.isNaN(new Date(value).getTime());
}

/** Data e hora no fuso do aparelho, sem converter para UTC. */
export function localDateTimeString(date = new Date()) {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${localDateString(date)}T${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`;
}

/** Minutos corridos entre início e fim, com as pausas. Null quando o horário não foi registrado. */
export function sessionSpan(session: Pick<StudySession, "startedAt" | "endedAt" | "minutes">): number | null {
  if (!session.startedAt || !session.endedAt) return null;
  const span = Math.round((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 60_000);
  return Number.isFinite(span) && span >= 0 ? Math.max(span, session.minutes) : null;
}

/** Início, fim e pausas de um bloco do cronômetro. A pausa final, depois da qual não houve estudo, fica fora. */
export function timerWindow(timer: FocusTimer, now = Date.now()): Pick<StudySession, "startedAt" | "endedAt" | "pauses"> {
  if (!timer.firstStartedAt) return {};
  let end = timer.lastActiveAt ?? now;
  if (timer.running && timer.startedAt) end = Math.min(now, timer.startedAt + (timer.totalSeconds - timer.elapsedSeconds) * 1000);
  return {
    startedAt: localDateTimeString(new Date(timer.firstStartedAt)),
    endedAt: localDateTimeString(new Date(Math.max(end, timer.firstStartedAt))),
    ...(timer.pauses ? { pauses: timer.pauses } : {}),
  };
}

/** Monta o intervalo de um registro manual. Se o fim vier antes do início, considera que passou da meia-noite. */
export function manualWindow(date: string, start: string, end: string): { startedAt: string; endedAt: string; span: number } | null {
  if (!isLocalDateTime(`${date}T${start}`) || !isLocalDateTime(`${date}T${end}`) || start === end) return null;
  const endDay = new Date(`${date}T12:00:00`);
  if (end < start) endDay.setDate(endDay.getDate() + 1);
  const startedAt = `${date}T${start}:00`;
  const endedAt = `${localDateString(endDay)}T${end}:00`;
  return { startedAt, endedAt, span: Math.round((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60_000) };
}

/** Soma o tempo líquido e compara com o tempo corrido das sessões que têm horário. */
export function summarizeSessions(sessions: StudySession[]) {
  let net = 0;
  let timedNet = 0;
  let timedSpan = 0;
  for (const session of sessions) {
    net += session.minutes;
    const span = sessionSpan(session);
    if (span === null) continue;
    timedNet += session.minutes;
    timedSpan += span;
  }
  return { net, span: timedSpan, away: timedSpan - timedNet, percent: timedSpan ? Math.round((timedNet / timedSpan) * 100) : null };
}

export function normalizeText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

/** Busca por todas as palavras, em qualquer ordem e sem acento. Pendentes e a trilha prioritária vêm primeiro. */
export function searchTopics(topics: StudyTopic[], query: string, exam: ExamId, done: Record<string, boolean>) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (topic: StudyTopic) =>
    (topic.exam === exam ? 0 : 4) + (done[topic.id] ? 2 : 0) + (words.every((word) => normalizeText(topic.title).includes(word)) ? 0 : 1);
  return topics
    .filter((topic) => {
      const text = normalizeText(`${topic.title} ${topic.section} ${topic.group}`);
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => score(a) - score(b));
}
