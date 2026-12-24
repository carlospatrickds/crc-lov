import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, Check, Clock3, Coffee, Play } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { getStudyPlan } from "@/data/plans";
import { strategyHtml } from "@/data/strategy";
import { useStudy } from "@/lib/study-store";
import type { StudyProfile } from "@/lib/study-types";
import { cn } from "@/lib/utils";

const profiles: { id: StudyProfile; label: string }[] = [
  { id: "adm", label: "Analista / Administrador" },
  { id: "ass", label: "Assistente" },
  { id: "con", label: "Contador" },
];
const weekdays = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export const Route = createFileRoute("/plano")({
  head: () => ({ meta: [
    { title: "Plano de estudos · CRC-PE" },
    { name: "description", content: "Plano em três fases para UFPE e CRC-PE, rodízio semanal e estratégias operacionais para TDAH." },
    { property: "og:title", content: "Plano de estudos · CRC-PE" },
    { property: "og:description", content: "Um plano para orientar, não para virar dívida." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: PlanPage,
});

function PlanPage() {
  const { state, setProfile } = useStudy();
  const plan = getStudyPlan(state.profile);
  return (
    <div>
      <PageHeader eyebrow="Direção, não cobrança" title="Um plano que cabe na vida real." description="Consulte a próxima fase e o foco de cada dia. Se algo sair do previsto, ajuste a semana seguinte em vez de acumular horas como dívida." action={<Button asChild className="rounded-xl"><Link to="/foco"><Play />Fazer um bloco</Link></Button>} />
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Perfil do plano">{profiles.map((profile) => <button key={profile.id} type="button" onClick={() => setProfile(profile.id)} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold", state.profile === profile.id ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent")} aria-pressed={state.profile === profile.id}>{profile.label}</button>)}</div>

      <div className="grid gap-4 lg:grid-cols-3">
        {plan.phases.map((phase, index) => <article key={phase.title} className={cn("rounded-[22px] border bg-card p-5", index === 0 && "border-primary/40")}><div className="flex items-center justify-between gap-3"><span className={cn("grid size-8 place-items-center rounded-full text-sm font-bold", index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{index + 1}</span><span className="text-[11px] font-medium text-muted-foreground">{phase.date}</span></div><h2 className="mt-4 font-serif text-xl leading-tight font-semibold">{phase.title}</h2><p className="mt-2 text-xs font-semibold text-primary">{phase.split}</p><p className="mt-1 text-xs text-muted-foreground">{phase.focus}</p><ul className="mt-4 space-y-3">{phase.tasks.map((task) => <li key={task} className="flex gap-2 text-sm leading-relaxed text-muted-foreground"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{task}</li>)}</ul></article>)}
      </div>

      <section className="mt-7 grid gap-6 rounded-[22px] border bg-card p-5 sm:p-7 lg:grid-cols-[1.25fr_.75fr]">
        <div><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><CalendarCheck className="size-5" /></span><div><h2 className="font-serif text-2xl font-semibold">Rodízio da semana</h2><p className="text-xs text-muted-foreground">Referência de 2h30 por dia · adapte à sua realidade</p></div></div><div className="mt-5 divide-y">{plan.weekly.map((focus, index) => <div key={focus} className="flex items-start gap-4 py-3 text-sm"><span className="w-16 shrink-0 font-semibold">{weekdays[index]}</span><span className="text-muted-foreground">{focus}</span></div>)}</div></div>
        <div className="rounded-2xl bg-secondary p-5"><Clock3 className="size-5 text-primary" /><h3 className="mt-3 font-serif text-xl font-semibold">Um dia possível</h3><ol className="mt-4 space-y-2 text-sm text-muted-foreground"><li><b className="text-foreground">10 min</b> · revisar erros</li><li><b className="text-foreground">25 min</b> · questões sem consulta</li><li><b className="text-foreground">5 min</b> · pausa</li><li><b className="text-foreground">25 min</b> · segundo bloco</li><li><b className="text-foreground">5 min</b> · pausa</li><li><b className="text-foreground">25 min</b> · aula direcionada</li><li><b className="text-foreground">25 min</b> · refazer erros</li><li><b className="text-foreground">10 min</b> · registrar o próximo passo</li></ol><div className="mt-5 flex gap-2 border-t pt-4 text-xs leading-relaxed text-muted-foreground"><Coffee className="mt-0.5 size-4 shrink-0" />Domingo é descanso ou respiro. Não é dia de pagar dívida.</div></div>
      </section>

      <section className="mt-7 rounded-[22px] border bg-card p-5 sm:p-7"><div className="legacy-content strategy-content" dangerouslySetInnerHTML={{ __html: strategyHtml }} /></section>
    </div>
  );
}
