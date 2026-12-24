import { describe, expect, it } from "vitest";
import { isExamOpen, openExams, openTopics } from "@/lib/exam-calendar";
import { compareWithExam, estimateFor } from "@/lib/exam-weight";
import { priorities } from "@/data/priorities";
import { incidence } from "@/data/incidence";
import { frequencyText, topicIncidence } from "@/lib/incidence";
import { createDefaultState, mergeStates, normalizeState, replaceState } from "@/lib/study-store";
import { backupFromState, elapsedForTimer, formatTimer, getNextTopic, manualWindow, normalizeText, remainingForTimer, searchTopics, sessionsToCsv, sessionSpan, summarizeSessions, timerWindow } from "@/lib/study-utils";
import { clearStyles, normalizeMarks, replaceRange, richSegments, toggleStyle, trimRich } from "@/lib/rich-text";
import { filterWrong, gradeReview, isDue, newSchedule, reviewLabel, subjectOf } from "@/lib/wrong-questions";
import { topicSets } from "@/data/topics";
import { questionSets } from "@/data/questions";
import type { FocusTimer, StudySession, StudyTopic, WrongQuestion } from "@/lib/study-types";

const topics = topicSets.topics as StudyTopic[];

describe("cronômetro de foco", () => {
  const timer: FocusTimer = { topicId: "CRC|0|0|0", totalSeconds: 1500, elapsedSeconds: 120, startedAt: 10_000, running: true };

  it("conta o tempo ativo sem perder o que já foi percorrido", () => {
    expect(elapsedForTimer(timer, 40_000)).toBe(150);
    expect(remainingForTimer(timer, 40_000)).toBe(1350);
  });

  it("não avança enquanto está pausado", () => {
    const paused = { ...timer, startedAt: null, running: false };
    expect(elapsedForTimer(paused, 999_000)).toBe(120);
  });

  it("limita o tempo à duração do bloco e formata zeros à esquerda", () => {
    expect(elapsedForTimer(timer, 999_999_000)).toBe(1500);
    expect(remainingForTimer(timer, 999_999_000)).toBe(0);
    expect(formatTimer(605)).toBe("10:05");
  });
});

describe("continuidade e conteúdo", () => {
  it("sugere o primeiro tópico pendente da trilha prioritária", () => {
    const state = createDefaultState();
    const first = topics.find((topic) => topic.exam === "CRC");
    expect(first).toBeDefined();
    if (!first) return;
    state.done[first.id] = true;
    const next = getNextTopic(topics, state);
    expect(next?.exam).toBe("CRC");
    expect(next?.id).not.toBe(first.id);
  });

  it("preserva os 484 tópicos e as 300 questões importados", () => {
    expect(topics).toHaveLength(484);
    expect(Object.values(questionSets).reduce((sum, set) => sum + set.questions.length, 0)).toBe(300);
  });
});

describe("portabilidade dos dados", () => {
  it("exporta os cadernos com as chaves aceitas pelo painel original", () => {
    const state = createDefaultState();
    state.notes.quadrix.push({ id: "1", topic: "Probabilidade", kind: "Revisão", text: "Refazer", source: "", date: "22/12/2026" });
    const backup = backupFromState(state) as Record<string, unknown>;
    expect(backup["quadrixNotes"]).toHaveLength(1);
    expect(backup["done"]).toBe(state.done);
    expect(backup["sessions"]).toBe(state.sessions);
  });

  it("gera CSV com separador e aspas compatíveis com planilhas", () => {
    const state = createDefaultState();
    state.sessions.push({ id: "1", date: "2026-12-22", exam: "CRC-PE", subject: "Administração", minutes: 25, topic: "Gestão; qualidade", questions: 10, correct: 8, focus: "Alta", notes: 'Rever "PDCA"' });
    const csv = sessionsToCsv(state);
    expect(csv).toContain('"Gestão; qualidade"');
    expect(csv).toContain('"Rever ""PDCA"""');
  });
});

describe("horas líquidas", () => {
  const at = (time: string) => new Date(`2026-12-24T${time}`).getTime();

  it("registra das 10h às 11h com 25 minutos estudados, sem contar a pausa", () => {
    const timer: FocusTimer = { topicId: "x", totalSeconds: 1500, elapsedSeconds: 600, startedAt: at("10:45:00"), running: true, firstStartedAt: at("10:00:00"), pauses: 1 };
    const minutes = Math.round(elapsedForTimer(timer, at("11:30:00")) / 60);
    const window = timerWindow(timer, at("11:30:00"));
    expect(window).toEqual({ startedAt: "2026-12-24T10:00:00", endedAt: "2026-12-24T11:00:00", pauses: 1 });
    expect(minutes).toBe(25);
    expect(sessionSpan({ ...window, minutes })).toBe(60);
  });

  it("não inclui a espera depois da última pausa", () => {
    const timer: FocusTimer = { topicId: "x", totalSeconds: 1500, elapsedSeconds: 600, startedAt: null, running: false, firstStartedAt: at("10:00:00"), lastActiveAt: at("10:10:00") };
    expect(timerWindow(timer, at("18:00:00")).endedAt).toBe("2026-12-24T10:10:00");
  });

  it("aceita registro que passa da meia-noite", () => {
    expect(manualWindow("2026-12-31", "23:30", "00:20")).toEqual({ startedAt: "2026-12-31T23:30:00", endedAt: "2027-01-01T00:20:00", span: 50 });
    expect(manualWindow("2026-12-24", "10:00", "10:00")).toBeNull();
  });

  it("separa sessões antigas, sem horário, do cálculo de aproveitamento", () => {
    const base = { exam: "", subject: "", topic: "", questions: 0, correct: 0, focus: "", notes: "", date: "2026-12-24" };
    const summary = summarizeSessions([
      { ...base, id: "1", minutes: 25, startedAt: "2026-12-24T10:00:00", endedAt: "2026-12-24T11:00:00" },
      { ...base, id: "2", minutes: 40 },
    ]);
    expect(summary).toEqual({ net: 65, span: 60, away: 35, percent: 42 });
  });
});

describe("busca de tópicos", () => {
  it("ignora acentos e a ordem das palavras", () => {
    const found = searchTopics(topics, "textos interpretacao", "CRC", {});
    expect(found[0]?.exam).toBe("CRC");
    expect(found.some((topic) => topic.title.includes("Interpretação de Textos"))).toBe(true);
    expect(searchTopics(topics, "   ", "CRC", {})).toHaveLength(0);
  });

  it("troca o bloco sugerido pelo tópico escolhido", () => {
    const state = createDefaultState();
    const chosen = topics.find((topic) => topic.exam === "CONTADOR_U");
    state.selectedTopicId = chosen?.id ?? null;
    expect(chosen).toBeDefined();
    expect(getNextTopic(topics, state)?.id).toBe(chosen?.id);
  });
});

describe("trilhas com data de prova", () => {
  it("mostra a UFPE até a véspera e some no dia da prova", () => {
    expect(isExamOpen("UFPE", "2027-01-23")).toBe(true);
    expect(isExamOpen("UFPE", "2027-01-24")).toBe(false);
    expect(openExams("2027-01-24").map(([id]) => id)).toEqual(["CRC", "ASSISTENTE", "CONTADOR_C", "COMUM"]);
    expect(openTopics(topics, "2027-01-24").some((topic) => topic.examLabel.startsWith("UFPE"))).toBe(false);
  });
});

describe("juntar backups", () => {
  const session = (id: string, extra: Partial<StudySession> = {}): StudySession => ({ id, date: "2026-12-24", exam: "", subject: "Português", topic: "Crase", minutes: 25, questions: 0, correct: 0, focus: "", notes: "", ...extra });

  it("soma o que falta, não repete e não perde nada", () => {
    const mine = createDefaultState();
    const theirs = createDefaultState();
    mine.sessions = [session("a"), session("b", { startedAt: "2026-12-24T10:00:00", endedAt: "2026-12-24T11:00:00" })];
    theirs.sessions = [session("a"), session("c", { startedAt: "2026-12-24T15:00:00", endedAt: "2026-12-24T15:25:00" })];
    mine.done = { x: true, y: false };
    theirs.done = { x: false, y: true };
    const merged = mergeStates(mine, theirs);
    expect(merged.sessions.map((item) => item.id).sort()).toEqual(["a", "b", "c"]);
    expect(merged.done).toEqual({ x: true, y: true });
    expect(mergeStates(merged, theirs).sessions).toHaveLength(3);
  });

  it("reconhece sessões de backups antigos, sem id", () => {
    const old = { done: {}, sessions: [{ ...session("") , id: undefined }, { ...session(""), id: undefined }] };
    const mine = normalizeState(old);
    expect(mergeStates(mine, normalizeState(old)).sessions).toHaveLength(2);
  });
});

describe("peso da prova", () => {
  it("cobre todos os tópicos objetivos e aponta a área mais atrasada", () => {
    const basic = topics.find((topic) => topic.exam === "CRC" && topic.group.startsWith("19.2.2 "));
    const result = compareWithExam(topics, [{ id: "1", date: "", exam: "", subject: "", topic: basic?.title ?? "", minutes: 90, questions: 0, correct: 0, focus: "", notes: "" }], "CRC");
    expect(result?.rows.map((row) => row.target)).toEqual([33, 17, 50]);
    expect(result?.behind?.label).toBe("Conhecimentos específicos");
    for (const exam of ["UFPE", "CONTADOR_U", "CONTADOR_C", "ASSISTENTE"] as const) {
      const perArea = compareWithExam(topics, topics.filter((topic) => topic.exam === exam).map((topic) => ({ id: topic.id, date: "", exam: "", subject: "", topic: topic.title, minutes: 1, questions: 0, correct: 0, focus: "", notes: "" })), exam);
      expect(perArea?.rows.every((row) => row.minutes > 0)).toBe(true);
    }
  });

  it("as estimativas por disciplina somam o total de cada área do edital", () => {
    for (const exam of ["CRC", "ASSISTENTE", "CONTADOR_C"] as const) {
      const sections = new Map(topics.filter((topic) => topic.exam === exam).map((topic) => [`${topic.group}|${topic.section}`, topic]));
      const totals: Record<string, number> = {};
      for (const topic of sections.values()) {
        const value = estimateFor(exam, topic.group, topic.section)?.questions;
        if (value) totals[topic.group.startsWith("19.2.2 ") ? "basic" : "specific"] = (totals[topic.group.startsWith("19.2.2 ") ? "basic" : "specific"] ?? 0) + value;
        else expect(/^19\.2\.(3|2\.5) |^Prova/.test(topic.group)).toBe(true);
      }
      expect(totals).toEqual({ basic: 20, specific: 30 });
    }
    expect(estimateFor("UFPE", "Português · 20q", "4 Literária")).toBeNull();
  });
});

describe("raio-x por assunto", () => {
  it("soma o tamanho de cada disciplina e aponta para tópicos que existem", () => {
    const totals = Object.fromEntries(incidence.map((group) => [group.id, Math.round(group.rows.reduce((sum, row) => sum + row.average, 0))]));
    expect(totals).toEqual({ portugues: 10, logico: 5, informatica: 5, legislacao: 10, especificos: 15 });
    const keys = new Set(topics.filter((topic) => topic.exam === "CRC").map((topic) => topic.id.slice(4)));
    for (const group of incidence) for (const row of group.rows) {
      expect(row.exams).toBeLessThanOrEqual(group.exams);
      for (const key of row.topics) expect(keys.has(key)).toBe(true);
    }
  });

  it("descreve a frequência em linguagem comum", () => {
    expect(frequencyText(2.21)).toBe("≈ 2 questões por prova");
    expect(frequencyText(0.31)).toBe("≈ 1 questão a cada 3 provas");
    const topic = topics.find((item) => item.id === "UFPE|2|0|0");
    expect(topic && topicIncidence(topic)).toBeNull();
  });
});

describe("ordem de prioridade", () => {
  it("cada passo tem incidência medida e um link que encontra o assunto", () => {
    const crc = topics.filter((topic) => topic.exam === "CRC");
    for (const step of priorities.flatMap((track) => track.steps)) {
      const wanted = crc.filter((topic) => step.topics.includes(topic.id.slice(4)));
      expect(wanted).toHaveLength(step.topics.length);
      expect(incidence.some((group) => group.rows.some((row) => row.average > 0 && row.topics.some((topic) => step.topics.includes(topic))))).toBe(true);
      const query = normalizeText(step.query);
      const found = crc.filter((topic) => normalizeText(`${topic.title} ${topic.section} ${topic.group}`).includes(query));
      expect(found.some((topic) => wanted.includes(topic))).toBe(true);
    }
  });
});

describe("questões que errei", () => {
  const base: WrongQuestion = { id: "q1", exam: "CRC", subject: "Língua Portuguesa", topic: "Crase", question: "Assinale o uso correto da crase.", myAnswer: "B", rightAnswer: "D", explanation: "Há fusão de artigo e preposição.", questionMarks: [{ start: 23, end: 29, style: "red" }], explanationMarks: [], cause: "", updatedAt: "2026-12-24T10:00:00.000Z", ...newSchedule("2026-12-24") };

  it("volta em 1, 7 e 30 dias e depois vira aprendida", () => {
    expect(base.nextReview).toBe("2026-12-25");
    expect(isDue(base, "2026-12-24")).toBe(false);
    const second = gradeReview(base, true, "2026-12-25");
    expect(second.nextReview).toBe("2027-01-01");
    const third = gradeReview(second, true, "2027-01-01");
    expect(third.nextReview).toBe("2027-01-31");
    const last = gradeReview(third, true, "2027-01-31");
    expect(last.nextReview).toBeNull();
    expect(reviewLabel(last)).toBe("Aprendida");
    expect(gradeReview(last, false, "2027-02-10")).toMatchObject({ step: 0, nextReview: "2027-02-11", misses: 2 });
  });

  it("treinar antes da hora não adia nem pula revisão", () => {
    expect(gradeReview(base, true, "2026-12-24")).toEqual(base);
  });

  it("vai e volta pelo backup e, ao juntar, vale a versão mais nova", () => {
    const state = { ...createDefaultState(), wrongQuestions: [base] };
    expect(normalizeState(JSON.parse(JSON.stringify(backupFromState(state)))).wrongQuestions).toEqual([base]);
    const newer = { ...base, explanation: "Nova", updatedAt: "2026-12-25T10:00:00.000Z" };
    const other = { ...base, id: "q2", question: "Outra" };
    const merged = mergeStates(state, { ...createDefaultState(), wrongQuestions: [newer, other] });
    expect(merged.wrongQuestions).toEqual([newer, other]);
    expect(mergeStates({ ...state, wrongQuestions: [newer] }, state).wrongQuestions).toEqual([newer]);
    expect(normalizeState({}).wrongQuestions).toEqual([]);
  });

  it("substituir por um arquivo antigo, sem a seção, não apaga as questões", () => {
    const mine = { ...createDefaultState(), wrongQuestions: [base] };
    expect(replaceState(mine, { done: {}, sessions: [] }).wrongQuestions).toEqual([base]);
    expect(replaceState(mine, { done: {}, sessions: [], wrongQuestions: [] }).wrongQuestions).toEqual([]);
  });

  it("filtra por texto sem acento e dá nome próprio a cada disciplina da trilha", () => {
    expect(filterWrong([base], "all", "", "portugues fusao")).toHaveLength(1);
    expect(filterWrong([base], "due", "", "", "2026-12-24")).toHaveLength(0);
    for (const exam of ["CRC", "ASSISTENTE", "UFPE", "CONTADOR_C", "CONTADOR_U"]) {
      const own = topics.filter((topic) => topic.exam === exam);
      expect(new Set(own.map(subjectOf)).size).toBe(new Set(own.map((topic) => `${topic.group}|${topic.section}`)).size);
    }
  });
});

describe("destaques no texto", () => {
  it("liga, desliga, combina e não mistura vermelho com azul", () => {
    const red = toggleStyle([], 2, 6, "red");
    expect(toggleStyle(red, 2, 6, "red")).toEqual([]);
    expect(toggleStyle(red, 4, 8, "blue")).toEqual([{ start: 2, end: 4, style: "red" }, { start: 4, end: 8, style: "blue" }]);
    const both = toggleStyle(red, 0, 4, "bold");
    expect(richSegments("abcdefgh", both).map((part) => [part.text, part.styles.join("+")])).toEqual([["ab", "bold"], ["cd", "bold+red"], ["ef", "red"], ["gh", ""]]);
    expect(clearStyles(both, 0, 8)).toEqual([]);
  });

  it("mantém o destaque no lugar ao colar, aparar e ler dados estranhos", () => {
    const marks = [{ start: 4, end: 7, style: "mark" as const }];
    expect(replaceRange({ text: "abc def", marks }, 0, 3, "xyzw")).toEqual({ text: "xyzw def", marks: [{ start: 5, end: 8, style: "mark" }] });
    expect(replaceRange({ text: "abc def", marks }, 5, 5, "--").marks).toEqual([{ start: 4, end: 9, style: "mark" }]);
    expect(trimRich({ text: "    def\n", marks })).toEqual({ text: "def", marks: [{ start: 0, end: 3, style: "mark" }] });
    expect(normalizeMarks([{ start: -3, end: 99, style: "bold" }, { start: 1, end: 2, style: "x" }, null, "y"], "abc")).toEqual([{ start: 0, end: 3, style: "bold" }]);
    expect(normalizeMarks("não é lista", "abc")).toEqual([]);
  });
});
