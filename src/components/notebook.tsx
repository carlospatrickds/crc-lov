import { useState } from "react";
import { BookMarked, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useStudy } from "@/lib/study-store";
import type { NoteCategory } from "@/lib/study-types";

const topicOptions: Record<NoteCategory, string[]> = {
  quadrix: ["Matemática básica", "Razão, proporção e regra de três", "Porcentagem", "Equações e funções", "PA e PG", "Análise combinatória", "Probabilidade", "Raciocínio lógico", "Estatística e gráficos", "Matemática financeira", "Geral / formato da prova"],
  portuguese: ["Interpretação e compreensão", "Sintaxe da oração e do período", "Reescrita e equivalência", "Concordância", "Coesão, coerência e conectivos", "Semântica e vocabulário", "Pontuação", "Regência e crase", "Classes de palavras", "Ortografia e verbos", "Outro assunto do edital"],
  administration: ["Gestão estratégica", "Planejamento estratégico, tático e operacional", "Funções administrativas", "Gestão da qualidade", "Ferramentas da qualidade", "OSM", "Estrutura e departamentalização", "Liderança e motivação", "Gestão de processos", "Processo decisório", "Outro assunto do edital"],
  accounting: ["Fundamentos, patrimônio e fatos contábeis", "Escrituração, partidas dobradas e balancete", "Balanço Patrimonial", "DRE, receitas e despesas", "DFC e outras demonstrações", "CPC, NBC e ITG 2000", "MCASP e NBC TSP", "PCASP", "Procedimentos contábeis patrimoniais", "DCASP", "Receita e despesa pública", "Controles, auditoria e prestação de contas", "Outro assunto do edital"],
  crcAnalyst: ["Planejamento e indicadores", "Gestão de processos e qualidade", "Controles administrativos e auditoria", "Gestão documental e comunicação", "Licitações e contratos · Lei nº 14.133/2021", "Atendimento e apoio a reuniões", "Legislação / artigo específico"],
  logic: ["Análise combinatória", "Proposições e conectivos", "Negação e equivalência lógica", "Argumentação, dedução e indução", "Diagramas lógicos e conjuntos", "Probabilidade", "Razão, proporção e porcentagem", "Equações e funções", "PA e PG", "Estatística e gráficos", "Matemática financeira"],
  informatics: ["Hardware, software e periféricos", "Windows 11", "Microsoft 365 e Google Workspace", "Redes, internet e intranet", "Navegadores, e-mail e buscas", "Arquivos, nuvem e backup", "Segurança da informação", "Inteligência artificial generativa", "Outro assunto do edital"],
};

const kindOptions = ["Padrão observado", "Estratégia de resolução", "Armadilha / erro recorrente", "Regra ou conceito importante", "Questão para revisar"];

export function Notebook({ category, title = "Meu caderno de observações" }: { category: NoteCategory; title?: string }) {
  const { state, addNote, removeNote } = useStudy();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(topicOptions[category][0] ?? "Geral");
  const [kind, setKind] = useState(kindOptions[0] ?? "Padrão observado");
  const [source, setSource] = useState("");
  const [text, setText] = useState("");
  const notes = state.notes[category];

  function submit() {
    if (!text.trim()) {
      toast.error("Escreva a observação antes de salvar.");
      return;
    }
    addNote(category, { topic, kind, text: text.trim(), source: source.trim() });
    setText("");
    setSource("");
    setOpen(false);
    toast.success("Anotação guardada no caderno.");
  }

  return (
    <section className="mt-5 rounded-2xl border bg-card p-5" aria-labelledby={`notebook-${category}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary"><BookMarked className="size-4" /></span>
          <div><h3 id={`notebook-${category}`} className="font-semibold">{title}</h3><p className="text-xs text-muted-foreground">{notes.length} {notes.length === 1 ? "registro" : "registros"}</p></div>
        </div>
        <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setOpen((value) => !value)} aria-expanded={open}><Plus className="size-4" />Nova anotação</Button>
      </div>
      {open ? (
        <div className="mt-5 grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Assunto</Label><Select value={topic} onValueChange={setTopic}><SelectTrigger className="bg-card"><SelectValue /></SelectTrigger><SelectContent>{topicOptions[category].map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>Tipo de registro</Label><Select value={kind} onValueChange={setKind}><SelectTrigger className="bg-card"><SelectValue /></SelectTrigger><SelectContent>{kindOptions.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor={`source-${category}`}>Fonte <span className="font-normal text-muted-foreground">(opcional)</span></Label><Input id={`source-${category}`} className="bg-card" value={source} onChange={(event) => setSource(event.target.value)} placeholder="Ex.: Quadrix · órgão/ano · questão 12" /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor={`text-${category}`}>O que você percebeu?</Label><Textarea id={`text-${category}`} className="min-h-24 bg-card" value={text} onChange={(event) => setText(event.target.value)} placeholder="Registre a regra, a dúvida ou como evitar o erro da próxima vez." /></div>
          <div className="flex gap-2 sm:col-span-2"><Button className="rounded-xl" onClick={submit}>Salvar anotação</Button><Button variant="ghost" className="rounded-xl" onClick={() => setOpen(false)}>Cancelar</Button></div>
        </div>
      ) : null}
      <div className="mt-4 space-y-3">
        {notes.length === 0 ? <p className="rounded-xl border border-dashed px-4 py-5 text-sm text-muted-foreground">Nenhuma anotação ainda. Registre apenas o que ajudar você na próxima revisão.</p> : null}
        {[...notes].reverse().map((note) => (
          <article key={note.id} className="rounded-xl border p-4">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-semibold text-primary">{note.topic} · {note.kind}</p><p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{note.text}</p><p className="mt-2 text-xs text-muted-foreground">{note.source || "Fonte não informada"} · {note.date}</p></div>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground" aria-label={`Excluir anotação sobre ${note.topic}`}><Trash2 className="size-4" /></Button></AlertDialogTrigger>
                <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir esta anotação?</AlertDialogTitle><AlertDialogDescription>Essa ação remove o registro do caderno. Você ainda terá uma cópia se tiver exportado seu backup.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Manter</AlertDialogCancel><AlertDialogAction onClick={() => { removeNote(category, note.id); toast.success("Anotação excluída."); }}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
              </AlertDialog>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
