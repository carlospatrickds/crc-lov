import { isExamOpen } from "@/lib/exam-calendar";
import type { StudyProfile } from "@/lib/study-types";

export type PlanPhase = { title: string; date: string; focus: string; split: string; tasks: string[] };
export type StudyPlan = { label: string; phases: PlanPhase[]; weekly: string[] };

function withoutUfpe(phase: PlanPhase): PlanPhase {
  return { ...phase, focus: phase.focus.replace(/ \+ .*UFPE.*$/, ""), split: "100% CRC-PE", tasks: phase.tasks.filter((task) => !task.includes("UFPE")) };
}

const firstPhase: Record<StudyProfile, PlanPhase> = {
  adm: {
    title: "Fase 1 · Base e cobertura do edital",
    date: "20/12/2026 a 24/01/2027",
    focus: "CRC-PE Analista + manutenção da UFPE",
    split: "80% CRC-PE · 20% UFPE",
    tasks: [
      "Administração e planejamento; gestão de processos e qualidade; controles e auditoria.",
      "Gestão documental, comunicação, licitações, contratos e atendimento ao usuário.",
      "Manter contato com Administração, legislação do servidor e Português da UFPE.",
      "Fazer questões desde o início e uma redação semanal de 20 a 30 linhas.",
    ],
  },
  ass: {
    title: "Fase 1 · Base e cobertura do edital",
    date: "20/12/2026 a 24/01/2027",
    focus: "CRC-PE · Assistente Administrativo",
    split: "100% CRC-PE",
    tasks: [
      "Português, Raciocínio Lógico, Matemática e Informática.",
      "Ética, legislação, LGPD, LAI, Decreto-Lei nº 9.295/1946 e Regimento do CRC-PE.",
      "Administração, atendimento, comunicação, protocolo, documentos, materiais e suprimentos.",
      "Pequenas leituras de Atualidades para a prova discursiva.",
    ],
  },
  con: {
    title: "Fase 1 · Base simultânea e cobertura inicial",
    date: "20/12/2026 a 24/01/2027",
    focus: "CRC-PE Contador + UFPE Contador",
    split: "80% CRC-PE · 20% UFPE",
    tasks: [
      "Fundamentos de contabilidade, escrituração, ética profissional e CASP.",
      "Orçamento, administração financeira, demonstrações, controles e prestação de contas.",
      "Revisar Contabilidade Geral, análise das demonstrações e custos na UFPE.",
      "Manter Português, Raciocínio Lógico, Informática e legislação complementar.",
    ],
  },
};

const secondTasks: Record<StudyProfile, string[]> = {
  adm: [
    "Aprofundar Administração, processos, qualidade, controles, auditoria e gestão documental.",
    "Rodízio semanal entre específicos, Português, Raciocínio, Informática e complementares.",
    "Redirecionar tempo para disciplinas abaixo de 70% de acerto.",
    "Uma redação semanal, com treino de 20 a 30 linhas.",
  ],
  ass: [
    "Consolidar os cinco blocos específicos e fechar lacunas dos conhecimentos básicos.",
    "Aumentar a proporção de questões e revisar erros em D+1, D+7 e D+30.",
    "Fazer um simulado semanal e analisar cada erro.",
    "Produzir uma redação por semana e revisar Atualidades.",
  ],
  con: [
    "Aprofundar escrituração, CASP, orçamento, demonstrações, controles, auditoria e ética.",
    "Manter revisão pontual da UFPE sem retirar o tempo do CRC-PE.",
    "Rodízio entre fundamentos, CASP, orçamento, demonstrações, ética e simulados.",
    "Uma redação semanal e revisão sistemática dos erros.",
  ],
};

const finalTasks: Record<StudyProfile, string[]> = {
  adm: [
    "Revisar processos, qualidade, controles, auditoria, documentos e Lei nº 14.133/2021.",
    "Fazer simulados de 60 questões no tempo previsto e corrigir cada erro.",
    "Treinar a discursiva em 20 a 30 linhas.",
    "Na véspera, apenas revisão leve, logística e descanso.",
  ],
  ass: [
    "Revisar o caderno de erros e a legislação essencial.",
    "Fazer simulados de 60 questões e corrigir cada erro, sem apenas conferir o gabarito.",
    "Treinar a discursiva em tempo controlado e revisar Atualidades.",
    "Na véspera, revisão leve, logística e descanso.",
  ],
  con: [
    "Revisar fórmulas, lançamentos, demonstrações, MCASP, NBC TSP, Lei nº 4.320/1964 e LRF.",
    "Fazer simulados de 60 questões com análise dos erros por assunto.",
    "Treinar a discursiva em 20 a 30 linhas.",
    "Na véspera, revisão leve, sem iniciar assunto novo.",
  ],
};

const weekly: Record<StudyProfile, string[]> = {
  adm: ["Administração e planejamento", "Processos e qualidade", "Controles e auditoria", "Documentos, comunicação e licitações", "Atendimento, legislação e informática", "Questões mistas, simulado e redação"],
  ass: ["Português e interpretação", "Raciocínio Lógico e Matemática", "Informática", "Legislação e Ética", "Administração e Atendimento", "Documentos, Protocolo, Materiais e simulado"],
  con: ["Fundamentos e escrituração", "Contabilidade aplicada ao setor público", "Orçamento e administração financeira", "Demonstrações e prestação de contas", "Ética, legislação e controles", "Questões mistas, simulado e redação"],
};

export function getStudyPlan(profile: StudyProfile): StudyPlan {
  return {
    label: profile === "adm" ? "Analista / Administrador" : profile === "ass" ? "Assistente Administrativo" : "Contador",
    phases: [
      isExamOpen("UFPE") ? firstPhase[profile] : withoutUfpe(firstPhase[profile]),
      { title: "Fase 2 · Aprofundamento e consolidação", date: "25/01/2027 a 24/03/2027", focus: "CRC-PE · foco principal", split: "100% CRC-PE", tasks: isExamOpen("UFPE") ? secondTasks[profile] : secondTasks[profile].filter((task) => !task.includes("UFPE")) },
      { title: "Fase 3 · Reta final e revisão", date: "25/03/2027 a 03/04/2027", focus: "Revisão e simulados", split: "100% revisão e questões", tasks: finalTasks[profile] },
    ],
    weekly: weekly[profile],
  };
}
