import type { TextMark } from "@/lib/rich-text";

export type ExamId = "UFPE" | "CRC" | "ASSISTENTE" | "CONTADOR_U" | "CONTADOR_C" | "COMUM";

export type TopicLink = { gran?: string; quest?: string };

export type StudySession = {
  id: string;
  date: string;
  exam: string;
  subject: string;
  minutes: number;
  topic: string;
  questions: number;
  correct: number;
  focus: string;
  notes: string;
  source?: "manual" | "focus";
  /** Horário local de início, ex.: "2026-12-24T10:00:00". Ausente em registros antigos. */
  startedAt?: string;
  /** Horário local de término. A diferença para startedAt inclui as pausas; minutes não inclui. */
  endedAt?: string;
  /** Quantas vezes o cronômetro foi pausado e retomado. */
  pauses?: number;
};

export type NoteCategory =
  | "quadrix"
  | "portuguese"
  | "administration"
  | "accounting"
  | "crcAnalyst"
  | "logic"
  | "informatics";

export type NoteItem = {
  id: string;
  topic: string;
  kind: string;
  text: string;
  source: string;
  date: string;
  role?: string;
};

/** Questão errada, com a explicação e a próxima revisão. */
export type WrongQuestion = {
  id: string;
  exam: ExamId;
  subject: string;
  topic: string;
  question: string;
  myAnswer: string;
  rightAnswer: string;
  explanation: string;
  questionMarks: TextMark[];
  explanationMarks: TextMark[];
  cause: string;
  createdAt: string;
  /** Quantas revisões certas seguidas, no dia marcado. */
  step: number;
  /** Data da próxima revisão; null quando já foi aprendida. */
  nextReview: string | null;
  misses: number;
  /** Última alteração, para juntar backups sem voltar atrás. */
  updatedAt: string;
};

export type QuizResult = {
  correct: number;
  total: number;
  percent: number;
  date: string;
  mode: "quick" | "full" | "mistakes";
};

export type FocusTimer = {
  topicId: string;
  totalSeconds: number;
  elapsedSeconds: number;
  startedAt: number | null;
  running: boolean;
  /** Momento em que o bloco começou, preservado durante as pausas. */
  firstStartedAt?: number;
  /** Último momento de estudo antes da pausa atual. */
  lastActiveAt?: number;
  pauses?: number;
};

export type DistractionNote = {
  id: string;
  text: string;
  date: string;
};

export type StudyProfile = "adm" | "ass" | "con";

export type StudyState = {
  done: Record<string, boolean>;
  links: Record<string, TopicLink>;
  sessions: StudySession[];
  notes: Record<NoteCategory, NoteItem[]>;
  reading: Record<string, boolean>;
  quizResults: Record<string, QuizResult>;
  wrongQuestions: WrongQuestion[];
  timer: FocusTimer | null;
  distractions: DistractionNote[];
  preferredExam: ExamId;
  /** Tópico escolhido na busca; null deixa o app sugerir o próximo pendente. */
  selectedTopicId: string | null;
  preferredDuration: number;
  profile: StudyProfile;
};

export type StudyTopic = {
  id: string;
  exam: ExamId;
  examLabel: string;
  group: string;
  section: string;
  groupIndex: number;
  sectionIndex: number;
  itemIndex: number;
  title: string;
};

export const NOTE_STORAGE_KEYS: Record<NoteCategory, string> = {
  quadrix: "quadrixNotes",
  portuguese: "quadrixPortugueseNotes",
  administration: "quadrixAdministrationNotes",
  accounting: "quadrixAccountingNotes",
  crcAnalyst: "quadrixCrcAnalystNotes",
  logic: "quadrixLogicNotes",
  informatics: "quadrixInformaticsNotes",
};

/** Guarda só a trilha atual, para a cor certa aparecer antes de o app carregar. */
export const THEME_STORAGE_KEY = "crcpe_trilha_cor";

/** Plano de estudos de cada trilha. Conteúdos comuns servem a todos, então mantêm o plano atual. */
export const EXAM_PROFILE: Partial<Record<ExamId, StudyProfile>> = { UFPE: "adm", CRC: "adm", ASSISTENTE: "ass", CONTADOR_U: "con", CONTADOR_C: "con" };
export const PROFILE_EXAM: Record<StudyProfile, ExamId> = { adm: "CRC", ass: "ASSISTENTE", con: "CONTADOR_C" };

export const EXAM_LABELS: Record<ExamId, string> = {
  UFPE: "UFPE · Administrador",
  CRC: "CRC-PE · Analista",
  ASSISTENTE: "CRC-PE · Assistente",
  CONTADOR_U: "UFPE · Contador",
  CONTADOR_C: "CRC-PE · Contador",
  COMUM: "Conteúdos comuns",
};
