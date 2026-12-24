import { useState } from "react";
import { BookOpenCheck, ChevronDown, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RichText, RichTextField } from "@/components/rich-text";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { topicSets } from "@/data/topics";
import { normalizeMarks, trimRich } from "@/lib/rich-text";
import { useStudy } from "@/lib/study-store";
import type { StudyTopic, WrongQuestion } from "@/lib/study-types";
import { getCurrentTopic } from "@/lib/study-utils";
import { cn } from "@/lib/utils";
import { ERROR_CAUSES, filterWrong, isDue, reviewLabel, subjectOf, topicName, type WrongFilter, type WrongQuestionInput } from "@/lib/wrong-questions";

const topics = topicSets.topics as StudyTopic[];
const DRAFT_KEY = "crcpe_rascunho_questao_errada";
const NONE = "nenhum";
const PAGE = 10;

/** O rascunho fica no aparelho: dá para ir ao site de questões e voltar sem perder o que já colou. */
function readDraft(): WrongQuestionInput | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? "null") as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object") return null;
    const text = (key: string) => (typeof raw[key] === "string" ? raw[key] : "");
    return { exam: text("exam") as WrongQuestionInput["exam"], subject: text("subject"), topic: text("topic"), question: text("question"), myAnswer: text("myAnswer"), rightAnswer: text("rightAnswer"), explanation: text("explanation"), questionMarks: normalizeMarks(raw["questionMarks"], text("question")), explanationMarks: normalizeMarks(raw["explanationMarks"], text("explanation")), cause: text("cause") };
  } catch {
    return null;
  }
}

function writeDraft(draft: WrongQuestionInput | null) {
  try {
    if (draft) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else window.localStorage.removeItem(DRAFT_KEY);
  } catch { /* sem espaço ou bloqueado: segue só na tela */ }
}

function Answer({ item }: { item: WrongQuestion }) {
  return (
    <div className="space-y-3 rounded-xl bg-muted/50 p-4 text-sm leading-relaxed">
      {item.rightAnswer ? <p className="break-words whitespace-pre-wrap"><span className="font-semibold text-primary">Resposta certa:</span> {item.rightAnswer}</p> : null}
      {item.myAnswer ? <p className="break-words whitespace-pre-wrap"><span className="font-semibold">Eu marquei:</span> {item.myAnswer}</p> : null}
      {item.explanation ? <div><p className="font-semibold">Explicação</p><p className="mt-1 break-words whitespace-pre-wrap"><RichText text={item.explanation} marks={item.explanationMarks} /></p></div> : <p className="text-muted-foreground">Ainda sem explicação. Toque em Editar para escrever.</p>}
      {item.cause ? <p className="text-xs text-muted-foreground">Por que errei: {item.cause}</p> : null}
    </div>
  );
}

export function WrongQuestions() {
  const { state, addWrongQuestion, updateWrongQuestion, reviewWrongQuestion, removeWrongQuestion } = useStudy();
  const items = state.wrongQuestions;
  const [form, setForm] = useState<WrongQuestionInput | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<WrongQuestion | null>(null);
  const [filter, setFilter] = useState<WrongFilter>("all");
  const [subject, setSubject] = useState("");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [queue, setQueue] = useState<string[] | null>(null);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [hits, setHits] = useState(0);

  const subjects = [...new Set(items.map((item) => item.subject))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const activeSubject = subjects.includes(subject) ? subject : "";
  // A disciplina escolhida vale para a lista, as contagens e a revisão.
  const scoped = activeSubject ? items.filter((item) => item.subject === activeSubject) : items;
  const due = scoped.filter((item) => isDue(item));
  const learned = scoped.filter((item) => item.nextReview === null);
  const visible = filterWrong(items, filter, activeSubject, query);
  const reviewing = queue ? items.find((item) => item.id === queue[position]) : undefined;

  const examTopics = form ? topics.filter((topic) => topic.exam === form.exam) : [];
  const subjectOptions = [...new Set([...examTopics.map(subjectOf), ...(form?.subject ? [form.subject] : [])])];
  const topicOptions = form ? [...new Set([...examTopics.filter((topic) => subjectOf(topic) === form.subject).map(topicName), ...(form.topic ? [form.topic] : [])])] : [];

  function startNew() {
    const draft = readDraft();
    const current = getCurrentTopic(topics.filter((topic) => topic.exam === state.preferredExam), state);
    const blank: WrongQuestionInput = { exam: state.preferredExam, subject: current ? subjectOf(current) : "", topic: "", question: "", myAnswer: "", rightAnswer: "", explanation: "", questionMarks: [], explanationMarks: [], cause: "" };
    setEditing(null);
    setForm(draft && topics.some((topic) => topic.exam === draft.exam) ? draft : blank);
  }

  function startEdit(item: WrongQuestion) {
    setEditing(item.id);
    setForm({ exam: item.exam, subject: item.subject, topic: item.topic, question: item.question, myAnswer: item.myAnswer, rightAnswer: item.rightAnswer, explanation: item.explanation, questionMarks: item.questionMarks, explanationMarks: item.explanationMarks, cause: item.cause });
  }

  function change(next: Partial<WrongQuestionInput>) {
    if (!form) return;
    const updated = { ...form, ...next };
    setForm(updated);
    if (!editing) writeDraft(updated);
  }

  function save() {
    if (!form) return;
    if (!form.subject) { toast.error("Escolha a disciplina."); return; }
    if (!form.question.trim()) { toast.error("Cole ou escreva a questão."); return; }
    const question = trimRich({ text: form.question, marks: form.questionMarks });
    const explanation = trimRich({ text: form.explanation, marks: form.explanationMarks });
    const clean: WrongQuestionInput = { ...form, question: question.text, questionMarks: question.marks, myAnswer: form.myAnswer.trim(), rightAnswer: form.rightAnswer.trim(), explanation: explanation.text, explanationMarks: explanation.marks };
    if (editing) {
      updateWrongQuestion(editing, clean);
      toast.success("Questão atualizada.");
    } else {
      addWrongQuestion(clean);
      writeDraft(null);
      toast.success(clean.explanation ? "Questão guardada. A primeira revisão é amanhã." : "Questão guardada. Falta escrever a explicação.");
    }
    setForm(null);
  }

  function startReview(list: WrongQuestion[]) {
    setQueue(list.map((item) => item.id));
    setPosition(0);
    setHits(0);
    setRevealed(false);
  }

  function answer(correct: boolean) {
    if (!queue || !reviewing) return;
    reviewWrongQuestion(reviewing.id, correct);
    const total = hits + (correct ? 1 : 0);
    if (position + 1 >= queue.length) {
      setQueue(null);
      toast.success(`Revisão concluída: ${total} de ${queue.length} ${queue.length === 1 ? "certa" : "certas"}.`);
      return;
    }
    setHits(total);
    setPosition(position + 1);
    setRevealed(false);
  }

  return (
    <section id="questoes-erradas" className="mt-5 scroll-mt-24 rounded-[22px] border bg-card p-5 sm:p-6" aria-labelledby="wrong-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64"><h2 id="wrong-title" className="font-serif text-2xl font-semibold">Questões que errei</h2><p className="mt-1 text-sm text-muted-foreground">Guarde a questão com a explicação e refaça depois. A revisão volta em 1, 7 e 30 dias.</p></div>
        <div className="flex flex-wrap gap-2">
          {items.length ? <Button variant={due.length ? "default" : "outline"} className="rounded-xl" onClick={() => startReview(due.length ? filterWrong(items, "due", activeSubject, "") : visible)} disabled={!due.length && !visible.length}><RotateCcw />{due.length ? `Revisar ${due.length} de hoje` : "Treinar estas"}</Button> : null}
          <Button variant={due.length ? "outline" : "default"} className="rounded-xl" onClick={startNew}><Plus />Adicionar questão</Button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed p-8 text-center"><BookOpenCheck className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">Nenhuma questão guardada ainda.</p><p className="mt-1 text-sm text-muted-foreground">Errou uma no caderno? Cole aqui e escreva, com suas palavras, por que a resposta é aquela.</p></div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-filter-subject">Filtrar por disciplina</Label><Select value={activeSubject || NONE} onValueChange={(value) => { setSubject(value === NONE ? "" : value); setShowAll(false); }}><SelectTrigger id="wrong-filter-subject" className="h-auto min-h-11 rounded-xl text-left whitespace-normal"><SelectValue /></SelectTrigger><SelectContent className="max-w-[calc(100vw-2rem)]"><SelectItem value={NONE} className="py-2">{`Todas as disciplinas (${items.length})`}</SelectItem>{subjects.map((name) => <SelectItem key={name} value={name} className="py-2">{`${name} (${items.filter((item) => item.subject === name).length})`}</SelectItem>)}</SelectContent></Select></div>
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-search">Buscar palavra ou assunto</Label><div className="relative"><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="wrong-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShowAll(false); }} className="h-11 rounded-xl pl-10" placeholder="Ex.: crase" /></div></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Mostrar questões">
            {([["all", `Todas (${scoped.length})`], ["due", `Para hoje (${due.length})`], ["learned", `Aprendidas (${learned.length})`]] as [WrongFilter, string][]).map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={cn("min-h-9 rounded-full border px-4 text-xs font-semibold", filter === id ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>{label}</button>)}
          </div>

          <div className="mt-4 space-y-3">
            {visible.length === 0 ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{filter === "due" ? "Nada para revisar hoje." : filter === "learned" ? "Uma questão entra aqui depois de três revisões certas." : "Nenhuma questão com esse filtro."}</p> : visible.slice(0, showAll ? undefined : PAGE).map((item) => (
              <article key={item.id} className="rounded-xl border p-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"><span className="font-semibold text-primary">{item.subject}</span><span className={cn("rounded-full px-2.5 py-0.5 font-semibold", isDue(item) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{reviewLabel(item)}</span>{item.misses > 1 ? <span className="text-muted-foreground">errei {item.misses} vezes</span> : null}{item.explanation ? null : <span className="font-semibold text-foreground">falta a explicação</span>}</div>
                {item.topic ? <p className="mt-1 text-xs text-muted-foreground">{item.topic}</p> : null}
                <p className={cn("mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap", !open[item.id] && "line-clamp-3")}><RichText text={item.question} marks={item.questionMarks} /></p>
                {open[item.id] ? <div className="mt-3"><Answer item={item} /></div> : null}
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  <Button variant="ghost" size="sm" className="-ml-2 text-primary" aria-expanded={Boolean(open[item.id])} onClick={() => setOpen((previous) => ({ ...previous, [item.id]: !previous[item.id] }))}><ChevronDown className={cn("transition-transform", open[item.id] && "rotate-180")} />{open[item.id] ? "Fechar" : "Ver explicação"}</Button>
                  <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => startEdit(item)}><Pencil />Editar</Button>
                  <Button variant="ghost" size="icon-sm" className="ml-auto text-muted-foreground" aria-label="Excluir questão" onClick={() => setDeleting(item)}><Trash2 /></Button>
                </div>
              </article>
            ))}
          </div>
          {visible.length > PAGE ? <Button variant="ghost" className="mt-3 w-full" onClick={() => setShowAll((value) => !value)}>{showAll ? "Mostrar menos" : `Ver todas as ${visible.length} questões`}</Button> : null}
        </>
      )}

      <Dialog open={form !== null} onOpenChange={(isOpen) => { if (!isOpen) setForm(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader><DialogTitle className="font-serif text-2xl">{editing ? "Editar questão" : "Questão que errei"}</DialogTitle><DialogDescription>{editing ? "As datas de revisão continuam as mesmas." : "Só a disciplina e a questão são obrigatórias. Se sair no meio, o que você colou fica guardado."}</DialogDescription></DialogHeader>
          {form ? <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-subject">Disciplina</Label><Select value={form.subject} onValueChange={(value) => change({ subject: value, topic: "" })}><SelectTrigger id="wrong-subject" className="h-auto min-h-11 text-left whitespace-normal"><SelectValue placeholder="Escolha" /></SelectTrigger><SelectContent className="max-w-[calc(100vw-2rem)]">{subjectOptions.map((name) => <SelectItem key={name} value={name} className="py-2">{name}</SelectItem>)}</SelectContent></Select></div>
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-topic">Assunto <span className="font-normal text-muted-foreground">(opcional)</span></Label><Select value={form.topic || NONE} onValueChange={(value) => change({ topic: value === NONE ? "" : value })}><SelectTrigger id="wrong-topic" className="h-auto min-h-11 text-left whitespace-normal"><SelectValue /></SelectTrigger><SelectContent className="max-w-[calc(100vw-2rem)]"><SelectItem value={NONE}>Não informar</SelectItem>{topicOptions.map((name) => <SelectItem key={name} value={name} className="py-2"><span className="line-clamp-2 text-left">{name}</span></SelectItem>)}</SelectContent></Select></div>
            <div className="min-w-0 sm:col-span-2"><RichTextField id="wrong-question" label="Questão" hint="Selecione uma palavra e toque em um botão para destacar." className="min-h-32" value={{ text: form.question, marks: form.questionMarks }} placeholder="Cole o enunciado com as alternativas" onChange={(value) => change({ question: value.text, questionMarks: value.marks })} /></div>
            <div className="grid min-w-0 grid-cols-2 gap-4 sm:col-span-2">
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-mine">Eu marquei</Label><Input id="wrong-mine" className="h-11" value={form.myAnswer} onChange={(event) => change({ myAnswer: event.target.value })} placeholder="Ex.: B" /></div>
            <div className="min-w-0 space-y-2"><Label htmlFor="wrong-right">Resposta certa</Label><Input id="wrong-right" className="h-11" value={form.rightAnswer} onChange={(event) => change({ rightAnswer: event.target.value })} placeholder="Ex.: D" /></div>
            </div>
            <div className="min-w-0 sm:col-span-2"><RichTextField id="wrong-explanation" label="Explicação" className="min-h-28" value={{ text: form.explanation, marks: form.explanationMarks }} placeholder="Por que a resposta é essa? Uma frase com suas palavras já ajuda." onChange={(value) => change({ explanation: value.text, explanationMarks: value.marks })} /></div>
            <div className="min-w-0 space-y-2 sm:col-span-2"><Label htmlFor="wrong-cause">Por que errei <span className="font-normal text-muted-foreground">(opcional)</span></Label><Select value={form.cause || NONE} onValueChange={(value) => change({ cause: value === NONE ? "" : value })}><SelectTrigger id="wrong-cause" className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={NONE}>Não informar</SelectItem>{ERROR_CAUSES.map((cause) => <SelectItem key={cause} value={cause}>{cause}</SelectItem>)}</SelectContent></Select></div>
          </div> : null}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => { if (!editing) writeDraft(null); setForm(null); }}>{editing ? "Cancelar" : "Descartar"}</Button><Button onClick={save}>Salvar questão</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewing !== undefined} onOpenChange={(isOpen) => { if (!isOpen) setQueue(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader><DialogTitle className="font-serif text-2xl">Questão {position + 1} de {queue?.length ?? 0}</DialogTitle><DialogDescription>{reviewing ? [reviewing.subject, reviewing.topic].filter(Boolean).join(" · ") : ""}</DialogDescription></DialogHeader>
          {reviewing ? <div className="min-w-0 space-y-4">
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap"><RichText text={reviewing.question} marks={reviewing.questionMarks} /></p>
            {revealed ? <><Answer item={reviewing} /><div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-11 rounded-xl" onClick={() => answer(false)}>Errei de novo</Button><Button className="h-11 rounded-xl" onClick={() => answer(true)}>Acertei</Button></div></> : <Button className="h-auto min-h-11 w-full rounded-xl whitespace-normal" onClick={() => setRevealed(true)}>Já respondi, mostrar explicação</Button>}
          </div> : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(isOpen) => { if (!isOpen) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir esta questão?</AlertDialogTitle><AlertDialogDescription>A questão e a explicação serão apagadas deste navegador.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { if (deleting) removeWrongQuestion(deleting.id); setDeleting(null); }}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
