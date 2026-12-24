import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CirclePause, CirclePlay, Coffee, Lightbulb, ListChecks, RotateCcw, Square, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { EXAM_LABELS, type ExamId, type StudyTopic } from "@/lib/study-types";
import { elapsedForTimer, formatTimer, getNextTopic, localDateString, remainingForTimer, timerWindow } from "@/lib/study-utils";
import { cn } from "@/lib/utils";
import { TopicSearch } from "@/components/topic-search";

const topics = topicSets.topics as StudyTopic[];

export const Route = createFileRoute("/foco")({
  head: () => ({
    meta: [
      { title: "Modo de foco · CRC-PE" },
      { name: "description", content: "Uma tela tranquila para concluir um bloco de estudos por vez, com pausa e retomada." },
      { property: "og:title", content: "Modo de foco · CRC-PE" },
      { property: "og:description", content: "Somente sua atividade, um cronômetro e espaço para guardar distrações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FocusPage,
});

function FocusPage() {
  const { state, hydrated, setPreferredExam, setSelectedTopic, setPreferredDuration, setTimer, addDistraction, addSession, setDone } = useStudy();
  const navigate = useNavigate();
  const suggested = getNextTopic(topics, state);
  const [selectedExam, setSelectedExam] = useState<ExamId>(suggested?.exam ?? state.preferredExam);
  const [selectedTopicId, setSelectedTopicId] = useState(suggested?.id ?? "");
  const [now, setNow] = useState(Date.now());
  const [distraction, setDistraction] = useState("");
  const [finishOpen, setFinishOpen] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [markDone, setMarkDone] = useState(false);
  const [questions, setQuestions] = useState("0");
  const [correct, setCorrect] = useState("0");
  const [focusLevel, setFocusLevel] = useState("Médio");
  const completedRef = useRef(false);
  const timer = state.timer;
  const topic = timer ? topics.find((item) => item.id === timer.topicId) : topics.find((item) => item.id === selectedTopicId);
  const examTopics = useMemo(() => topics.filter((item) => item.exam === selectedExam && (!state.done[item.id] || item.id === selectedTopicId)), [selectedExam, selectedTopicId, state.done]);

  useEffect(() => {
    if (!hydrated || timer) return;
    const next = getNextTopic(topics, state);
    setSelectedExam(next?.exam ?? state.preferredExam);
    setSelectedTopicId(next?.id ?? "");
  }, [hydrated]); // apenas na restauração da sessão

  useEffect(() => {
    if (!timer?.running) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [timer?.running]);

  const elapsed = timer ? elapsedForTimer(timer, now) : 0;
  const remaining = timer ? remainingForTimer(timer, now) : 0;

  useEffect(() => {
    if (!timer) return;
    document.title = `${formatTimer(remaining)} · ${timer.running ? "em foco" : "em pausa"} · CRC-PE`;
    return () => { document.title = "CRC-PE · Seu próximo passo nos estudos"; };
  }, [remaining, timer?.running]);

  useEffect(() => {
    if (!timer || remaining > 0 || completedRef.current) return;
    completedRef.current = true;
    setTimer({ ...timer, elapsedSeconds: timer.totalSeconds, startedAt: null, running: false, ...(timer.startedAt ? { lastActiveAt: timer.startedAt + (timer.totalSeconds - timer.elapsedSeconds) * 1000 } : {}) });
    setFinishOpen(true);
  }, [remaining, timer, setTimer]);

  function changeExam(exam: ExamId) {
    setSelectedExam(exam);
    setPreferredExam(exam);
    const first = topics.find((item) => item.exam === exam && !state.done[item.id]) ?? topics.find((item) => item.exam === exam);
    setSelectedTopicId(first?.id ?? "");
  }

  function chooseTopic(id: string) {
    const chosen = topics.find((item) => item.id === id);
    if (!chosen) return;
    setSelectedExam(chosen.exam);
    setSelectedTopicId(id);
    setSelectedTopic(chosen);
  }

  function start() {
    if (!selectedTopicId) return;
    completedRef.current = false;
    setTimer({ topicId: selectedTopicId, totalSeconds: state.preferredDuration * 60, elapsedSeconds: 0, startedAt: Date.now(), running: true, firstStartedAt: Date.now(), pauses: 0 });
    setNow(Date.now());
  }

  function togglePause() {
    if (!timer) return;
    if (timer.running) {
      setTimer({ ...timer, elapsedSeconds: elapsedForTimer(timer), startedAt: null, running: false, lastActiveAt: Date.now() });
    } else {
      completedRef.current = false;
      const restarting = timer.elapsedSeconds === 0;
      setTimer({ ...timer, startedAt: Date.now(), running: true, ...(restarting ? { firstStartedAt: Date.now(), pauses: 0 } : { pauses: (timer.pauses ?? 0) + 1 }) });
      setNow(Date.now());
    }
  }

  function resetTimer() {
    if (!timer) return;
    completedRef.current = false;
    setTimer({ ...timer, elapsedSeconds: 0, startedAt: null, running: false });
    setFinishOpen(false);
  }

  function saveDistraction() {
    if (!distraction.trim()) return;
    addDistraction(distraction.trim());
    setDistraction("");
    toast.success("Guardado para depois. Você pode voltar ao bloco.");
  }

  function finishSession(exitAfter = true) {
    if (!timer || !topic) return;
    const minutes = Math.max(1, Math.round(elapsedForTimer(timer) / 60));
    const questionCount = Math.max(0, Number(questions) || 0);
    const correctCount = Math.min(questionCount, Math.max(0, Number(correct) || 0));
    const window = timerWindow(timer);
    addSession({ date: window.startedAt?.slice(0, 10) ?? localDateString(), exam: topic.examLabel, subject: topic.section, minutes, topic: topic.title, questions: questionCount, correct: correctCount, focus: focusLevel, notes: "Sessão realizada no modo de foco.", source: "focus", ...window });
    if (markDone) setDone([topic.id], true);
    setTimer(null);
    setFinishOpen(false);
    setStopOpen(false);
    toast.success("Bloco registrado. Você cumpriu a parte que era possível agora.");
    if (exitAfter) void navigate({ to: "/" });
  }

  if (!hydrated) return <div className="grid min-h-dvh place-items-center bg-background text-sm text-muted-foreground">Preparando seu espaço de foco…</div>;

  return (
    <div className="min-h-dvh bg-[var(--focus-background)]">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Sair do foco</Link>
        <span className="font-serif text-2xl font-semibold">CRC-PE</span>
        <span className="w-[104px] text-right text-xs text-muted-foreground">{timer ? (timer.running ? "em andamento" : "em pausa") : "preparar"}</span>
      </header>

      {!timer ? (
        <main className="mx-auto max-w-3xl px-5 pt-8 pb-16 sm:pt-14">
          <div className="text-center"><p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">Prepare um único bloco</p><h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-balance sm:text-5xl">O que cabe no seu agora?</h1><p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">Escolha uma atividade e um tempo possível. Ao começar, o restante sai da frente.</p></div>
          <section className="mt-9 rounded-[26px] border bg-card p-5 shadow-sm sm:p-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Concurso / trilha</Label><Select value={selectedExam} onValueChange={(value) => changeExam(value as ExamId)}><SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(EXAM_LABELS).map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label htmlFor="focus-duration">Duração</Label><div id="focus-duration" className="grid grid-cols-4 gap-2" role="group" aria-label="Duração do bloco">{[10, 15, 25, 45].map((minutes) => <button key={minutes} type="button" onClick={() => setPreferredDuration(minutes)} className={cn("h-11 rounded-xl border text-sm font-semibold transition-colors", state.preferredDuration === minutes ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")} aria-pressed={state.preferredDuration === minutes}>{minutes}<span className="ml-0.5 text-xs font-normal">min</span></button>)}</div></div>
            </div>
            <TopicSearch className="mt-5" onSelect={(item) => chooseTopic(item.id)} />
            <div className="mt-5 space-y-2"><Label>Atividade deste bloco</Label><Select value={selectedTopicId} onValueChange={chooseTopic}><SelectTrigger className="h-auto min-h-11 rounded-xl py-3 whitespace-normal"><SelectValue placeholder="Escolha um tópico" /></SelectTrigger><SelectContent>{(examTopics.length ? examTopics : topics.filter((item) => item.exam === selectedExam)).map((item) => <SelectItem key={item.id} value={item.id} className="py-2"><span className="line-clamp-2 text-left">{item.section} · {item.title}</span></SelectItem>)}</SelectContent></Select></div>
            {topic ? <div className="mt-5 rounded-xl bg-muted/60 p-4"><p className="text-xs font-semibold text-primary">{topic.section}</p><p className="mt-1 text-sm leading-relaxed font-medium">{topic.title}</p></div> : null}
            <Button size="lg" className="mt-6 h-13 w-full rounded-xl text-base" onClick={start} disabled={!selectedTopicId}><CirclePlay className="size-5" />Começar bloco de {state.preferredDuration} minutos</Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">Você poderá pausar ou encerrar antes. Não há sequência a perder.</p>
          </section>
        </main>
      ) : (
        <main className="mx-auto grid max-w-5xl gap-7 px-5 pt-3 pb-14 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:pt-10">
          <section className="rounded-[28px] border bg-card px-5 py-8 text-center shadow-sm sm:px-10 sm:py-10" aria-labelledby="focus-topic">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"><ListChecks className="size-3.5" />Apenas esta atividade</span>
            {topic ? <div className="mx-auto mt-5 max-w-xl"><p className="text-xs font-semibold text-muted-foreground">{topic.section}</p><h1 id="focus-topic" className="mt-2 font-serif text-2xl leading-snug font-semibold text-balance sm:text-3xl">{topic.title}</h1></div> : null}
            <div className="relative mx-auto mt-7 grid size-[248px] place-items-center sm:size-[280px]">
              <svg className="absolute inset-0 size-full -rotate-90" viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="128" fill="none" stroke="var(--muted)" strokeWidth="8" /><circle cx="140" cy="140" r="128" fill="none" stroke="var(--primary)" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - Math.min(100, (elapsed / timer.totalSeconds) * 100)} className="transition-[stroke-dashoffset] duration-500" /></svg>
              <div><p className="font-serif text-[68px] leading-none font-medium tracking-[-0.05em] tabular-nums sm:text-[76px]" role="timer" aria-label="Tempo restante" aria-live="off">{formatTimer(remaining)}</p><p className="mt-3 text-xs font-medium text-muted-foreground">{timer.running ? "respire e siga este bloco" : remaining === 0 ? "bloco concluído" : "pausado, sem perder o caminho"}</p></div>
            </div>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {remaining > 0 ? <Button size="lg" className="h-12 min-w-36 rounded-xl" onClick={togglePause}>{timer.running ? <><CirclePause className="size-5" />Pausar</> : <><CirclePlay className="size-5" />Continuar</>}</Button> : <Button size="lg" className="h-12 rounded-xl" onClick={() => setFinishOpen(true)}><Check className="size-5" />Registrar bloco</Button>}
              <Button variant="outline" size="lg" className="h-12 rounded-xl" onClick={resetTimer}><RotateCcw />Recomeçar</Button>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs"><button type="button" className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setFinishOpen(true)}><Check className="size-3.5" />Concluir agora</button><button type="button" className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setStopOpen(true)}><Square className="size-3" />Preciso parar</button></div>
          </section>

          <aside className="rounded-[24px] border bg-card p-5">
            <span className="grid size-9 place-items-center rounded-xl bg-[var(--soft-ochre)] text-[var(--soft-ochre-foreground)]"><Lightbulb className="size-4" /></span>
            <h2 className="mt-4 font-serif text-xl font-semibold">Veio um pensamento?</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Anote para depois em vez de trocar de tela.</p>
            <Label htmlFor="distraction" className="sr-only">Anotar uma distração</Label><Textarea id="distraction" value={distraction} onChange={(event) => setDistraction(event.target.value)} className="mt-4 min-h-28 resize-none bg-background" placeholder="Ex.: responder uma mensagem, pesquisar outro assunto…" />
            <Button variant="secondary" className="mt-3 w-full rounded-xl" onClick={saveDistraction} disabled={!distraction.trim()}>Guardar e voltar<ArrowRight /></Button>
            {state.distractions.length ? <p className="mt-3 text-center text-[11px] text-muted-foreground">{state.distractions.length} {state.distractions.length === 1 ? "pensamento guardado" : "pensamentos guardados"} para depois</p> : null}
            <div className="mt-6 border-t pt-5"><div className="flex gap-2 text-xs leading-relaxed text-muted-foreground"><Coffee className="mt-0.5 size-4 shrink-0 text-primary" /><p>Na pausa, beba água e levante. Evite abrir redes sociais: assim fica mais fácil voltar.</p></div></div>
          </aside>
        </main>
      )}

      <Dialog open={finishOpen} onOpenChange={setFinishOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle className="font-serif text-2xl">Fechar este bloco</DialogTitle><DialogDescription>Registre o que foi possível. Não precisa preencher questões se o bloco foi de leitura ou aula.</DialogDescription></DialogHeader>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="focus-questions">Questões feitas</Label><Input id="focus-questions" type="number" min="0" value={questions} onChange={(event) => setQuestions(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="focus-correct">Acertos</Label><Input id="focus-correct" type="number" min="0" max={questions} value={correct} onChange={(event) => setCorrect(event.target.value)} /></div></div>
          <div className="space-y-2"><Label>Como foi sua concentração?</Label><Select value={focusLevel} onValueChange={setFocusLevel}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Baixa", "Médio", "Alta"].map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}</SelectContent></Select></div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/60 p-3 text-sm"><Checkbox checked={markDone} onCheckedChange={(value) => setMarkDone(value === true)} className="mt-0.5" /><span>Marcar este tópico como estudado</span></label>
          <DialogFooter><Button variant="ghost" onClick={() => setFinishOpen(false)}>Voltar ao bloco</Button><Button onClick={() => finishSession(true)}>Salvar e concluir<Check /></Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={stopOpen} onOpenChange={setStopOpen}>
        <DialogContent className="rounded-2xl"><DialogHeader><DialogTitle className="font-serif text-2xl">Tudo bem parar por aqui.</DialogTitle><DialogDescription>O tempo percorrido pode ficar registrado. Se preferir, você também pode só pausar e continuar depois.</DialogDescription></DialogHeader><DialogFooter className="gap-2"><Button variant="outline" onClick={() => { setStopOpen(false); if (timer?.running) togglePause(); }}>Só pausar</Button><Button onClick={() => finishSession(true)}>Registrar e sair</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
}
