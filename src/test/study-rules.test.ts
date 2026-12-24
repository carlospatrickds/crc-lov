import { describe, expect, it } from "vitest";
import { createDefaultState } from "@/lib/study-store";
import { backupFromState, elapsedForTimer, formatTimer, getNextTopic, remainingForTimer, sessionsToCsv } from "@/lib/study-utils";
import { topicSets } from "@/data/topics";
import { questionSets } from "@/data/questions";
import type { FocusTimer, StudyTopic } from "@/lib/study-types";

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

  it("preserva os 389 tópicos e as 300 questões importados", () => {
    expect(topics).toHaveLength(389);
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
