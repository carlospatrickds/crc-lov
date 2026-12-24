import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock3 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useStudy } from "@/lib/study-store";
import type { StudySession, StudyTopic } from "@/lib/study-types";
import { ExamWeight } from "@/components/exam-weight";
import { topicSets } from "@/data/topics";
import { formatMinutes, getCurrentTopic, localDateString, sessionSpan, summarizeSessions } from "@/lib/study-utils";
import { cn } from "@/lib/utils";

const topics = topicSets.topics as StudyTopic[];
const periods = [{ days: 7, label: "7 dias" }, { days: 30, label: "30 dias" }, { days: 0, label: "Tudo" }];

export const Route = createFileRoute("/horas")({
  head: () => ({ meta: [
    { title: "Minhas horas · CRC-PE" },
    { name: "description", content: "Horas líquidas de estudo, com início, fim e pausas de cada sessão." },
    { property: "og:title", content: "Minhas horas · CRC-PE" },
    { property: "og:description", content: "Compare o tempo estudado com o tempo corrido." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HoursPage,
});

function groupByDay(sessions: StudySession[]) {
  const groups = new Map<string, StudySession[]>();
  for (const session of sessions) groups.set(session.date, [...(groups.get(session.date) ?? []), session]);
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => ({ date, items: items.sort((a, b) => (a.startedAt ?? "").localeCompare(b.startedAt ?? "")), summary: summarizeSessions(items) }));
}

function HoursPage() {
  const { state, hydrated } = useStudy();
  const [period, setPeriod] = useState(7);
  const sessions = useMemo(() => {
    if (!period) return state.sessions;
    const start = new Date();
    start.setHours(12, 0, 0, 0);
    start.setDate(start.getDate() - (period - 1));
    const from = localDateString(start);
    return state.sessions.filter((session) => session.date >= from);
  }, [period, state.sessions]);
  const summary = summarizeSessions(sessions);
  const days = groupByDay(sessions);

  return (
    <div>
      <PageHeader eyebrow="Tempo de estudo" title="Suas horas líquidas." description="Só conta o tempo estudado. O horário de início e fim mostra quanto ficou em pausa." action={<div className="flex gap-1 rounded-xl border bg-card p-1" role="group" aria-label="Período">{periods.map(({ days: value, label }) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className={cn("h-9 rounded-lg px-3 text-sm font-medium transition-colors", period === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent")}>{label}</button>)}</div>} />

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Horas líquidas", value: formatMinutes(summary.net), note: `${days.length} ${days.length === 1 ? "dia" : "dias"} com estudo` },
          { label: "Tempo em pausa", value: formatMinutes(summary.away), note: summary.span ? `em ${formatMinutes(summary.span)} corridos` : "sem horários registrados" },
          { label: "Tempo aproveitado", value: summary.percent === null ? "–" : `${summary.percent}%`, note: "estudado dentro do intervalo" },
        ].map(({ label, value, note }) => <article key={label} className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 font-serif text-3xl font-semibold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{note}</p></article>)}
      </div>

      {hydrated ? <ExamWeight exam={getCurrentTopic(topics, state)?.exam ?? state.preferredExam} sessions={sessions} /> : null}

      <div className="mt-7 space-y-5">
        {!hydrated ? null : days.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center"><Clock3 className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">Nenhuma hora registrada neste período.</p><p className="mt-1 text-sm text-muted-foreground">Faça um bloco no modo de foco ou registre um horário na tela Hoje.</p><Button asChild variant="outline" className="mt-4 rounded-xl"><Link to="/">Ir para Hoje</Link></Button></div>
        ) : days.map(({ date, items, summary: day }) => (
          <section key={date} className="rounded-[22px] border bg-card p-5 sm:p-6" aria-label={new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR")}>
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-serif text-xl font-semibold first-letter:uppercase">{new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</h2><p className="text-sm font-semibold">{formatMinutes(day.net)} líquidos</p></div>
            <ul className="mt-3 divide-y">
              {items.map((session) => {
                const span = sessionSpan(session);
                const percent = span ? Math.round((session.minutes / span) * 100) : 100;
                return (
                  <li key={session.id} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[120px_minmax(0,1fr)_210px] sm:gap-4">
                    <p className="text-sm font-semibold tabular-nums">{span !== null ? `${session.startedAt?.slice(11, 16)} – ${session.endedAt?.slice(11, 16)}` : "Sem horário"}</p>
                    <div className="min-w-0"><p className="line-clamp-2 text-sm">{session.topic}</p><p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{session.subject}</p></div>
                    <div><p className="text-sm"><span className="font-semibold">{formatMinutes(session.minutes)}</span>{span !== null ? <span className="text-muted-foreground"> de {formatMinutes(span)}</span> : null}</p>{span !== null ? <><Progress value={percent} className="mt-2 h-1.5" aria-label={`${percent}% do intervalo estudado`} /><p className="mt-1.5 text-xs text-muted-foreground">{span > session.minutes ? `${formatMinutes(span - session.minutes)} em pausa` : "sem pausa"}{session.pauses ? ` · ${session.pauses} ${session.pauses === 1 ? "interrupção" : "interrupções"}` : ""}</p></> : null}</div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
