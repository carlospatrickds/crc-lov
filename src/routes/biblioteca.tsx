import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, CheckCircle2, ExternalLink, FileText, Play, Scale } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/app-shell";
import { PdfReaderDialog } from "@/components/pdf-reader-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { getLibraryItem, libraryItems, type LibraryItem } from "@/data/library";
import { useStudy } from "@/lib/study-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/biblioteca")({
  head: () => ({
    meta: [
      { title: "Biblioteca de legislação · CRC-PE" },
      { name: "description", content: "Leia as normas dos editais, acompanhe a leitura e pratique com 300 questões comentadas." },
      { property: "og:title", content: "Biblioteca de legislação · CRC-PE" },
      { property: "og:description", content: "PDFs, fontes oficiais e prática em sessões curtas ou simulados completos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { state, toggleReading } = useStudy();
  const [reader, setReader] = useState<LibraryItem | null>(null);
  const readCount = libraryItems.filter((item) => state.reading[item.slug]).length;
  const quizCount = libraryItems.reduce((sum, item) => sum + (state.quizResults[item.slug]?.total ?? 0), 0);

  return (
    <div>
      <PageHeader eyebrow="Legislação e prática" title="Leia um trecho. Teste o essencial." description="Os documentos originais estão aqui. Escolha leitura ou questões conforme sua energia — não é preciso fazer os dois de uma vez." />
      <section className="mb-6 grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div><div className="flex items-center justify-between gap-4"><p className="text-sm font-semibold">Sua biblioteca</p><p className="text-xs text-muted-foreground">{readCount} de {libraryItems.length} leituras marcadas</p></div><Progress value={(readCount / libraryItems.length) * 100} className="mt-3 h-2" /></div>
        <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-4 py-3 text-sm"><CheckCircle2 className="size-4 text-primary" /><span>{quizCount ? `${quizCount} questões no último resultado de cada norma` : "300 questões disponíveis para praticar"}</span></div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {libraryItems.map((item, index) => {
          const result = state.quizResults[item.slug];
          const read = Boolean(state.reading[item.slug]);
          return (
            <article key={item.slug} className={cn("group relative overflow-hidden rounded-[22px] border bg-card p-5 sm:p-6", index === 0 && "md:col-span-2")}>
              <div className={cn("absolute inset-y-0 left-0 w-1", `bg-[var(--library-${item.accent})]`)} />
              <div className={index === 0 ? "sm:flex sm:items-start sm:gap-6" : ""}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3"><span className={cn("grid size-11 place-items-center rounded-2xl", `bg-[var(--library-${item.accent})]/15`, `text-[var(--library-${item.accent})]`)}><Scale className="size-5" /></span><span className="rounded-full bg-muted px-3 py-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">{item.category}</span></div>
                  <h2 className="mt-5 font-serif text-[25px] leading-tight font-semibold text-balance">{item.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><FileText className="size-3.5" />{item.details}</p>
                  {result ? <p className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Último treino: {result.correct}/{result.total} · {result.percent}%</p> : null}
                </div>
                <div className={cn("mt-5 flex flex-wrap gap-2", index === 0 && "sm:mt-0 sm:w-[210px] sm:shrink-0 sm:flex-col")}>
                  {item.pdfUrl ? <Button className="rounded-xl" onClick={() => setReader(item)}><BookOpen />Abrir para estudar</Button> : <Button asChild className="rounded-xl"><a href={item.officialUrl} target="_blank" rel="noopener noreferrer"><BookOpen />Ler texto oficial</a></Button>}
                  {item.quizSlug ? <Button asChild variant="outline" className="rounded-xl"><Link to="/simulado/$norma" params={{ norma: item.quizSlug }}><Play />Praticar questões</Link></Button> : null}
                  <Button asChild variant="ghost" size="sm" className="rounded-xl text-muted-foreground"><a href={item.officialUrl} target="_blank" rel="noopener noreferrer"><ExternalLink />Fonte oficial</a></Button>
                </div>
              </div>
              <label className="mt-5 flex cursor-pointer items-center gap-3 border-t pt-4 text-sm"><Checkbox checked={read} onCheckedChange={() => toggleReading(item.slug)} /><span className={read ? "text-primary" : "text-muted-foreground"}>{read ? "Leitura concluída" : "Marcar leitura como concluída"}</span>{read ? <Check className="ml-auto size-4 text-primary" /> : null}</label>
            </article>
          );
        })}
      </div>

      <section className="mt-7 flex flex-col gap-4 rounded-2xl bg-secondary p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><h2 className="font-serif text-2xl font-semibold">Pouco também rende.</h2><p className="mt-1 text-sm text-muted-foreground">Escolha “sessão rápida” no simulado para responder só 10 questões.</p></div><Button asChild variant="outline" className="shrink-0 rounded-xl bg-card"><Link to="/simulado/$norma" params={{ norma: "regimento" }}>Experimentar agora<ArrowRight /></Link></Button></section>

      {reader?.pdfUrl ? <PdfReaderDialog title={reader.title} url={reader.pdfUrl} open={Boolean(reader)} onOpenChange={(open) => { if (!open) setReader(null); }} /> : null}
    </div>
  );
}
