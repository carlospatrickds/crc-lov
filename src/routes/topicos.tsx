import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpenCheck, Check, ChevronDown, ExternalLink, Link2, ListFilter, Play, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { EXAM_LABELS, type ExamId, type StudyTopic } from "@/lib/study-types";
import { elapsedForTimer, safeExternalUrl, sessionFromTimer } from "@/lib/study-utils";
import { isExamOpen, openExams } from "@/lib/exam-calendar";
import { estimateFor, groupName, questionsLabel } from "@/lib/exam-weight";
import { topicIncidence } from "@/lib/incidence";
import { cn } from "@/lib/utils";

const topics = topicSets.topics as StudyTopic[];
type TopicSearch = { q?: string | undefined; exam?: ExamId | undefined; pending?: boolean | undefined };

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export const Route = createFileRoute("/topicos")({
  validateSearch: (search: Record<string, unknown>): TopicSearch => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["exam"] === "string" && Object.keys(EXAM_LABELS).includes(search["exam"]) ? { exam: search["exam"] as ExamId } : {}),
    ...(search["pending"] === true || search["pending"] === "true" ? { pending: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Tópicos dos editais · CRC-PE" },
      { name: "description", content: "Consulte e acompanhe os tópicos dos editais UFPE e CRC-PE, com links de aulas e questões." },
      { property: "og:title", content: "Tópicos dos editais · CRC-PE" },
      { property: "og:description", content: "Busque, filtre e avance pelos tópicos no seu ritmo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TopicsPage,
});

function TopicsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, setDone, setLink, setPreferredExam, setSelectedTopic, setTimer, addSession } = useStudy();
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [openLinks, setOpenLinks] = useState<string | null>(null);
  const exam = search.exam && isExamOpen(search.exam) ? search.exam : state.preferredExam;
  const query = search.q ?? "";
  const pending = search.pending ?? false;

  const visible = useMemo(() => {
    const normalized = normalize(query.trim());
    return topics.filter((topic) => {
      if (topic.exam !== exam) return false;
      if (pending && state.done[topic.id]) return false;
      if (!normalized) return true;
      return normalize(`${topic.title} ${topic.section} ${topic.group}`).includes(normalized);
    });
  }, [exam, pending, query, state.done]);

  const groups = useMemo(() => {
    const map = new Map<string, StudyTopic[]>();
    visible.forEach((topic) => {
      const key = `${topic.groupIndex}|${topic.group}`;
      map.set(key, [...(map.get(key) ?? []), topic]);
    });
    return [...map.entries()];
  }, [visible]);

  function updateSearch(next: Partial<TopicSearch>) {
    void navigate({ to: ".", search: (previous) => ({ ...previous, ...next }), replace: true });
  }

  function chooseExam(value: ExamId) {
    // Um bloco aberto e nunca iniciado não pode prender a trilha.
    if (state.timer && !state.timer.running && elapsedForTimer(state.timer) < 60) setTimer(null);
    setPreferredExam(value);
    void navigate({ to: ".", search: (previous) => ({ ...previous, exam: value }), replace: true });
    setOpenGroups([]);
  }

  function focusTopic(topic: StudyTopic) {
    if (state.timer?.topicId === topic.id) return;
    const open = state.timer ? topics.find((item) => item.id === state.timer?.topicId) : undefined;
    if (state.timer && open && elapsedForTimer(state.timer) >= 60) {
      addSession(sessionFromTimer(state.timer, open));
      toast.info("O tempo do bloco anterior foi registrado nas suas horas.");
    }
    setSelectedTopic(topic);
    setTimer({ topicId: topic.id, totalSeconds: state.preferredDuration * 60, elapsedSeconds: 0, startedAt: null, running: false });
  }

  const groupKeys = groups.map(([key]) => key);

  return (
    <div>
      <PageHeader eyebrow="Editais organizados" title="Encontre o que precisa. Só isso." description="Busque por assunto, abra uma disciplina por vez e marque o que já estudou. Seus links de aulas e questões continuam aqui." action={<Button asChild className="rounded-xl"><Link to="/foco"><Play />Ir para o foco</Link></Button>} />

      <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Escolher concurso">
        {openExams().map(([id, label]) => <button key={id} type="button" onClick={() => chooseExam(id)} className={cn("shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors", exam === id ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground")} aria-pressed={exam === id}>{label}</button>)}
      </div>

      <section className="rounded-2xl border bg-card p-4 sm:p-5" aria-label="Filtros de tópicos">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative"><Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" value={query} onChange={(event) => updateSearch({ q: event.target.value || undefined })} placeholder="Buscar assunto, lei ou subitem…" className="h-11 rounded-xl pl-10" aria-label="Buscar tópicos" /></div>
          <Button variant={pending ? "default" : "outline"} className="h-11 rounded-xl" onClick={() => updateSearch({ pending: pending ? undefined : true })} aria-pressed={pending}><ListFilter />Somente pendentes</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><p aria-live="polite">{visible.length} {visible.length === 1 ? "tópico encontrado" : "tópicos encontrados"}</p><div className="flex gap-2"><button type="button" className="font-medium hover:text-foreground" onClick={() => setOpenGroups(groupKeys)}>Expandir tudo</button><span>·</span><button type="button" className="font-medium hover:text-foreground" onClick={() => setOpenGroups([])}>Recolher tudo</button>{query || pending ? <><span>·</span><button type="button" className="inline-flex items-center gap-1 font-medium hover:text-foreground" onClick={() => void navigate({ to: ".", search: { exam }, replace: true })}><X className="size-3" />Limpar filtros</button></> : null}</div></div>
      </section>

      <div className="mt-5">
        {groups.length ? <Accordion type="multiple" value={openGroups} onValueChange={setOpenGroups} className="space-y-3">
          {groups.map(([groupKey, groupTopics]) => {
            const allIds = groupTopics.map((topic) => topic.id);
            const doneCount = allIds.filter((id) => state.done[id]).length;
            const allDone = doneCount === allIds.length;
            const questions = questionsLabel(exam, groupTopics[0]?.group ?? "");
            return (
              <AccordionItem key={groupKey} value={groupKey} className="overflow-hidden rounded-2xl border bg-card px-0">
                <div className="flex items-center gap-1 px-3 sm:px-4">
                  <Checkbox checked={allDone} onCheckedChange={(checked) => setDone(allIds, checked === true)} aria-label={`${allDone ? "Desmarcar" : "Marcar"} todos os tópicos de ${groupTopics[0]?.group}`} className="ml-1" />
                  <AccordionTrigger className="min-w-0 rounded-md py-4 focus-visible:outline-offset-[-2px] hover:no-underline">
                    <span className="min-w-0 flex-1"><span className="block text-sm leading-snug font-semibold sm:text-base">{groupName(groupTopics[0]?.group ?? "")}</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{questions ? <><span className="font-semibold text-primary">{questions}</span> · </> : null}{doneCount} de {allIds.length} estudados</span></span>
                  </AccordionTrigger>
                </div>
                <AccordionContent className="px-4 pb-4 sm:px-6">
                  <div className="space-y-5">
                    {[...new Set(groupTopics.map((topic) => `${topic.sectionIndex}|${topic.section}`))].map((sectionKey) => {
                      const sectionTopics = groupTopics.filter((topic) => `${topic.sectionIndex}|${topic.section}` === sectionKey);
                      const estimate = estimateFor(exam, sectionTopics[0]?.group ?? "", sectionTopics[0]?.section ?? "");
                      return (
                        <section key={sectionKey} className="rounded-xl bg-muted/40 p-3 sm:p-4">
                          <div className="mb-2 flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold">{sectionTopics[0]?.section}</h3>{estimate ? <p className="mt-1 text-xs text-muted-foreground"><span className="font-semibold text-primary">≈ {estimate.questions} questões na prova</span> · {estimate.note}</p> : null}{estimate?.repeats ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Mais repetido: {estimate.repeats}.</p> : null}</div><button type="button" className="shrink-0 text-xs font-medium text-primary hover:underline" onClick={() => setDone(sectionTopics.map((topic) => topic.id), !sectionTopics.every((topic) => state.done[topic.id]))}>{sectionTopics.every((topic) => state.done[topic.id]) ? "Desmarcar seção" : "Concluir seção"}</button></div>
                          <div className="divide-y">
                            {sectionTopics.map((topic) => {
                              const links = state.links[topic.id] ?? {};
                              const raioX = topicIncidence(topic);
                              const granUrl = safeExternalUrl(links.gran ?? "");
                              const questUrl = safeExternalUrl(links.quest ?? "");
                              return (
                                <article key={topic.id} className="py-3">
                                  <div className="flex items-start gap-3">
                                    <Checkbox id={`topic-${topic.id}`} checked={Boolean(state.done[topic.id])} onCheckedChange={(checked) => setDone([topic.id], checked === true)} className="mt-1" />
                                    <div className="min-w-0 flex-1"><Label htmlFor={`topic-${topic.id}`} className={cn("cursor-pointer text-sm leading-relaxed font-normal", state.done[topic.id] && "text-muted-foreground line-through")}>{topic.title}</Label>{raioX ? <p className="mt-1 text-xs text-muted-foreground"><span className="font-semibold text-primary">{raioX.main}</span> · {raioX.detail}</p> : null}<div className="mt-2 flex flex-wrap gap-3"><button type="button" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary" onClick={() => setOpenLinks(openLinks === topic.id ? null : topic.id)} aria-expanded={openLinks === topic.id}><Link2 className="size-3" />Aulas e links<ChevronDown className={cn("size-3 transition-transform", openLinks === topic.id && "rotate-180")} /></button><Link to="/foco" onClick={() => focusTopic(topic)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><Play className="size-3" />Focar neste tópico</Link></div></div>
                                    {state.done[topic.id] ? <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Check className="size-3" /></span> : null}
                                  </div>
                                  {openLinks === topic.id ? <div className="mt-3 grid gap-3 rounded-xl border bg-card p-3 sm:ml-7 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor={`gran-${topic.id}`} className="text-xs">Link da aula</Label><Input id={`gran-${topic.id}`} type="url" value={links.gran ?? ""} onChange={(event) => setLink(topic.id, "gran", event.target.value)} placeholder="https://…" className="text-xs" />{granUrl ? <a href={granUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Abrir aula<ExternalLink className="size-3" /></a> : null}</div><div className="space-y-1.5"><Label htmlFor={`quest-${topic.id}`} className="text-xs">Caderno de questões</Label><Input id={`quest-${topic.id}`} type="url" value={links.quest ?? ""} onChange={(event) => setLink(topic.id, "quest", event.target.value)} placeholder="https://…" className="text-xs" />{questUrl ? <a href={questUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Abrir questões<ExternalLink className="size-3" /></a> : null}</div></div> : null}
                                </article>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion> : null}
        {groups.length > 0 && ["CRC", "ASSISTENTE", "CONTADOR_C"].includes(exam) ? (
          <details className="mt-4 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            <summary className="cursor-pointer font-semibold text-foreground">O que significa o sinal ≈</summary>
            <p className="mt-2 leading-relaxed">O edital do CRC-PE informa o total de cada área (20, 10 e 30), mas não o de cada disciplina. Os números com ≈ são estimativas feitas com provas da Quadrix para outros órgãos.</p>
            <p className="mt-2 leading-relaxed">Básicos: em 12 de 18 concursos de 2022 a 2026, a divisão foi metade Português, um quarto Raciocínio Lógico e um quarto Informática.</p>
            <p className="mt-2 leading-relaxed">{exam === "CRC" ? "Específicos: 16 provas de administrador e analista administrativo, contando só o que está neste edital. Controles, gestão documental e atendimento caíram em duas ou três delas, então esses três números têm pouca base." : "Específicos: três provas de 2025 para o cargo. Trate como ordem de grandeza."}</p>
          </details>
        ) : null}
        {groups.length ? null : <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed bg-card p-8 text-center"><div><span className="mx-auto grid size-12 place-items-center rounded-full bg-muted text-muted-foreground"><BookOpenCheck className="size-5" /></span><h2 className="mt-4 font-serif text-2xl font-semibold">Nada por aqui.</h2><p className="mt-2 text-sm text-muted-foreground">Tente outra palavra ou inclua os tópicos já estudados.</p><Button variant="outline" className="mt-4 rounded-xl" onClick={() => void navigate({ to: ".", search: { exam }, replace: true })}>Limpar filtros</Button></div></div>}
      </div>
    </div>
  );
}
