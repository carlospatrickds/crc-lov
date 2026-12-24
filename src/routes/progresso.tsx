import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, Brain, CheckCircle2, Clock3, Lightbulb, Plus, Trash2, Trophy } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { BackupPanel } from "@/components/backup-panel";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { WrongQuestions } from "@/components/wrong-questions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { openExams, openTopics } from "@/lib/exam-calendar";
import { EXAM_LABELS, type ExamId, type StudyTopic } from "@/lib/study-types";
import { formatMinutes, getTopicProgress, localDateString } from "@/lib/study-utils";

const topics = topicSets.topics as StudyTopic[];
const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const Route = createFileRoute("/progresso")({
  head: () => ({ meta: [
    { title: "Meu progresso · CRC-PE" },
    { name: "description", content: "Acompanhe sessões, tópicos, questões e concentração, e exporte seu histórico ou backup completo." },
    { property: "og:title", content: "Meu progresso · CRC-PE" },
    { property: "og:description", content: "Veja o caminho percorrido sem transformar números em cobrança." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ProgressPage,
});

function ProgressPage() {
  const { state, addSession, removeSession, removeDistraction } = useStudy();
  const [formOpen, setFormOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [date, setDate] = useState(localDateString());
  const [exam, setExam] = useState<ExamId>(state.preferredExam);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [minutes, setMinutes] = useState("25");
  const [questions, setQuestions] = useState("0");
  const [correct, setCorrect] = useState("0");
  const [focus, setFocus] = useState("Médio");
  const [notes, setNotes] = useState("");
  const totalMinutes = state.sessions.reduce((sum, session) => sum + session.minutes, 0);
  const totalQuestions = state.sessions.reduce((sum, session) => sum + session.questions, 0);
  const totalCorrect = state.sessions.reduce((sum, session) => sum + session.correct, 0);
  const accuracy = totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const progress = getTopicProgress(openTopics(topics), state.done);

  const week = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const key = localDateString(day);
    return { key, label: weekDays[day.getDay()] ?? "", minutes: state.sessions.filter((session) => session.date === key).reduce((sum, session) => sum + session.minutes, 0) };
  }), [state.sessions]);
  const maxWeekMinutes = Math.max(30, ...week.map((day) => day.minutes));

  function submitSession() {
    const duration = Number(minutes);
    const questionCount = Number(questions);
    const correctCount = Number(correct);
    if (!subject.trim() || !topic.trim()) { toast.error("Informe a disciplina e o tópico."); return; }
    if (!Number.isFinite(duration) || duration < 1) { toast.error("A duração precisa ser de pelo menos 1 minuto."); return; }
    if (!Number.isFinite(questionCount) || !Number.isFinite(correctCount) || questionCount < 0 || correctCount < 0 || correctCount > questionCount) { toast.error("Confira a quantidade de questões e acertos."); return; }
    addSession({ date, exam: EXAM_LABELS[exam], subject: subject.trim(), minutes: Math.round(duration), topic: topic.trim(), questions: Math.round(questionCount), correct: Math.round(correctCount), focus, notes: notes.trim(), source: "manual" });
    setSubject(""); setTopic(""); setNotes(""); setQuestions("0"); setCorrect("0"); setFormOpen(false);
    toast.success("Sessão adicionada ao histórico.");
  }

  return (
    <div>
      <PageHeader eyebrow="O caminho percorrido" title="Progresso sem pressão." description="Use os números para perceber padrões e escolher o próximo passo — não para medir seu valor nem criar culpa." action={<Dialog open={formOpen} onOpenChange={setFormOpen}><DialogTrigger asChild><Button className="rounded-xl"><Plus />Registrar sessão</Button></DialogTrigger><DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-2xl"><DialogHeader><DialogTitle className="font-serif text-2xl">Registrar uma sessão</DialogTitle><DialogDescription>Inclua algo feito fora do modo de foco ou complemente seu histórico.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="session-date">Data</Label><Input id="session-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div><div className="space-y-2"><Label>Concurso</Label><Select value={exam} onValueChange={(value) => setExam(value as ExamId)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{openExams().map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="session-subject">Disciplina</Label><Input id="session-subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Ex.: Administração" /></div><div className="space-y-2"><Label htmlFor="session-topic">Tópico</Label><Input id="session-topic" value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Ex.: Gestão de processos" /></div><div className="space-y-2"><Label htmlFor="session-minutes">Duração em minutos</Label><Input id="session-minutes" type="number" min="1" value={minutes} onChange={(event) => setMinutes(event.target.value)} /></div><div className="space-y-2"><Label>Nível de foco</Label><Select value={focus} onValueChange={setFocus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Baixa", "Médio", "Alta"].map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="session-questions">Questões</Label><Input id="session-questions" type="number" min="0" value={questions} onChange={(event) => setQuestions(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="session-correct">Acertos</Label><Input id="session-correct" type="number" min="0" value={correct} onChange={(event) => setCorrect(event.target.value)} /></div><div className="space-y-2 sm:col-span-2"><Label htmlFor="session-notes">Observações <span className="font-normal text-muted-foreground">(opcional)</span></Label><Textarea id="session-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="O que ajudou ou atrapalhou? Qual é o próximo passo?" /></div></div><div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancelar</Button><Button onClick={submitSession}>Salvar sessão</Button></div></DialogContent></Dialog>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Tempo registrado", value: formatMinutes(totalMinutes), icon: Clock3 }, { label: "Tópicos estudados", value: `${progress.completed}/${progress.total}`, icon: CheckCircle2 }, { label: "Questões registradas", value: String(totalQuestions), icon: BarChart3 }, { label: "Aproveitamento", value: `${accuracy}%`, icon: Trophy }].map(({ label, value, icon: Icon }) => <article key={label} className="rounded-2xl border bg-card p-5"><div className="flex items-center justify-between"><p className="text-xs font-medium text-muted-foreground">{label}</p><Icon className="size-4 text-primary" /></div><p className="mt-3 font-serif text-3xl font-semibold">{value}</p></article>)}
      </div>

      <WrongQuestions />

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-[22px] border bg-card p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="font-serif text-2xl font-semibold">Últimos 7 dias</h2><p className="mt-1 text-xs text-muted-foreground">Minutos registrados por dia</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">{formatMinutes(week.reduce((sum, day) => sum + day.minutes, 0))}</span></div><div className="mt-7 grid h-48 grid-cols-7 items-end gap-2 sm:gap-4">{week.map((day) => <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2"><span className="text-[10px] text-muted-foreground">{day.minutes ? day.minutes : ""}</span><div className="flex h-full w-full max-w-10 items-end rounded-full bg-muted/70"><div className="w-full rounded-full bg-primary transition-[height]" style={{ height: `${Math.max(day.minutes ? 6 : 0, (day.minutes / maxWeekMinutes) * 100)}%` }} /></div><span className="text-xs text-muted-foreground">{day.label}</span></div>)}</div></section>
        <section className="rounded-[22px] border bg-card p-5 sm:p-6"><h2 className="font-serif text-2xl font-semibold">Por trilha</h2><p className="mt-1 text-xs text-muted-foreground">Tópicos marcados como estudados</p><div className="mt-5 space-y-4">{openExams().map(([id, label]) => { const item = getTopicProgress(topics.filter((topicItem) => topicItem.exam === id), state.done); return <div key={id}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate font-medium">{label}</span><span className="shrink-0 text-muted-foreground">{item.completed}/{item.total}</span></div><Progress value={item.percent} className="h-2" /></div>; })}</div></section>
      </div>

      <section className="mt-7 rounded-[22px] border bg-card p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><h2 className="font-serif text-2xl font-semibold">Histórico</h2><p className="mt-1 text-xs text-muted-foreground">Sessões manuais e blocos concluídos no foco</p></div><span className="text-xs text-muted-foreground">{state.sessions.length} registros</span></div><div className="mt-5 space-y-3">{state.sessions.length === 0 ? <div className="rounded-xl border border-dashed p-8 text-center"><Brain className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">Seu primeiro registro aparece aqui.</p><p className="mt-1 text-sm text-muted-foreground">Conclua um bloco no foco ou adicione uma sessão manualmente.</p></div> : [...state.sessions].reverse().slice(0, showAll ? undefined : 8).map((session) => <article key={session.id} className="flex items-start gap-3 rounded-xl border p-4"><span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><CheckCircle2 className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-sm font-semibold">{session.subject}</p><span className="text-xs text-muted-foreground">· {new Date(`${session.date}T12:00:00`).toLocaleDateString("pt-BR")}</span></div><p className="mt-1 text-sm text-muted-foreground">{session.topic}</p><p className="mt-2 text-xs text-muted-foreground">{session.minutes} min · {session.questions} questões ({session.correct} acertos) · foco {session.focus}</p>{session.notes ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{session.notes}</p> : null}</div><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground" aria-label={`Excluir sessão de ${session.subject}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir esta sessão?</AlertDialogTitle><AlertDialogDescription>O registro será removido do histórico e dos gráficos.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => removeSession(session.id)}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></article>)}</div>{state.sessions.length > 8 ? <Button variant="ghost" className="mt-3 w-full" onClick={() => setShowAll((value) => !value)}>{showAll ? "Mostrar menos" : `Ver todos os ${state.sessions.length} registros`}</Button> : null}</section>

      {state.distractions.length ? <section className="mt-7 rounded-[22px] border bg-card p-5 sm:p-6"><div className="flex items-center gap-3"><Lightbulb className="size-5 text-primary" /><div><h2 className="font-serif text-2xl font-semibold">Pensamentos guardados para depois</h2><p className="mt-1 text-xs text-muted-foreground">Revise quando fizer sentido e apague o que já resolveu.</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{[...state.distractions].reverse().map((note) => <div key={note.id} className="flex items-start gap-3 rounded-xl bg-muted/50 p-4"><p className="flex-1 text-sm leading-relaxed">{note.text}</p><Button variant="ghost" size="icon-sm" aria-label="Excluir pensamento" onClick={() => removeDistraction(note.id)}><Trash2 /></Button></div>)}</div></section> : null}

      <div className="mt-7"><BackupPanel /></div>
    </div>
  );
}
