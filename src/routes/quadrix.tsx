import { createFileRoute } from "@tanstack/react-router";
import { BookMarked, Search, Target } from "lucide-react";
import { useMemo } from "react";
import { PageHeader } from "@/components/app-shell";
import { IncidencePanel } from "@/components/incidence-panel";
import { PriorityGuide } from "@/components/priority-guide";
import { Notebook } from "@/components/notebook";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyses } from "@/data/analyses";
import type { NoteCategory } from "@/lib/study-types";
import { cn } from "@/lib/utils";

type RadarSearch = { q?: string | undefined; role?: string | undefined; section?: string | undefined };
const categoryMap: Record<string, NoteCategory> = { matematica: "quadrix", portugues: "portuguese", administracao: "administration", "analista-especifico": "crcAnalyst", contabilidade: "accounting", logica: "logic", informatica: "informatics" };
const roleLabels: Record<string, string> = { all: "Todos os cargos", analista: "Analista Administrativo", assistente: "Assistente Administrativo", contador: "Contador" };

function textOnly(html: string) {
  return html.replace(/<[^>]*>/g, " ").toLocaleLowerCase("pt-BR");
}

export const Route = createFileRoute("/quadrix")({
  validateSearch: (search: Record<string, unknown>): RadarSearch => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["role"] === "string" && search["role"] ? { role: search["role"] } : {}),
    ...(typeof search["section"] === "string" && search["section"] ? { section: search["section"] } : {}),
  }),
  head: () => ({ meta: [
    { title: "Raio-X Quadrix · CRC-PE" },
    { name: "description", content: "Análises das provas Quadrix, prioridades pedagógicas e cadernos de erros por disciplina." },
    { property: "og:title", content: "Raio-X Quadrix · CRC-PE" },
    { property: "og:description", content: "Consulte uma análise por vez e registre o que precisa revisar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: QuadrixPage,
});

function QuadrixPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const role = search.role ?? "all";
  const query = (search.q ?? "").toLocaleLowerCase("pt-BR");
  const matches = useMemo(() => analyses.filter((analysis) => {
    const roleMatches = role === "all" || analysis.roles.includes(role);
    const queryMatches = !query || `${analysis.title} ${textOnly(analysis.html)}`.toLocaleLowerCase("pt-BR").includes(query);
    return roleMatches && queryMatches;
  }), [role, query]);
  const selected = matches.find((analysis) => analysis.id === search.section) ?? matches[0];

  function update(next: Partial<RadarSearch>) {
    void navigate({ to: ".", search: (previous) => ({ ...previous, ...next }), replace: true });
  }

  return (
    <div>
      <PageHeader eyebrow="Banca organizadora" title="Raio-X Quadrix, sem excesso." description="Escolha uma disciplina por vez. As análises, fontes e ressalvas do material original estão preservadas, junto aos seus cadernos de observações." />
      <IncidencePanel />
      <PriorityGuide />

      <section className="mb-5 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative"><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" value={search.q ?? ""} onChange={(event) => update({ q: event.target.value || undefined })} className="h-11 rounded-xl pl-10" placeholder="Buscar probabilidade, liderança, auditoria…" aria-label="Pesquisar no Raio-X Quadrix" /></div>
        <Select value={role} onValueChange={(value) => update({ role: value === "all" ? undefined : value, section: undefined })}><SelectTrigger className="h-11 rounded-xl" aria-label="Filtrar por cargo"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(roleLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit min-w-0 rounded-2xl border bg-card p-3 xl:sticky xl:top-6">
          <p className="px-3 py-2 text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">Disciplinas</p>
          <div className="flex gap-2 overflow-x-auto pb-2 xl:flex-col xl:overflow-visible xl:pb-0">
            {analyses.map((analysis) => {
              const available = matches.some((item) => item.id === analysis.id);
              return <button key={analysis.id} type="button" disabled={!available} onClick={() => update({ section: analysis.id })} className={cn("flex min-w-[190px] items-center gap-2 rounded-xl px-3 py-3 text-left text-xs font-medium transition-colors xl:min-w-0", selected?.id === analysis.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground", !available && "hidden")}><Target className="size-3.5 shrink-0" /><span className="line-clamp-2">{analysis.title.replace(/^\d+\.\s*Raio-X Quadrix\s*[—-]?\s*/i, "")}</span></button>;
            })}
          </div>
          <p className="mt-3 border-t px-3 pt-3 text-[11px] leading-relaxed text-muted-foreground">As prioridades são pedagógicas. Elas não substituem o edital nem preveem a prova.</p>
        </aside>

        <div className="min-w-0">
          {selected ? <article className="rounded-[22px] border bg-card p-5 sm:p-7"><div className="mb-5 flex items-start gap-3"><span className="mt-1 grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><BookMarked className="size-4" /></span><div><p className="text-xs font-semibold text-primary">Leitura orientada</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Leia só a seção que ajudar seu próximo treino.</p></div></div><div className="legacy-content" dangerouslySetInnerHTML={{ __html: selected.html }} /></article> : <div className="grid min-h-80 place-items-center rounded-2xl border border-dashed bg-card p-8 text-center"><div><Search className="mx-auto size-6 text-muted-foreground" /><h2 className="mt-3 font-serif text-2xl font-semibold">Nenhuma seção encontrada</h2><p className="mt-2 text-sm text-muted-foreground">Tente outro termo ou escolha todos os cargos.</p></div></div>}
          {selected ? <Notebook category={categoryMap[selected.id] ?? "quadrix"} title={`Caderno · ${selected.title.replace(/^\d+\.\s*Raio-X Quadrix\s*[—-]?\s*/i, "")}`} /> : null}
        </div>
      </div>
    </div>
  );
}
