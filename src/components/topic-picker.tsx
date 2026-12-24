import { useState } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TopicSearch } from "@/components/topic-search";
import { topicSets } from "@/data/topics";
import { useStudy } from "@/lib/study-store";
import type { StudyTopic } from "@/lib/study-types";
import { openExams } from "@/lib/exam-calendar";
import { estimatedQuestions, groupName, questionsLabel } from "@/lib/exam-weight";
import { elapsedForTimer, formatMinutes, getCurrentTopic, sessionFromTimer } from "@/lib/study-utils";

const topics = topicSets.topics as StudyTopic[];

const disciplineKey = (topic: StudyTopic) => `${topic.group}|${topic.section}`;
const withoutNumber = (value: string) => value.replace(/^\d+(\.\d+)*\s+(—\s+)?/, "");

/** Busca, trilha, disciplina e assunto leem e gravam a mesma escolha: a tela nunca mostra dois blocos diferentes. */
export function TopicPicker() {
  const { state, setSelectedTopic, setTimer, addSession } = useStudy();
  const [pending, setPending] = useState<StudyTopic | null>(null);
  const current = getCurrentTopic(topics, state);
  const exam = current?.exam ?? state.preferredExam;
  const examTopics = topics.filter((topic) => topic.exam === exam);
  const disciplineTopics = current ? examTopics.filter((topic) => disciplineKey(topic) === disciplineKey(current)) : [];
  const groups = [...new Set(examTopics.map((topic) => topic.group))];
  const estimate = current ? estimatedQuestions(exam, current.group, current.section) : null;
  const openMinutes = state.timer ? Math.floor(elapsedForTimer(state.timer) / 60) : 0;

  function apply(topic: StudyTopic) {
    setSelectedTopic(topic);
    toast.success(`Bloco alterado: ${withoutNumber(topic.title)}`);
  }

  function choose(topic: StudyTopic | undefined) {
    if (!topic || topic.id === current?.id) return;
    if (state.timer && openMinutes >= 1) { setPending(topic); return; }
    // Menos de um minuto não chega a ser estudo: troca direto.
    if (state.timer) setTimer(null);
    apply(topic);
  }

  function saveAndSwitch() {
    if (!pending) return;
    if (state.timer && current) addSession(sessionFromTimer(state.timer, current));
    setTimer(null);
    apply(pending);
    setPending(null);
  }

  const firstPending = (items: StudyTopic[]) => items.find((topic) => !state.done[topic.id]) ?? items[0];

  return (
    <div className="mb-5 space-y-4">
      <TopicSearch onSelect={choose} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="picker-exam">Ou selecione a trilha</Label>
          <Select value={exam} onValueChange={(value) => choose(firstPending(topics.filter((topic) => topic.exam === value)))}>
            <SelectTrigger id="picker-exam" className="h-11 rounded-xl bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{openExams().map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="picker-discipline">Disciplina</Label>
          <Select value={current ? disciplineKey(current) : ""} onValueChange={(key) => choose(firstPending(examTopics.filter((topic) => disciplineKey(topic) === key)))}>
            <SelectTrigger id="picker-discipline" className="h-auto min-h-11 rounded-xl bg-card text-left whitespace-normal"><SelectValue placeholder="Escolha uma disciplina" /></SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">{groups.map((group) => {
              const items = examTopics.filter((topic) => topic.group === group);
              return (
                <SelectGroup key={group}>
                  <SelectLabel>{[withoutNumber(groupName(group)), questionsLabel(exam, group)].filter(Boolean).join(" · ")}</SelectLabel>
                  {items.filter((topic, index) => items.findIndex((item) => item.section === topic.section) === index).map((topic) => <SelectItem key={disciplineKey(topic)} value={disciplineKey(topic)} className="py-2">{withoutNumber(topic.section)}</SelectItem>)}
                </SelectGroup>
              );
            })}</SelectContent>
          </Select>
          {current && estimate ? <p className="text-xs text-muted-foreground"><span className="font-semibold text-primary">≈ {estimate} questões na prova</span> · valor estimado</p> : null}
          {current && questionsLabel(exam, current.group) ? <p className="text-xs text-muted-foreground">{withoutNumber(groupName(current.group))}: {questionsLabel(exam, current.group)}</p> : null}
        </div>
        <div className="min-w-0 space-y-2 sm:col-span-2">
          <Label htmlFor="picker-topic">Assunto do bloco</Label>
          <Select value={current?.id ?? ""} onValueChange={(id) => choose(topics.find((topic) => topic.id === id))}>
            <SelectTrigger id="picker-topic" className="h-auto min-h-11 rounded-xl bg-card text-left whitespace-normal"><SelectValue placeholder="Escolha um assunto" /></SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">{disciplineTopics.map((topic) => <SelectItem key={topic.id} value={topic.id} className="py-2"><span className="line-clamp-2 text-left">{topic.title}{state.done[topic.id] ? " · estudado" : ""}</span></SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <AlertDialog open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Trocar o bloco em andamento?</AlertDialogTitle><AlertDialogDescription>Você já estudou {formatMinutes(openMinutes)} de “{current ? withoutNumber(current.title) : ""}”. Esse tempo fica registrado nas suas horas antes da troca.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Continuar o atual</AlertDialogCancel><AlertDialogAction onClick={saveAndSwitch}>Registrar e trocar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
