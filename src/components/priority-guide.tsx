import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { incidence } from "@/data/incidence";
import { priorities, type PriorityStep } from "@/data/priorities";

const decimal = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Média somada e, quando o passo cobre um assunto só, em quantas provas ele caiu. */
export function stepNumbers(step: PriorityStep) {
  const found = incidence.flatMap((group) => group.rows.filter((row) => row.topics.some((topic) => step.topics.includes(topic))).map((row) => ({ row, group })));
  const average = found.reduce((sum, { row }) => sum + row.average, 0);
  const only = found.length === 1 ? found[0] : undefined;
  return { average, seen: only ? `caiu em ${only.row.exams} de ${only.group.exams} provas` : null };
}

export const coreQuestions = priorities.flatMap((track) => track.steps).filter((step) => step.core).reduce((sum, step) => sum + stepNumbers(step).average, 0);

export function PriorityGuide() {
  return (
    <section className="mb-5 rounded-[22px] border bg-card p-5 sm:p-6" aria-labelledby="priority-title">
      <h2 id="priority-title" className="font-serif text-2xl font-semibold">Por onde começar</h2>
      <p className="mt-1 text-sm text-muted-foreground">Ordem de estudo para o CRC-PE Analista, para quem está sem base em Português e Matemática. Os números vêm das provas do quadro acima.</p>
      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-7 lg:grid-cols-2">
        {priorities.map((track) => (
          <div key={track.id}>
            <h3 className="font-serif text-xl font-semibold">{track.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{track.intro}</p>
            <ol className="mt-3 divide-y">
              {track.steps.map((step, index) => {
                const { average, seen } = stepNumbers(step);
                return (
                  <li key={step.title} className="flex gap-3 py-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{step.title}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{step.why}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"><span><span className="font-semibold text-primary">≈ {decimal(average)} por prova</span>{seen ? ` · ${seen}` : ""}</span><Link to="/topicos" search={{ exam: "CRC", q: step.query }} className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">Ver tópicos<ArrowRight className="size-3" /></Link></div>
                    </div>
                  </li>
                );
              })}
            </ol>
            {track.later ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground"><span className="font-semibold text-foreground">Deixe para o fim:</span> {track.later}</p> : null}
          </div>
        ))}
      </div>
      <div className="mt-6 space-y-2 border-t pt-4 text-sm leading-relaxed">
        <p><span className="font-semibold">Quanto isso vale:</span> os assuntos com mais peso desta lista somam cerca de {Math.round(coreQuestions)} das 60 questões. O mínimo para não ser eliminado é acertar 30, então eles são o núcleo do estudo, não tudo o que você precisa.</p>
        <p><span className="font-semibold">Não deixe de fora:</span> gestão documental, atendimento e controles administrativos. Quase não havia provas para medir, mas podem somar cerca de metade dos específicos. Entram logo depois deste núcleo.</p>
        <p><span className="font-semibold">Como treinar:</span> monte um caderno por linha, só com questões da Quadrix, e faça de 10 a 15 por bloco. Abaixo de 60% de acerto, volte à aula. Acima de 80%, siga adiante e só revise.</p>
        <p className="text-xs text-muted-foreground">Nenhum assunto é certeza de cair. Esta ordem usa a frequência em provas anteriores.</p>
      </div>
    </section>
  );
}
