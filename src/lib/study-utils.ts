import type { FocusTimer, StudyState, StudyTopic } from "@/lib/study-types";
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
  const preferred = topics.find((topic) => topic.exam === state.preferredExam && !state.done[topic.id]);
  return preferred ?? topics.find((topic) => !state.done[topic.id]) ?? topics[0];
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
    distractions: state.distractions,
    preferredExam: state.preferredExam,
    preferredDuration: state.preferredDuration,
    profile: state.profile,
    exportedAt: new Date().toISOString(),
    app: "Clara · UFPE + CRC-PE",
  };
}

export function sessionsToCsv(state: StudyState) {
  const rows: unknown[][] = [
    ["data", "concurso", "disciplina", "minutos", "topico", "questoes", "acertos", "foco", "observacoes"],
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
