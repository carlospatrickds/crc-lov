import { topicSets } from "@/data/topics";
import { compareWithExam } from "@/lib/exam-weight";
import { EXAM_LABELS, type ExamId, type StudySession, type StudyTopic } from "@/lib/study-types";
import { formatMinutes } from "@/lib/study-utils";

const topics = topicSets.topics as StudyTopic[];

export function ExamWeight({ exam, sessions }: { exam: ExamId; sessions: StudySession[] }) {
  const comparison = compareWithExam(topics, sessions, exam);
  if (!comparison) return null;
  const { rows, total, outside, questions, behind } = comparison;
  return (
    <section className="mt-7 rounded-[22px] border bg-card p-5 sm:p-6" aria-labelledby="weight-title">
      <h2 id="weight-title" className="font-serif text-2xl font-semibold">Seu tempo e o peso da prova</h2>
      <p className="mt-1 text-sm text-muted-foreground">{EXAM_LABELS[exam]}, {questions} questões objetivas. O traço marca a parte de cada área na prova.</p>
      <ul className="mt-5 space-y-5">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><p className="text-sm font-semibold">{row.label}</p><p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{row.actual}%</span> do seu tempo · {row.target}% da prova</p></div>
            <div className="relative mt-2 h-2.5 rounded-full bg-muted" role="img" aria-label={`${row.label}: ${row.actual}% do seu tempo, ${row.target}% da prova`}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${row.actual}%` }} />
              <span className="absolute -top-1 h-[18px] w-0.5 rounded-full bg-foreground ring-2 ring-card" style={{ left: `calc(${row.target}% - 1px)` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{formatMinutes(row.minutes)} · {row.questions} questões</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t pt-4 text-sm">{total === 0 ? "Ainda não há estudo desta trilha no período escolhido." : total < 60 ? "Com uma hora de estudo já dá para comparar com a prova." : behind ? `A área “${behind.label}” vale ${behind.target}% da prova e recebeu ${behind.actual}% do seu tempo. É a que mais pede atenção.` : "Seu tempo está perto da proporção da prova."}</p>
      {outside ? <p className="mt-2 text-xs text-muted-foreground">{formatMinutes(outside)} ficaram fora desta conta, por serem de outra trilha ou de assunto fora da prova objetiva.</p> : null}
    </section>
  );
}
