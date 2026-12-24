import { useState } from "react";
import { incidence } from "@/data/incidence";
import { cn } from "@/lib/utils";

const decimal = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function IncidencePanel() {
  const [selected, setSelected] = useState("portugues");
  const group = incidence.find((item) => item.id === selected) ?? incidence[0];
  if (!group) return null;
  const rows = group.rows.filter((row) => row.exams > 0);
  const absent = group.rows.filter((row) => row.exams === 0);
  const max = Math.max(...rows.map((row) => row.average));
  return (
    <section className="mb-5 rounded-[22px] border bg-card p-5 sm:p-6" aria-labelledby="incidence-title">
      <h2 id="incidence-title" className="font-serif text-2xl font-semibold">O que mais cai</h2>
      <p className="mt-1 text-sm text-muted-foreground">Média de questões por prova, no tamanho da prova do CRC-PE. Base: {group.items} questões de {group.exams} provas da Quadrix, de 2022 a 2026.</p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Escolher disciplina">
        {incidence.map((item) => <button key={item.id} type="button" aria-pressed={item.id === group.id} onClick={() => setSelected(item.id)} className={cn("rounded-full border px-4 py-2 text-xs font-semibold transition-colors", item.id === group.id ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground")}>{item.label}</button>)}
      </div>
      <ol className="mt-5 space-y-4">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-4"><p className="min-w-0 text-sm font-medium">{row.label}</p><p className="shrink-0 text-sm font-semibold tabular-nums">{row.average < 0.1 ? "menos de 0,1" : decimal(row.average)}</p></div>
            <div className="mt-1.5 h-2 rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(1.5, (row.average / max) * 100)}%` }} /></div>
            <p className="mt-1 text-xs text-muted-foreground">Caiu em {row.exams} de {group.exams} provas</p>
          </li>
        ))}
      </ol>
      {absent.length ? <p className="mt-5 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Estão no edital, mas não caíram nessas provas:</span> {absent.map((row) => row.label).join("; ")}.</p> : null}
      <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
        {group.id === "legislacao" ? "A média considera só as provas cujo edital incluía cada norma. A lei e o regimento eram os de cada conselho. " : ""}
        {group.id === "especificos" ? "A média considera as provas em que cada disciplina apareceu. Controles e auditoria, gestão documental e atendimento ficaram de fora: caíram em só duas ou três provas. " : ""}
        {group.id === "informatica" ? "Nuvem, senhas, backup e inteligência artificial ganharam espaço no edital do CRC-PE, então podem cair mais do que aqui. " : ""}
        Classificação feita pela leitura do enunciado, com alguma margem de erro. Mostra o passado da banca, não prevê a sua prova.
      </p>
    </section>
  );
}
