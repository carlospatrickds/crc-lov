import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Check, Clock3 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStudy } from "@/lib/study-store";
import type { StudyTopic } from "@/lib/study-types";
import { formatMinutes, localDateString, localDateTimeString, manualWindow } from "@/lib/study-utils";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "clara_registro_em_andamento";
const MAX_SPAN = 12 * 60;

function readDraft(today: string): { start: string; end: string } {
  try {
    const draft = JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? "null") as { date?: string; start?: string; end?: string } | null;
    if (draft?.date === today) return { start: String(draft.start ?? ""), end: String(draft.end ?? "") };
  } catch { /* rascunho ilegível: começa vazio */ }
  return { start: "", end: "" };
}

function saveDraft(date: string, start: string, end: string) {
  try {
    if (start || end) window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ date, start, end }));
    else window.localStorage.removeItem(DRAFT_KEY);
  } catch { /* sem armazenamento: o rascunho vale só nesta tela */ }
}

/** Renderize somente depois de hydrated: usa a data, a hora e o armazenamento do aparelho. */
export function StudyLog({ topic }: { topic: StudyTopic | undefined }) {
  const { state, addSession } = useStudy();
  const today = localDateString();
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [times, setTimes] = useState(() => readDraft(today));
  const [net, setNet] = useState("");

  const minutesByDay = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const session of state.sessions) totals[session.date] = (totals[session.date] ?? 0) + session.minutes;
    return totals;
  }, [state.sessions]);

  const first = new Date(`${month}-01T12:00:00`);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  const interval = manualWindow(date, times.start, times.end);

  function changeMonth(step: number) {
    const next = new Date(first);
    next.setMonth(next.getMonth() + step);
    setMonth(localDateString(next).slice(0, 7));
  }

  function changeTime(field: "start" | "end", value: string) {
    const next = { ...times, [field]: value };
    setTimes(next);
    saveDraft(today, next.start, next.end);
  }

  function register() {
    if (!topic) { toast.error("Escolha um tópico na busca antes de registrar."); return; }
    if (!times.start || !times.end) { toast.error("Informe a hora de início e a hora de fim."); return; }
    if (!interval) { toast.error("O fim precisa ser diferente do início."); return; }
    if (interval.span > MAX_SPAN) { toast.error("Esse intervalo passa de 12 horas. Confira o início e o fim."); return; }
    if (interval.endedAt > localDateTimeString()) { toast.error("Esse horário ainda não chegou. Confira o dia e a hora de fim."); return; }
    const minutes = net.trim() ? Number(net) : interval.span;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > interval.span) { toast.error(`O tempo líquido precisa ficar entre 1 e ${interval.span} minutos.`); return; }
    addSession({ date, exam: topic.examLabel, subject: topic.section, topic: topic.title, minutes, questions: 0, correct: 0, focus: "Não informado", notes: "", source: "manual", startedAt: interval.startedAt, endedAt: interval.endedAt });
    setTimes({ start: "", end: "" });
    saveDraft(today, "", "");
    setNet("");
    toast.success(`${formatMinutes(minutes)} de estudo registrados.`);
  }

  return (
    <section className="mt-5 grid grid-cols-1 gap-6 rounded-[26px] border bg-card p-5 sm:p-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-8" aria-labelledby="log-title">
      <div>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon-sm" aria-label="Mês anterior" onClick={() => changeMonth(-1)}><ChevronLeft /></Button>
          <p className="text-sm font-semibold first-letter:uppercase" aria-live="polite">{first.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p>
          <Button variant="ghost" size="icon-sm" aria-label="Próximo mês" disabled={month >= today.slice(0, 7)} onClick={() => changeMonth(1)}><ChevronRight /></Button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground" aria-hidden="true">{["D", "S", "T", "Q", "Q", "S", "S"].map((label, index) => <span key={index}>{label}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            const minutes = minutesByDay[day] ?? 0;
            return (
              <button
                key={day}
                type="button"
                disabled={day > today}
                onClick={() => setDate(day)}
                aria-pressed={day === date}
                aria-current={day === today ? "date" : undefined}
                aria-label={`${new Date(`${day}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}${minutes ? `, ${formatMinutes(minutes)} estudados` : ""}`}
                style={index === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined}
                className={cn("relative h-10 rounded-lg text-sm transition-colors disabled:opacity-35", day === date ? "bg-primary font-semibold text-primary-foreground" : "enabled:hover:bg-accent", day === today && day !== date && "font-semibold text-primary ring-1 ring-primary/50")}
              >
                {index + 1}
                {minutes ? <span className={cn("absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full", day === date ? "bg-primary-foreground" : "bg-primary")} /> : null}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">O ponto marca os dias com estudo registrado.</p>
      </div>

      <div>
        <h2 id="log-title" className="font-serif text-2xl font-semibold">Registrar horário de estudo</h2>
        <p className="mt-1 text-sm text-muted-foreground">Para quando você estudou sem o cronômetro. Os blocos do modo de foco já entram sozinhos.</p>
        <p className="mt-4 text-sm font-semibold">{new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}{date === today ? " (hoje)" : ""}</p>
        {topic ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{topic.title}</p> : null}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {([["start", "Início"], ["end", "Fim"]] as const).map(([field, label]) => (
            <div key={field} className="space-y-2">
              <div className="flex items-center justify-between"><Label htmlFor={`log-${field}`}>{label}</Label><button type="button" className="text-xs font-semibold text-primary underline-offset-4 hover:underline" aria-label={`Usar a hora atual em ${label}`} onClick={() => changeTime(field, localDateTimeString().slice(11, 16))}>Agora</button></div>
              <Input id={`log-${field}`} type="time" className="h-11 rounded-xl" value={times[field]} onChange={(event) => changeTime(field, event.target.value)} />
            </div>
          ))}
          <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="log-net">Minutos líquidos</Label></div><Input id="log-net" type="number" inputMode="numeric" min="1" className="h-11 rounded-xl" value={net} onChange={(event) => setNet(event.target.value)} placeholder={interval ? String(interval.span) : "sem as pausas"} /></div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{interval && interval.span <= MAX_SPAN ? `Intervalo de ${formatMinutes(interval.span)}${times.end < times.start ? ", terminando no dia seguinte" : ""}. Se fez pausas, informe só os minutos estudados.` : "Exemplo: das 10:00 às 11:00, com 25 minutos líquidos."}</p>
        <div className="mt-5 flex flex-wrap gap-3"><Button className="h-11 rounded-xl" onClick={register}><Check />Registrar</Button><Button asChild variant="ghost" className="h-11 rounded-xl"><Link to="/horas"><Clock3 />Ver minhas horas</Link></Button></div>
      </div>
    </section>
  );
}
