import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, ListRestart, Play, RotateCcw, X, XCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { questionSets } from "@/data/questions";
import { getLibraryItem } from "@/data/library";
import { useStudy } from "@/lib/study-store";
import { cn } from "@/lib/utils";

type Question = { id: string; q: string; options: string[]; answer: number; explain: string; ref?: string };
type QuestionSet = { title: string; questions: Question[] };
type Mode = "quick" | "full" | "mistakes";

export const Route = createFileRoute("/simulado/$norma")({
  loader: ({ params }) => {
    if (!Object.hasOwn(questionSets, params.norma)) throw notFound();
    return { norma: params.norma as keyof typeof questionSets };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? questionSets[loaderData.norma].title : "Prática de legislação";
    return { meta: [
      { title: `${title} · Questões | CRC-PE` },
      { name: "description", content: "Pratique legislação em uma sessão rápida de 10 questões ou no simulado completo de 100 questões, com comentários." },
      { property: "og:title", content: `${title} · Questões | CRC-PE` },
      { property: "og:description", content: "Responda no seu ritmo, entenda cada alternativa e refaça apenas os erros." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ] };
  },
  component: QuizPage,
});

function QuizPage() {
  const { norma } = Route.useLoaderData();
  const source = questionSets[norma] as QuestionSet;
  const item = getLibraryItem(norma);
  const { state, saveQuizResult } = useStudy();
  const [phase, setPhase] = useState<"setup" | "quiz" | "result">("setup");
  const [mode, setMode] = useState<Mode>("quick");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState<Question[]>([]);
  const question = questions[current];
  const lastResult = state.quizResults[norma];

  function start(nextMode: Mode, customQuestions?: Question[]) {
    const selectedQuestions = customQuestions ?? (nextMode === "quick"
      ? Array.from({ length: 10 }, (_, index) => source.questions[Math.floor(index * source.questions.length / 10)]).filter((item): item is Question => Boolean(item))
      : source.questions);
    setMode(nextMode);
    setQuestions(selectedQuestions);
    setCurrent(0);
    setSelected(null);
    setCorrect(0);
    setWrong([]);
    setPhase("quiz");
  }

  function answer(index: number) {
    if (selected !== null || !question) return;
    setSelected(index);
    if (index === question.answer) setCorrect((value) => value + 1);
    else setWrong((items) => [...items, question]);
  }

  function next() {
    if (selected === null) return;
    if (current < questions.length - 1) {
      setCurrent((value) => value + 1);
      setSelected(null);
      return;
    }
    const total = questions.length;
    const percent = total ? Math.round((correct / total) * 100) : 0;
    saveQuizResult(norma, { correct, total, percent, date: new Date().toISOString(), mode });
    setPhase("result");
  }

  const percent = questions.length ? Math.round((correct / questions.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6"><Button asChild variant="ghost" size="sm" className="-ml-2 rounded-lg text-muted-foreground"><Link to="/biblioteca"><ArrowLeft />Voltar à biblioteca</Link></Button></div>

      {phase === "setup" ? (
        <div>
          <div className="text-center"><span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-wide text-primary uppercase">Questões comentadas</span><h1 className="mx-auto mt-4 max-w-2xl font-serif text-3xl leading-tight font-semibold text-balance sm:text-4xl">{source.title}</h1><p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Escolha o tamanho que cabe agora. Cada resposta mostra o comentário e a referência antes de avançar.</p></div>
          {lastResult ? <div className="mx-auto mt-6 flex max-w-xl items-center justify-between rounded-xl border bg-card p-4 text-sm"><span className="text-muted-foreground">Último resultado</span><span className="font-semibold text-primary">{lastResult.correct}/{lastResult.total} · {lastResult.percent}%</span></div> : null}
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <button type="button" onClick={() => start("quick")} className="group rounded-[24px] border-2 border-primary bg-primary/5 p-6 text-left transition-transform hover:-translate-y-1">
              <span className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><Clock3 className="size-5" /></span><span className="mt-5 block font-serif text-2xl font-semibold">Sessão rápida</span><span className="mt-2 block text-sm leading-relaxed text-muted-foreground">10 questões distribuídas pelo banco. Ideal para manter o contato sem exigir uma longa sessão.</span><span className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary">Começar com 10<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
            </button>
            <button type="button" onClick={() => start("full")} className="group rounded-[24px] border bg-card p-6 text-left transition-all hover:-translate-y-1 hover:border-primary/40">
              <span className="grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground"><ListRestart className="size-5" /></span><span className="mt-5 block font-serif text-2xl font-semibold">Simulado completo</span><span className="mt-2 block text-sm leading-relaxed text-muted-foreground">As 100 questões originais, na sequência. Faça uma pausa entre blocos se precisar.</span><span className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary">Começar com 100<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
            </button>
          </div>
          <p className="mt-6 text-center text-xs text-muted-foreground">O resultado é salvo apenas ao concluir a sessão.</p>
        </div>
      ) : null}

      {phase === "quiz" && question ? (
        <section className="overflow-hidden rounded-[24px] border bg-card" aria-labelledby="question-title">
          <div className="border-b p-5 sm:p-6"><div className="flex items-center justify-between gap-4 text-xs font-medium text-muted-foreground"><span>Questão {current + 1} de {questions.length}</span><span>{correct} {correct === 1 ? "acerto" : "acertos"}</span></div><Progress value={((current + (selected !== null ? 1 : 0)) / questions.length) * 100} className="mt-3 h-2" /></div>
          <div className="p-5 sm:p-8">
            <p className="text-xs font-bold tracking-[0.12em] text-primary uppercase">{mode === "quick" ? "Sessão rápida" : mode === "full" ? "Simulado completo" : "Revisão dos erros"}</p>
            <h1 id="question-title" className="mt-3 font-serif text-xl leading-relaxed font-semibold text-balance sm:text-2xl">{question.q}</h1>
            <div className="mt-6 grid gap-3" role="group" aria-label="Alternativas">
              {question.options.map((option, index) => {
                const isCorrect = selected !== null && index === question.answer;
                const isWrong = selected === index && index !== question.answer;
                return <button key={`${question.id}-${index}`} type="button" disabled={selected !== null} onClick={() => answer(index)} className={cn("flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm leading-relaxed transition-colors", selected === null && "hover:border-primary hover:bg-primary/5", isCorrect && "border-primary bg-primary/10", isWrong && "border-destructive bg-destructive/5", selected !== null && !isCorrect && !isWrong && "opacity-60")}><span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-xs font-bold", isCorrect && "border-primary bg-primary text-primary-foreground", isWrong && "border-destructive bg-destructive text-destructive-foreground")}>{isCorrect ? <Check className="size-4" /> : isWrong ? <X className="size-4" /> : String.fromCharCode(65 + index)}</span><span>{option}</span></button>;
              })}
            </div>
            {selected !== null ? <div className={cn("mt-5 rounded-xl p-4", selected === question.answer ? "bg-primary/10" : "bg-destructive/5")} aria-live="polite"><div className="flex items-center gap-2 text-sm font-semibold">{selected === question.answer ? <><CheckCircle2 className="size-4 text-primary" />Resposta correta.</> : <><XCircle className="size-4 text-destructive" />Resposta incorreta.</>}</div><p className="mt-2 text-sm leading-relaxed">{question.explain}</p>{question.ref ? <p className="mt-2 text-xs font-semibold text-muted-foreground">Referência: {question.ref}</p> : null}</div> : null}
            <div className="mt-6 flex items-center justify-between gap-3"><Button variant="ghost" className="rounded-xl" onClick={() => setPhase("setup")}>Sair</Button><Button className="rounded-xl" disabled={selected === null} onClick={next}>{current === questions.length - 1 ? "Ver resultado" : "Próxima questão"}<ArrowRight /></Button></div>
          </div>
        </section>
      ) : null}

      {phase === "result" ? (
        <section className="rounded-[26px] border bg-card p-6 text-center sm:p-10">
          <span className={cn("mx-auto grid size-16 place-items-center rounded-full", percent >= 70 ? "bg-primary/10 text-primary" : "bg-[var(--soft-ochre)] text-[var(--soft-ochre-foreground)]")}>{percent >= 70 ? <CheckCircle2 className="size-8" /> : <RotateCcw className="size-8" />}</span>
          <p className="mt-5 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">Resultado desta sessão</p><h1 className="mt-2 font-serif text-5xl font-semibold">{percent}%</h1><p className="mt-3 text-sm text-muted-foreground">{correct} acertos · {wrong.length} erros · {questions.length} questões</p>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed">{percent >= 80 ? "Bom domínio do conteúdo. Mantenha revisões espaçadas para consolidar." : percent >= 60 ? "Você já tem uma base. Revise os comentários dos erros antes de refazer." : "Use os erros como roteiro: releia os trechos indicados e tente novamente em outro momento."}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><Button className="rounded-xl" disabled={!wrong.length} onClick={() => start("mistakes", wrong)}><RotateCcw />Refazer só os erros ({wrong.length})</Button><Button variant="outline" className="rounded-xl" onClick={() => start(mode === "mistakes" ? "quick" : mode)}><Play />Refazer sessão</Button></div>
          <Button variant="ghost" className="mt-4 rounded-xl text-muted-foreground" onClick={() => setPhase("setup")}>Escolher outro formato</Button>
        </section>
      ) : null}
    </div>
  );
}
