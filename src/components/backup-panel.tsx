import { useRef } from "react";
import { Download, FileJson, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStudy } from "@/lib/study-store";
import { backupFromState, deliverFile, sessionsToCsv } from "@/lib/study-utils";

export function BackupPanel() {
  const { state, importState } = useStudy();
  const fileInput = useRef<HTMLInputElement>(null);

  async function exportJson() {
    const blob = new Blob([JSON.stringify(backupFromState(state), null, 2)], { type: "application/json" });
    await deliverFile(blob, "backup-clara-estudos.json");
    toast.success("Backup JSON preparado.");
  }

  async function exportCsv() {
    const blob = new Blob([sessionsToCsv(state)], { type: "text/csv;charset=utf-8" });
    await deliverFile(blob, "historico-estudos.csv");
    toast.success("Histórico CSV preparado.");
  }

  function readBackup(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (!importState(parsed)) throw new Error("Formato inválido");
        toast.success("Backup restaurado com sucesso.");
      } catch {
        toast.error("Não reconheci esse backup. Escolha o JSON exportado pelo painel antigo ou pelo Clara.");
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
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => void exportJson()}><Download className="shrink-0" /><span className="text-left"><span className="block">Backup completo</span><span className="block text-xs font-normal text-muted-foreground">Arquivo JSON</span></span></Button>
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => void exportCsv()}><FileSpreadsheet className="shrink-0" /><span className="text-left"><span className="block">Histórico de estudos</span><span className="block text-xs font-normal text-muted-foreground">Planilha CSV</span></span></Button>
        <Button variant="outline" className="h-auto justify-start rounded-xl px-4 py-3 whitespace-normal" onClick={() => fileInput.current?.click()}><Upload className="shrink-0" /><span className="text-left"><span className="block">Restaurar backup</span><span className="block text-xs font-normal text-muted-foreground">Substitui os dados atuais</span></span></Button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" aria-label="Escolher arquivo de backup JSON" onChange={(event) => readBackup(event.target.files?.[0])} />
      </div>
    </section>
  );
}
