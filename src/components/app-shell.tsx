import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, BookOpen, CalendarRange, CircleCheckBig, Clock3, Home, ListChecks, Play, Target } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { PROFILE_EXAM, THEME_STORAGE_KEY, type ExamId, type StudyTopic } from "@/lib/study-types";
import { EXAM_SUCCESSOR, isExamOpen } from "@/lib/exam-calendar";
import { elapsedForTimer, getCurrentTopic, sessionFromTimer } from "@/lib/study-utils";
import { cn } from "@/lib/utils";

const topics = topicSets.topics as StudyTopic[];

const navigation = [
  { to: "/", label: "Hoje", icon: Home },
  { to: "/topicos", label: "Tópicos", icon: ListChecks },
  { to: "/biblioteca", label: "Biblioteca", icon: BookOpen },
  { to: "/quadrix", label: "Quadrix", icon: Target },
  { to: "/plano", label: "Plano", icon: CalendarRange },
  { to: "/horas", label: "Horas", icon: Clock3 },
  { to: "/progresso", label: "Progresso", icon: BarChart3 },
] as const;

function Brand() {
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="CRC-PE · página inicial">
      <span className="grid size-10 place-items-center rounded-[14px] bg-primary text-primary-foreground shadow-sm transition-transform group-hover:-rotate-3">
        <CircleCheckBig className="size-5" strokeWidth={2.2} />
      </span>
      <span>
        <span className="block font-serif text-[26px] leading-none font-semibold tracking-tight">CRC-PE</span>
        <span className="mt-1 block text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Painel de estudos</span>
      </span>
    </Link>
  );
}

function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t bg-background px-1 py-2 lg:hidden" aria-label="Navegação principal móvel">
      {navigation.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: to === "/" }}
          className="flex min-w-[51px] flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-medium text-muted-foreground"
          activeProps={{ className: "bg-primary/10 text-primary" }}
        >
          <Icon className="size-[18px]" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** No dia da prova a trilha some: guarda o tempo de um bloco aberto nela e passa para a trilha seguinte. */
function useEndedExams() {
  const { state, hydrated, setPreferredExam, setTimer, addSession } = useStudy();
  const { timer, preferredExam } = state;
  useEffect(() => {
    if (!hydrated) return;
    const topic = timer ? topics.find((item) => item.id === timer.topicId) : undefined;
    if (timer && topic && !isExamOpen(topic.exam)) {
      if (elapsedForTimer(timer) >= 60) addSession(sessionFromTimer(timer, topic));
      setTimer(null);
    }
    if (!isExamOpen(preferredExam)) setPreferredExam(EXAM_SUCCESSOR[preferredExam] ?? "CRC");
  }, [hydrated, timer, preferredExam, addSession, setPreferredExam, setTimer]);
}

/** Aplica a cor da trilha em todo o site: a do bloco atual ou, em Tópicos e Plano, a do cargo que está na tela. */
function useExamColor() {
  const { state, hydrated } = useStudy();
  const page = useRouterState({ select: (router) => router.matches.at(-1)?.routeId });
  // Em Tópicos, o cargo pode vir do endereço (?exam=…), que a própria rota já valida.
  const viewed = useRouterState({ select: (router) => (router.matches.at(-1)?.search as { exam?: ExamId } | undefined)?.exam });
  const exam = page === "/topicos" ? (viewed && isExamOpen(viewed) ? viewed : state.preferredExam) : page === "/plano" ? PROFILE_EXAM[state.profile] : getCurrentTopic(topics, state)?.exam ?? state.preferredExam;
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset["exam"] = exam;
    try { window.localStorage.setItem(THEME_STORAGE_KEY, exam); } catch { /* sem armazenamento: a cor só demora a aparecer */ }
  }, [exam, hydrated]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const focusPage = useRouterState({ select: (state) => state.matches.some((match) => match.routeId === "/foco") });
  useEndedExams();
  useExamColor();
  if (focusPage) return <div className="bg-[var(--focus-background)] pb-20 lg:pb-0">{children}<MobileNav /></div>;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[238px] flex-col border-r bg-sidebar px-5 py-7 lg:flex">
        <div className="px-2"><Brand /></div>
        <nav className="mt-10 space-y-1" aria-label="Navegação principal">
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary" }}
            >
              <Icon className="size-[18px]" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border bg-card p-4">
          <div className="mb-2 grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Play className="size-3.5 fill-current" /></div>
          <p className="text-sm font-semibold">Só este bloco.</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">O restante pode esperar alguns minutos.</p>
          <Button asChild className="mt-3 w-full rounded-xl" size="sm"><Link to="/foco">Entrar no foco</Link></Button>
        </div>
        <p className="mt-5 px-2 text-[11px] leading-relaxed text-muted-foreground">Seu progresso fica salvo neste navegador e pode ser exportado.</p>
      </aside>

      <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b bg-background/95 px-5 backdrop-blur lg:hidden">
        <Brand />
        <Button asChild size="sm" className="rounded-full"><Link to="/foco"><Play className="size-3.5" />Foco</Link></Button>
      </header>

      <main className="min-h-screen overflow-x-clip pb-28 lg:pb-12 lg:pl-[238px]">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-7 sm:px-8 sm:py-10 lg:px-10">{children}</div>
      </main>

      <MobileNav />
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action, className }: { eyebrow?: string; title: string; description: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-3xl">
        {eyebrow ? <p className="mb-2 text-xs font-bold tracking-[0.13em] text-primary uppercase">{eyebrow}</p> : null}
        <h1 className="font-serif text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-[38px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
