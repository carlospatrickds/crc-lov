import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type {
  DistractionNote,
  ExamId,
  FocusTimer,
  NoteCategory,
  NoteItem,
  QuizResult,
  StudyProfile,
  StudySession,
  StudyState,
  StudyTopic,
  TopicLink,
} from "@/lib/study-types";
import { EXAM_PROFILE, NOTE_STORAGE_KEYS } from "@/lib/study-types";
import { isLocalDateTime } from "@/lib/study-utils";

const STORAGE_KEY = "edital_estudos_ufpe_crcpe_v2";
const READING_KEY = "cfc_estudos_legislacao_v1";

function emptyNotes(): StudyState["notes"] {
  return { quadrix: [], portuguese: [], administration: [], accounting: [], crcAnalyst: [], logic: [], informatics: [] };
}

export function createDefaultState(): StudyState {
  return {
    done: {},
    links: {},
    sessions: [],
    notes: emptyNotes(),
    reading: {},
    quizResults: {},
    timer: null,
    distractions: [],
    preferredExam: "CRC",
    selectedTopicId: null,
    preferredDuration: 25,
    profile: "adm",
  };
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function normalizeState(value: unknown): StudyState {
  const base = createDefaultState();
  if (!value || typeof value !== "object") return base;
  const raw = value as Record<string, unknown>;
  const notes = emptyNotes();
  for (const [category, key] of Object.entries(NOTE_STORAGE_KEYS)) {
    const source = Array.isArray(raw[key]) ? raw[key] : [];
    notes[category as NoteCategory] = source.filter((item): item is Record<string, unknown> => !!item && typeof item === "object").map((item) => ({
      id: typeof item["id"] === "string" ? item["id"] : makeId(),
      topic: String(item["topic"] ?? ""),
      kind: String(item["kind"] ?? ""),
      text: String(item["text"] ?? ""),
      source: String(item["source"] ?? ""),
      date: String(item["date"] ?? ""),
      ...(typeof item["role"] === "string" ? { role: item["role"] } : {}),
    }));
  }
  const sessions = Array.isArray(raw["sessions"]) ? raw["sessions"] : [];
  const preferredExam = raw["preferredExam"];
  const profile = raw["profile"];
  const duration = Number(raw["preferredDuration"]);
  return {
    ...base,
    done: raw["done"] && typeof raw["done"] === "object" ? raw["done"] as Record<string, boolean> : {},
    links: raw["links"] && typeof raw["links"] === "object" ? raw["links"] as Record<string, TopicLink> : {},
    sessions: sessions.filter((item): item is Record<string, unknown> => !!item && typeof item === "object").map((item) => ({
      id: typeof item["id"] === "string" ? item["id"] : makeId(),
      date: String(item["date"] ?? ""),
      exam: String(item["exam"] ?? ""),
      subject: String(item["subject"] ?? ""),
      minutes: Math.max(0, Number(item["minutes"]) || 0),
      topic: String(item["topic"] ?? ""),
      questions: Math.max(0, Number(item["questions"]) || 0),
      correct: Math.max(0, Number(item["correct"]) || 0),
      focus: String(item["focus"] ?? ""),
      notes: String(item["notes"] ?? ""),
      ...(item["source"] === "focus" ? { source: "focus" as const } : {}),
      ...(isLocalDateTime(item["startedAt"]) && isLocalDateTime(item["endedAt"]) ? { startedAt: item["startedAt"], endedAt: item["endedAt"] } : {}),
      ...(Number(item["pauses"]) > 0 ? { pauses: Math.floor(Number(item["pauses"])) } : {}),
    })),
    notes,
    reading: raw["reading"] && typeof raw["reading"] === "object" ? raw["reading"] as Record<string, boolean> : {},
    quizResults: raw["quizResults"] && typeof raw["quizResults"] === "object" ? raw["quizResults"] as Record<string, QuizResult> : {},
    timer: raw["timer"] && typeof raw["timer"] === "object" ? raw["timer"] as FocusTimer : null,
    distractions: Array.isArray(raw["distractions"]) ? raw["distractions"] as DistractionNote[] : [],
    preferredExam: ["UFPE", "CRC", "ASSISTENTE", "CONTADOR_U", "CONTADOR_C", "COMUM"].includes(String(preferredExam)) ? preferredExam as ExamId : "CRC",
    selectedTopicId: typeof raw["selectedTopicId"] === "string" ? raw["selectedTopicId"] : null,
    preferredDuration: [10, 15, 25, 45].includes(duration) ? duration : 25,
    profile: ["adm", "ass", "con"].includes(String(profile)) ? profile as StudyProfile : "adm",
  };
}

function readStoredState(): StudyState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const state = normalizeState(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"));
    const legacyReading = JSON.parse(window.localStorage.getItem(READING_KEY) ?? "{}") as Record<string, boolean>;
    const readingMap: Record<string, string> = { regimento: "regimentoLido", etica: "codigoEticaLido", "decreto-lei": "dl9295Lido", lgpd: "lgpdLido", improbidade: "improbidadeLida" };
    for (const [slug, key] of Object.entries(readingMap)) state.reading[slug] = state.reading[slug] ?? Boolean(legacyReading[key]);
    return state;
  } catch {
    return createDefaultState();
  }
}

type StudyContextValue = {
  state: StudyState;
  hydrated: boolean;
  setDone: (ids: string[], done: boolean) => void;
  setLink: (id: string, kind: keyof TopicLink, value: string) => void;
  addSession: (session: Omit<StudySession, "id">) => void;
  removeSession: (id: string) => void;
  addNote: (category: NoteCategory, note: Omit<NoteItem, "id" | "date">) => void;
  removeNote: (category: NoteCategory, id: string) => void;
  toggleReading: (slug: string) => void;
  saveQuizResult: (slug: string, result: QuizResult) => void;
  setTimer: (timer: FocusTimer | null) => void;
  addDistraction: (text: string) => void;
  removeDistraction: (id: string) => void;
  setPreferredExam: (exam: ExamId) => void;
  setSelectedTopic: (topic: Pick<StudyTopic, "id" | "exam">) => void;
  setPreferredDuration: (minutes: number) => void;
  setProfile: (profile: StudyProfile) => void;
  importState: (value: unknown) => boolean;
};

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudyState>(createDefaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readStoredState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const readingMap: Record<string, string> = { regimento: "regimentoLido", etica: "codigoEticaLido", "decreto-lei": "dl9295Lido", lgpd: "lgpdLido", improbidade: "improbidadeLida" };
    const legacyReading: Record<string, boolean> = {};
    for (const [slug, key] of Object.entries(readingMap)) legacyReading[key] = Boolean(state.reading[slug]);
    window.localStorage.setItem(READING_KEY, JSON.stringify(legacyReading));
  }, [hydrated, state]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) setState(readStoredState());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setDone = useCallback((ids: string[], done: boolean) => setState((previous) => {
    const next = { ...previous.done };
    ids.forEach((id) => { next[id] = done; });
    // Ao concluir o tópico escolhido, a sugestão automática volta a valer.
    const finishedSelected = done && previous.selectedTopicId !== null && ids.includes(previous.selectedTopicId);
    return { ...previous, done: next, selectedTopicId: finishedSelected ? null : previous.selectedTopicId };
  }), []);

  const setLink = useCallback((id: string, kind: keyof TopicLink, value: string) => setState((previous) => ({
    ...previous,
    links: { ...previous.links, [id]: { ...previous.links[id], [kind]: value.trim() } },
  })), []);

  const addSession = useCallback((session: Omit<StudySession, "id">) => setState((previous) => ({ ...previous, sessions: [...previous.sessions, { ...session, id: makeId() }] })), []);
  const removeSession = useCallback((id: string) => setState((previous) => ({ ...previous, sessions: previous.sessions.filter((session) => session.id !== id) })), []);
  const addNote = useCallback((category: NoteCategory, note: Omit<NoteItem, "id" | "date">) => setState((previous) => ({
    ...previous,
    notes: { ...previous.notes, [category]: [...previous.notes[category], { ...note, id: makeId(), date: new Date().toLocaleDateString("pt-BR") }] },
  })), []);
  const removeNote = useCallback((category: NoteCategory, id: string) => setState((previous) => ({
    ...previous,
    notes: { ...previous.notes, [category]: previous.notes[category].filter((note) => note.id !== id) },
  })), []);
  const toggleReading = useCallback((slug: string) => setState((previous) => ({ ...previous, reading: { ...previous.reading, [slug]: !previous.reading[slug] } })), []);
  const saveQuizResult = useCallback((slug: string, result: QuizResult) => setState((previous) => ({ ...previous, quizResults: { ...previous.quizResults, [slug]: result } })), []);
  const setTimer = useCallback((timer: FocusTimer | null) => setState((previous) => ({ ...previous, timer })), []);
  const addDistraction = useCallback((text: string) => setState((previous) => ({ ...previous, distractions: [...previous.distractions, { id: makeId(), text, date: new Date().toISOString() }] })), []);
  const removeDistraction = useCallback((id: string) => setState((previous) => ({ ...previous, distractions: previous.distractions.filter((note) => note.id !== id) })), []);
  const setPreferredExam = useCallback((preferredExam: ExamId) => setState((previous) => ({ ...previous, preferredExam, selectedTopicId: null, profile: EXAM_PROFILE[preferredExam] ?? previous.profile })), []);
  const setSelectedTopic = useCallback((topic: Pick<StudyTopic, "id" | "exam">) => setState((previous) => ({ ...previous, selectedTopicId: topic.id, preferredExam: topic.exam, profile: EXAM_PROFILE[topic.exam] ?? previous.profile })), []);
  const setPreferredDuration = useCallback((preferredDuration: number) => setState((previous) => ({ ...previous, preferredDuration })), []);
  const setProfile = useCallback((profile: StudyProfile) => setState((previous) => ({ ...previous, profile })), []);
  const importState = useCallback((value: unknown) => {
    if (!value || typeof value !== "object") return false;
    const raw = value as Record<string, unknown>;
    if (!raw["done"] || typeof raw["done"] !== "object" || !Array.isArray(raw["sessions"])) return false;
    setState(normalizeState(value));
    return true;
  }, []);

  const value = useMemo<StudyContextValue>(() => ({
    state, hydrated, setDone, setLink, addSession, removeSession, addNote, removeNote, toggleReading,
    saveQuizResult, setTimer, addDistraction, removeDistraction, setPreferredExam, setSelectedTopic, setPreferredDuration, setProfile, importState,
  }), [state, hydrated, setDone, setLink, addSession, removeSession, addNote, removeNote, toggleReading, saveQuizResult, setTimer, addDistraction, removeDistraction, setPreferredExam, setSelectedTopic, setPreferredDuration, setProfile, importState]);

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const context = useContext(StudyContext);
  if (!context) throw new Error("useStudy deve ser usado dentro de StudyProvider");
  return context;
}
