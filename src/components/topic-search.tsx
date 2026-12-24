import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { Check, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { EXAM_LABELS, type StudyTopic } from "@/lib/study-types";
import { openTopics } from "@/lib/exam-calendar";
import { searchTopics } from "@/lib/study-utils";
import { cn } from "@/lib/utils";

const topics = topicSets.topics as StudyTopic[];
const LIMIT = 8;

export function TopicSearch({ onSelect, className }: { onSelect: (topic: StudyTopic) => void; className?: string }) {
  const { state } = useStudy();
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchTopics(openTopics(topics), query, state.preferredExam, state.done), [query, state.preferredExam, state.done]);
  const visible = results.slice(0, LIMIT);
  const expanded = open && query.trim().length > 0;

  function choose(topic: StudyTopic) {
    onSelect(topic);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (!expanded || !visible.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => (index + 1) % visible.length); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => (index - 1 + visible.length) % visible.length); }
    if (event.key === "Enter") {
      event.preventDefault();
      const topic = visible[active];
      if (topic) choose(topic);
    }
  }

  return (
    <div className={cn("relative space-y-2", className)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <Label htmlFor={`${id}-input`}>Pesquise o que quer estudar</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={`${id}-input`}
          type="search"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-activedescendant={expanded && visible.length ? `${id}-${active}` : undefined}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Ex.: crase, licitações, probabilidade…"
          className="h-12 rounded-xl bg-card pl-10 text-base"
        />
      </div>
      {expanded ? (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-lg">
          <ul id={`${id}-list`} role="listbox" aria-label="Tópicos encontrados" className="max-h-[50dvh] overflow-y-auto p-2">
            {visible.map((topic, index) => (
              <li
                key={topic.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(topic)}
                className={cn("cursor-pointer rounded-xl px-3 py-2.5", index === active && "bg-accent text-accent-foreground")}
              >
                <p className="line-clamp-2 text-sm font-medium">{topic.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><span className="line-clamp-1">{EXAM_LABELS[topic.exam]} · {topic.section}</span>{state.done[topic.id] ? <span className="inline-flex shrink-0 items-center gap-1 text-primary"><Check className="size-3" />estudado</span> : null}</p>
              </li>
            ))}
          </ul>
          <p className="border-t px-4 py-2.5 text-xs text-muted-foreground" role="status">
            {results.length === 0 ? "Nenhum tópico encontrado. Tente outra palavra." : results.length > LIMIT ? `Mostrando ${LIMIT} de ${results.length}. Digite mais uma palavra para refinar.` : `${results.length} ${results.length === 1 ? "tópico encontrado" : "tópicos encontrados"}`}
          </p>
        </div>
      ) : null}
    </div>
  );
}
