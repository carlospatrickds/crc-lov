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
  WrongQuestion,
} from "@/lib/study-types";
import { EXAM_PROFILE, NOTE_STORAGE_KEYS } from "@/lib/study-types";
import { isLocalDateTime, localDateString } from "@/lib/study-utils";
import { normalizeMarks } from "@/lib/rich-text";
import { gradeReview, newSchedule, type WrongQuestionInput } from "@/lib/wrong-questions";

const STORAGE_KEY = "edital_estudos_ufpe_crcpe_v2";
/** Chave própria: uma aba aberta numa versão antiga regrava a chave principal e apagaria as questões. */
const WRONG_KEY = "crcpe_questoes_erradas_v1";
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
    wrongQuestions: [],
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

const EXAM_IDS = ["UFPE", "CRC", "ASSISTENTE", "CONTADOR_U", "CONTADOR_C", "COMUM"];
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

function normalizeWrong(item: Record<string, unknown>): WrongQuestion {
  const text = (key: string) => String(item[key] ?? "");
  const createdAt = isDate(item["createdAt"]) ? item["createdAt"] : localDateString();
  return {
    id: typeof item["id"] === "string" ? item["id"] : makeId(),
    exam: EXAM_IDS.includes(text("exam")) ? text("exam") as ExamId : "CRC",
    subject: text("subject"), topic: text("topic"), question: text("question"), myAnswer: text("myAnswer"), rightAnswer: text("rightAnswer"), explanation: text("explanation"), cause: text("cause"),
    questionMarks: normalizeMarks(item["questionMarks"], text("question")),
    explanationMarks: normalizeMarks(item["explanationMarks"], text("explanation")),
    createdAt,
    step: Math.max(0, Math.floor(Number(item["step"]) || 0)),
    nextReview: item["nextReview"] === null ? null : isDate(item["nextReview"]) ? item["nextReview"] : createdAt,
    misses: Math.max(1, Math.floor(Number(item["misses"]) || 1)),
    updatedAt: text("updatedAt"),
  };
}

function normalizeWrongList(value: unknown): WrongQuestion[] {
  return (Array.isArray(value) ? value : []).filter((item): item is Record<string, unknown> => !!item && typeof item === "object").map(normalizeWrong);
}

/** Null quando a chave não existe ou está ilegível. */
function parseWrong(value: string | null): WrongQuestion[] | null {
  try {
    const list: unknown = JSON.parse(value ?? "null");
    return Array.isArray(list) ? normalizeWrongList(list) : null;
  } catch {
    return null;
  }
}

/** Um arquivo salvo antes desta seção existir não traz questões: nesse caso, ficam as que já estão aqui. */
export function replaceState(mine: StudyState, value: unknown): StudyState {
  const next = normalizeState(value);
  return Array.isArray((value as Record<string, unknown>)["wrongQuestions"]) ? next : { ...next, wrongQuestions: mine.wrongQuestions };
}

export function normalizeState(value: unknown): StudyState {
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
    wrongQuestions: normalizeWrongList(raw["wrongQuestions"]),
    timer: raw["timer"] && typeof raw["timer"] === "object" ? raw["timer"] as FocusTimer : null,
    distractions: Array.isArray(raw["distractions"]) ? raw["distractions"] as DistractionNote[] : [],
    preferredExam: EXAM_IDS.includes(String(preferredExam)) ? preferredExam as ExamId : "CRC",
    selectedTopicId: typeof raw["selectedTopicId"] === "string" ? raw["selectedTopicId"] : null,
    preferredDuration: [10, 15, 25, 45].includes(duration) ? duration : 25,
    profile: ["adm", "ass", "con"].includes(String(profile)) ? profile as StudyProfile : "adm",
  };
}

const signature = (parts: unknown[]) => JSON.stringify(parts);

/** Junta duas listas sem repetir: primeiro pelo id, depois pelo conteúdo (backups antigos não tinham id). */
function mergeList<T extends { id: string }>(mine: T[], theirs: T[], content: (item: T) => unknown[]): T[] {
  const ids = new Set(mine.map((item) => item.id));
  const spare = new Map<string, number>();
  const theirIds = new Set(theirs.map((item) => item.id));
  for (const item of mine) if (!theirIds.has(item.id)) spare.set(signature(content(item)), (spare.get(signature(content(item))) ?? 0) + 1);
  const added = theirs.filter((item) => {
    if (ids.has(item.id)) return false;
    const key = signature(content(item));
    const same = spare.get(key) ?? 0;
    if (same) spare.set(key, same - 1);
    return !same;
  });
  return [...mine, ...added];
}

/** Soma o conteúdo de um backup ao deste navegador. Preferências e cronômetro daqui não mudam. */
export function mergeStates(mine: StudyState, theirs: StudyState): StudyState {
  const both = (a: Record<string, boolean>, b: Record<string, boolean>) => Object.fromEntries([...Object.keys(a), ...Object.keys(b)].map((key) => [key, Boolean(a[key] || b[key])]));
  const links: StudyState["links"] = { ...theirs.links };
  for (const [id, link] of Object.entries(mine.links)) {
    const gran = link.gran || theirs.links[id]?.gran;
    const quest = link.quest || theirs.links[id]?.quest;
    links[id] = { ...(gran ? { gran } : {}), ...(quest ? { quest } : {}) };
  }
  const quizResults = { ...mine.quizResults };
  for (const [slug, result] of Object.entries(theirs.quizResults)) if (!quizResults[slug] || result.date > quizResults[slug].date) quizResults[slug] = result;
  const notes = emptyNotes();
  for (const category of Object.keys(notes) as NoteCategory[]) notes[category] = mergeList(mine.notes[category], theirs.notes[category], (note) => [note.topic, note.kind, note.text, note.source, note.date]);
  const sessions = mergeList(mine.sessions, theirs.sessions, (item) => [item.date, item.subject, item.topic, item.minutes, item.questions, item.correct, item.notes, item.startedAt ?? ""]);
  // A mesma questão nos dois lados: fica a versão mexida por último.
  const theirWrong = new Map(theirs.wrongQuestions.map((item) => [item.id, item]));
  const wrongQuestions = mergeList(mine.wrongQuestions, theirs.wrongQuestions, (item) => [item.question, item.explanation]).map((item) => {
    const other = theirWrong.get(item.id);
    return other && other.updatedAt > item.updatedAt ? other : item;
  });
  return {
    ...mine,
    wrongQuestions,
    done: both(mine.done, theirs.done),
    reading: both(mine.reading, theirs.reading),
    links,
    quizResults,
    notes,
    sessions: sessions.sort((a, b) => (a.startedAt ?? a.date).localeCompare(b.startedAt ?? b.date)),
    distractions: mergeList(mine.distractions, theirs.distractions, (item) => [item.text, item.date]),
  };
}

function readStoredState(): StudyState {
  if (typeof window === "undefined") return createDefaultState();
  try {
    const state = normalizeState(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"));
    // Sem a chave própria, aproveita as questões que a primeira versão guardou na principal.
    state.wrongQuestions = parseWrong(window.localStorage.getItem(WRONG_KEY)) ?? state.wrongQuestions;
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
  addWrongQuestion: (question: WrongQuestionInput) => void;
  updateWrongQuestion: (id: string, question: WrongQuestionInput) => void;
  reviewWrongQuestion: (id: string, correct: boolean) => void;
  removeWrongQuestion: (id: string) => void;
  setTimer: (timer: FocusTimer | null) => void;
  addDistraction: (text: string) => void;
  removeDistraction: (id: string) => void;
  setPreferredExam: (exam: ExamId) => void;
  setSelectedTopic: (topic: Pick<StudyTopic, "id" | "exam">) => void;
  setPreferredDuration: (minutes: number) => void;
  setProfile: (profile: StudyProfile) => void;
  importState: (value: unknown) => boolean;
  mergeState: (incoming: StudyState) => void;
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
    const { wrongQuestions: _separate, ...main } = state;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(main));
    const readingMap: Record<string, string> = { regimento: "regimentoLido", etica: "codigoEticaLido", "decreto-lei": "dl9295Lido", lgpd: "lgpdLido", improbidade: "improbidadeLida" };
    const legacyReading: Record<string, boolean> = {};
    for (const [slug, key] of Object.entries(readingMap)) legacyReading[key] = Boolean(state.reading[slug]);
    window.localStorage.setItem(READING_KEY, JSON.stringify(legacyReading));
  }, [hydrated, state]);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(WRONG_KEY, JSON.stringify(state.wrongQuestions));
  }, [hydrated, state.wrongQuestions]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) setState((previous) => ({ ...readStoredState(), wrongQuestions: previous.wrongQuestions }));
      const wrongQuestions = event.key === WRONG_KEY ? parseWrong(event.newValue) : null;
      if (wrongQuestions) setState((previous) => ({ ...previous, wrongQuestions }));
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
  const addWrongQuestion = useCallback((question: WrongQuestionInput) => setState((previous) => ({ ...previous, wrongQuestions: [...previous.wrongQuestions, { ...question, ...newSchedule(), id: makeId(), updatedAt: new Date().toISOString() }] })), []);
  const changeWrong = useCallback((id: string, change: (item: WrongQuestion) => WrongQuestion) => setState((previous) => ({ ...previous, wrongQuestions: previous.wrongQuestions.map((item) => (item.id === id ? { ...change(item), updatedAt: new Date().toISOString() } : item)) })), []);
  const updateWrongQuestion = useCallback((id: string, question: WrongQuestionInput) => changeWrong(id, (item) => ({ ...item, ...question })), [changeWrong]);
  const reviewWrongQuestion = useCallback((id: string, correct: boolean) => changeWrong(id, (item) => gradeReview(item, correct)), [changeWrong]);
  const removeWrongQuestion = useCallback((id: string) => setState((previous) => ({ ...previous, wrongQuestions: previous.wrongQuestions.filter((item) => item.id !== id) })), []);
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
    setState((previous) => replaceState(previous, value));
    return true;
  }, []);

  const mergeState = useCallback((incoming: StudyState) => setState((previous) => mergeStates(previous, incoming)), []);

  const value = useMemo<StudyContextValue>(() => ({
    state, hydrated, setDone, setLink, addSession, removeSession, addNote, removeNote, toggleReading,
    saveQuizResult, addWrongQuestion, updateWrongQuestion, reviewWrongQuestion, removeWrongQuestion, setTimer, addDistraction, removeDistraction, setPreferredExam, setSelectedTopic, setPreferredDuration, setProfile, importState, mergeState,
  }), [state, hydrated, setDone, setLink, addSession, removeSession, addNote, removeNote, toggleReading, saveQuizResult, addWrongQuestion, updateWrongQuestion, reviewWrongQuestion, removeWrongQuestion, setTimer, addDistraction, removeDistraction, setPreferredExam, setSelectedTopic, setPreferredDuration, setProfile, importState, mergeState]);

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}

export function useStudy() {
  const context = useContext(StudyContext);
  if (!context) throw new Error("useStudy deve ser usado dentro de StudyProvider");
  return context;
}
