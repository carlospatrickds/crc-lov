import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Brain, CalendarDays, Check, ChevronRight, Clock3, ListChecks, Play, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { BackupPanel } from "@/components/backup-panel";
import { StudyLog } from "@/components/study-log";
import { TopicSearch } from "@/components/topic-search";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { EXAM_LABELS, type ExamId, type StudyTopic } from "@/lib/study-types";
import { elapsedForTimer, formatMinutes, getNextTopic, getTopicProgress, localDateString } from "@/lib/study-utils";

const topics = topicSets.topics as StudyTopic[];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CRC-PE · Seu próximo passo nos estudos" },
      { name: "description", content: "Um painel calmo para estudar para UFPE e CRC-PE com foco, tópicos, legislação e questões." },
      { property: "og:title", content: "CRC-PE · Seu próximo passo nos estudos" },
      { property: "og:description", content: "Menos distrações, sessões curtas e todo o conteúdo dos seus editais em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { state, hydrated, setPreferredExam, setSelectedTopic } = useStudy();
  const timerTopic = state.timer ? topics.find((topic) => topic.id === state.timer?.topicId) : undefined;
  const nextTopic = timerTopic ?? getNextTopic(topics, state);
  const progress = getTopicProgress(topics.filter((topic) => topic.exam === state.preferredExam), state.done);
  const totalMinutes = state.sessions.reduce((sum, session) => sum + session.minutes, 0);
  const today = localDateString();
  const todayMinutes = state.sessions.filter((session) => session.date === today).reduce((sum, session) => sum + session.minutes, 0);
  const activeElapsed = state.timer ? elapsedForTimer(state.timer) : 0;

  function chooseTopic(topic: StudyTopic) {
    setSelectedTopic(topic.id);
    if (state.timer) toast.info("Escolhido para o próximo bloco. O bloco em andamento continua o mesmo.");
    else toast.success("Bloco alterado.");
  }

  return (
    <div>
      <PageHeader
        eyebrow={!hydrated ? "Hoje" : new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).format(new Date())}
        title="Um passo de cada vez."
        description="Você não precisa resolver o edital inteiro agora. Escolha um bloco pequeno e deixe o resto para depois."
        action={<div className="hidden items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs text-muted-foreground sm:flex"><span className="size-2 rounded-full bg-primary" />Progresso salvo neste navegador</div>}
      />

      {state.timer ? (
        <Link to="/foco" className="group mb-5 flex items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 transition-colors hover:bg-primary/10">
          <div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><RotateCcw className="size-4" /></span><div className="min-w-0"><p className="text-sm font-semibold">Há um bloco esperando por você</p><p className="truncate text-xs text-muted-foreground">{formatMinutes(Math.floor(activeElapsed / 60))} percorridos · retome sem começar de novo</p></div></div>
          <ChevronRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
        </Link>
      ) : null}

      <TopicSearch className="mb-5" onSelect={chooseTopic} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.8fr)]">
        <section className="relative overflow-hidden rounded-[26px] bg-primary p-6 text-primary-foreground sm:p-8" aria-labelledby="next-step-title">
          <div className="pointer-events-none absolute -top-28 -right-20 size-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -top-16 -right-8 size-52 rounded-full border border-white/10" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-[0.12em] uppercase"><Sparkles className="size-3.5" />{state.timer ? "Bloco em andamento" : state.selectedTopicId === nextTopic?.id ? "Você escolheu" : "Seu próximo passo"}</span>
              <span className="inline-flex items-center gap-1.5 text-xs text-primary-foreground/75"><Clock3 className="size-3.5" />{state.preferredDuration} minutos</span>
            </div>
            {nextTopic ? (
              <div className="mt-9 max-w-2xl">
                <p className="text-sm font-medium text-primary-foreground/70">{nextTopic.section}</p>
                <h2 id="next-step-title" className="mt-2 font-serif text-[30px] leading-[1.15] font-semibold text-balance sm:text-[38px]">{nextTopic.title}</h2>
                <p className="mt-4 text-sm text-primary-foreground/70">{nextTopic.examLabel}</p>
              </div>
            ) : <h2 id="next-step-title" className="mt-9 font-serif text-3xl">Todos os tópicos foram estudados.</h2>}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 rounded-xl bg-background px-5 text-foreground shadow-none hover:bg-background/90"><Link to="/foco"><Play className="size-4 fill-current" />{state.timer ? "Retomar meu bloco" : "Começar este bloco"}</Link></Button>
              <Button asChild variant="ghost" className="h-12 rounded-xl text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"><Link to="/topicos">Escolher outro<ArrowRight /></Link></Button>
            </div>
          </div>
        </section>

        <section className="rounded-[26px] border bg-card p-6" aria-labelledby="rhythm-title">
          <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Seu ritmo</p><h2 id="rhythm-title" className="mt-1 font-serif text-2xl font-semibold">Sem cobrança.</h2></div><span className="grid size-10 place-items-center rounded-full bg-secondary text-secondary-foreground"><Brain className="size-5" /></span></div>
          <div className="mt-7 flex items-end justify-between"><span className="text-sm text-muted-foreground">{EXAM_LABELS[state.preferredExam]}</span><span className="font-serif text-3xl font-semibold">{progress.percent}%</span></div>
          <Progress value={progress.percent} className="mt-3 h-2" aria-label={`${progress.percent}% dos tópicos concluídos`} />
          <p className="mt-2 text-xs text-muted-foreground">{progress.completed} de {progress.total} tópicos estudados</p>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t pt-5"><div><p className="font-serif text-2xl font-semibold">{formatMinutes(todayMinutes)}</p><p className="mt-1 text-xs text-muted-foreground">registrados hoje</p></div><div><p className="font-serif text-2xl font-semibold">{formatMinutes(totalMinutes)}</p><p className="mt-1 text-xs text-muted-foreground">no histórico</p></div></div>
          <div className="mt-5"><Select value={state.preferredExam} onValueChange={(value) => setPreferredExam(value as ExamId)}><SelectTrigger className="rounded-xl" aria-label="Concurso prioritário"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(EXAM_LABELS).map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent></Select></div>
        </section>
      </div>

      {hydrated ? <StudyLog topic={nextTopic} /> : null}

      <div className="mt-8 flex items-center justify-between"><h2 className="font-serif text-2xl font-semibold">Atalhos úteis</h2><p className="hidden text-xs text-muted-foreground sm:block">Escolha só se for útil agora.</p></div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Link to="/biblioteca" className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40">
          <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[var(--soft-blue)] text-[var(--soft-blue-foreground)]"><BookOpen className="size-5" /></span><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></div>
          <h3 className="mt-5 font-semibold">Ler uma legislação</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Abra o PDF, marque a leitura e pratique com 10 questões.</p>
        </Link>
        <Link to="/topicos" search={{ pending: true }} className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40">
          <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[var(--soft-ochre)] text-[var(--soft-ochre-foreground)]"><ListChecks className="size-5" /></span><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></div>
          <h3 className="mt-5 font-semibold">Encontrar um tópico</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Busque no edital, filtre pendentes e organize seus links.</p>
        </Link>
        <Link to="/plano" className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40">
          <div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[var(--soft-lilac)] text-[var(--soft-lilac-foreground)]"><CalendarDays className="size-5" /></span><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></div>
          <h3 className="mt-5 font-semibold">Olhar o plano da semana</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Consulte a distribuição sem transformar o plano em dívida.</p>
        </Link>
      </div>

      <section className="mt-8 flex flex-col gap-4 rounded-2xl border border-dashed p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Check className="size-4" /></span><div><p className="text-sm font-semibold">Terminar um bloco já conta.</p><p className="mt-1 text-sm text-muted-foreground">Não transforme um dia difícil em uma maratona para o dia seguinte.</p></div></div>
        <Button asChild variant="outline" className="shrink-0 rounded-xl"><Link to="/progresso">Ver minha evolução</Link></Button>
      </section>

      <div className="mt-8"><BackupPanel /></div>
    </div>
  );
}
