import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TopicSearch } from "@/components/topic-search";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import { EXAM_LABELS, type ExamId, type StudyTopic } from "@/lib/study-types";
import { getNextTopic } from "@/lib/study-utils";

const topics = topicSets.topics as StudyTopic[];

function groupBySection(items: StudyTopic[]) {
  const groups = new Map<string, StudyTopic[]>();
  for (const topic of items) {
    const key = `${topic.group}|${topic.section}`;
    groups.set(key, [...(groups.get(key) ?? []), topic]);
  }
  return [...groups.entries()];
}

/** Busca e seleção usam a mesma escolha salva, por isso nunca mostram blocos diferentes. */
export function TopicPicker({ onSelect }: { onSelect: (topic: StudyTopic) => void }) {
  const { state, setPreferredExam } = useStudy();
  const exam = state.preferredExam;
  const current = getNextTopic(topics, state);
  const groups = groupBySection(topics.filter((topic) => topic.exam === exam));

  return (
    <div className="mb-5 space-y-4">
      <TopicSearch onSelect={onSelect} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="picker-exam">Ou selecione a trilha</Label>
          <Select value={exam} onValueChange={(value) => setPreferredExam(value as ExamId)}>
            <SelectTrigger id="picker-exam" className="h-11 rounded-xl bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(EXAM_LABELS).map(([id, label]) => {
              const empty = !topics.some((topic) => topic.exam === id);
              return <SelectItem key={id} value={id} disabled={empty}>{label}{empty ? " (sem tópicos)" : ""}</SelectItem>;
            })}</SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="picker-topic">{state.timer ? "Assunto do próximo bloco" : "Assunto do bloco"}</Label>
          <Select
            value={current?.exam === exam ? current.id : ""}
            disabled={!groups.length}
            onValueChange={(id) => {
              const topic = topics.find((item) => item.id === id);
              if (topic) onSelect(topic);
            }}
          >
            <SelectTrigger id="picker-topic" className="h-auto min-h-11 rounded-xl bg-card text-left whitespace-normal"><SelectValue placeholder={groups.length ? "Escolha um assunto" : "Esta trilha ainda não tem tópicos"} /></SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">{groups.map(([key, items]) => (
              <SelectGroup key={key}>
                <SelectLabel>{items[0]?.section}</SelectLabel>
                {items.map((topic) => <SelectItem key={topic.id} value={topic.id} className="py-2"><span className="line-clamp-2 text-left">{topic.title}{state.done[topic.id] ? " · estudado" : ""}</span></SelectItem>)}
              </SelectGroup>
            ))}</SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
