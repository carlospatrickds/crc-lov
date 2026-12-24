import { useRef, useState } from "react";
import { Download, FileJson, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { mergeStates, normalizeState, useStudy } from "@/lib/study-store";
import type { StudyState } from "@/lib/study-types";
import { backupFromState, deliverFile, sessionsToCsv } from "@/lib/study-utils";

export function BackupPanel() {
  const { state, importState, mergeState } = useStudy();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ data: unknown; incoming: StudyState } | null>(null);
  const newWrong = pending ? mergeStates(state, pending.incoming).wrongQuestions.length - state.wrongQuestions.length : 0;
  const newSessions = pending ? mergeStates(state, pending.incoming).sessions.length - state.sessions.length : 0;

  async function exportJson() {
    const blob = new Blob([JSON.stringify(backupFromState(state), null, 2)], { type: "application/json" });
    await deliverFile(blob, "backup-crc-pe-estudos.json");
    toast.success(state.wrongQuestions.length ? `Backup preparado, com ${state.wrongQuestions.length} ${state.wrongQuestions.length === 1 ? "questão que você errou" : "questões que você errou"}.` : "Backup JSON preparado.");
  }

  async function exportCsv() {
    const blob = new Blob([sessionsToCsv(state)], { type: "text/csv;charset=utf-8" });
    await deliverFile(blob, "historico-estudos.csv");
    toast.success("Histórico CSV preparado.");
  }

  function restore(data: unknown) {
    if (importState(data)) toast.success("Dados importados com sucesso.");
    else toast.error("Não reconheci esse backup. Escolha o JSON exportado pelo painel antigo ou por este.");
  }

  function readBackup(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        const raw = parsed as { sessions?: unknown; done?: unknown } | null;
        const hasData = state.sessions.length > 0 || state.wrongQuestions.length > 0 || Object.values(state.done).some(Boolean) || Object.values(state.notes).some((notes) => notes.length > 0);
        if (hasData && Array.isArray(raw?.sessions) && raw.done && typeof raw.done === "object") setPending({ data: parsed, incoming: normalizeState(parsed) });
        else restore(parsed);
      } catch {
        toast.error("Não reconheci esse backup. Escolha o JSON exportado pelo painel antigo ou por este.");
      }
      if (fileInput.current) fileInput.current.value = "";
    };
    reader.onerror = () => toast.error("Não foi possível ler o arquivo.");
    reader.readAsText(file);
  }

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="backup-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><FileJson className="size-5" /></span>
        <div><h2 id="backup-title" className="font-serif text-2xl font-semibold">Seus dados, com você</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Exporte uma cópia ou restaure o backup do painel original. A importação aceita o mesmo formato de antes.</p></div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => void exportJson()}><Download className="shrink-0" /><span className="text-left"><span className="block">Salvar meus dados</span><span className="block text-xs font-normal text-muted-foreground">Arquivo JSON</span></span></Button>
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => void exportCsv()}><FileSpreadsheet className="shrink-0" /><span className="text-left"><span className="block">Histórico de estudos</span><span className="block text-xs font-normal text-muted-foreground">Planilha CSV</span></span></Button>
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => fileInput.current?.click()}><Upload className="shrink-0" /><span className="text-left"><span className="block">Importar dados</span><span className="block text-xs font-normal text-muted-foreground">Junta ou substitui</span></span></Button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" aria-label="Escolher arquivo de backup JSON" onChange={(event) => readBackup(event.target.files?.[0])} />
      </div>
      <AlertDialog open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Como quer importar?</AlertDialogTitle><AlertDialogDescription>O arquivo tem {pending?.incoming.sessions.length ?? 0} sessões, e {newSessions} ainda não {newSessions === 1 ? "está" : "estão"} aqui. Questões que você errou: {pending?.incoming.wrongQuestions.length ?? 0} no arquivo, {newWrong} {newWrong === 1 ? "nova" : "novas"}. Juntar soma as duas histórias, sem repetir. Substituir apaga o que está neste navegador.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="border border-input bg-background! text-foreground! shadow-none hover:bg-accent!" onClick={() => { if (pending) restore(pending.data); setPending(null); }}>Substituir tudo</AlertDialogAction>
            <AlertDialogAction onClick={() => { if (pending) { mergeState(pending.incoming); toast.success(`Dados juntados. Sessões novas: ${newSessions}. Questões novas: ${newWrong}.`); } setPending(null); }}>Juntar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
