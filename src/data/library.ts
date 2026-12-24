import regimentoPdf from "@/assets/regimento-interno-crcpe.pdf.asset.json";
import eticaPdf from "@/assets/decreto-1171-1994-codigo-etica.pdf.asset.json";
import decretoLeiPdf from "@/assets/decreto-lei-9295-1946.pdf.asset.json";
import improbidadePdf from "@/assets/lei-8429-1992-improbidade-administrativa.pdf.asset.json";

const pdfUrl = (asset: { url: string; original_filename: string }) =>
  import.meta.env["VITE_GITHUB_PAGES"] === "true"
    ? `${import.meta.env.BASE_URL}legislacao/${asset.original_filename}`
    : asset.url;

export type LibraryItem = {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  description: string;
  details: string;
  pdfUrl?: string;
  officialUrl: string;
  readingKey: string;
  quizSlug?: "regimento" | "etica" | "decreto-lei";
  accent: string;
};

export const libraryItems: LibraryItem[] = [
  {
    slug: "regimento",
    title: "Regimento Interno do CRC-PE",
    shortTitle: "Regimento CRC-PE",
    category: "Legislação CFC/CRC",
    description: "Estrutura, competências e funcionamento do Conselho Regional de Contabilidade de Pernambuco.",
    details: "28 páginas · Resolução CRC/PE nº 358/2017",
    pdfUrl: pdfUrl(regimentoPdf),
    officialUrl: "https://cfc.org.br/",
    readingKey: "regimentoLido",
    quizSlug: "regimento",
    accent: "sage",
  },
  {
    slug: "etica",
    title: "Decreto nº 1.171/1994 · Código de Ética",
    shortTitle: "Código de Ética",
    category: "Ética no serviço público",
    description: "Deveres, vedações e penalidades do servidor público, com atenção aos trechos revogados.",
    details: "Texto fornecido · alterações indicadas no documento",
    pdfUrl: pdfUrl(eticaPdf),
    officialUrl: "https://www.planalto.gov.br/ccivil_03/decreto/d1171.htm",
    readingKey: "codigoEticaLido",
    quizSlug: "etica",
    accent: "ochre",
  },
  {
    slug: "decreto-lei",
    title: "Decreto-Lei nº 9.295/1946 · Sistema CFC/CRC",
    shortTitle: "Decreto-Lei 9.295",
    category: "Legislação CFC/CRC",
    description: "Organização dos Conselhos, registro, fiscalização, atribuições profissionais e penalidades.",
    details: "Texto compilado · Leis nº 12.249/2010 e nº 14.039/2020",
    pdfUrl: pdfUrl(decretoLeiPdf),
    officialUrl: "https://www.planalto.gov.br/ccivil_03/decreto-lei/del9295.htm",
    readingKey: "dl9295Lido",
    quizSlug: "decreto-lei",
    accent: "blue",
  },
  {
    slug: "lgpd",
    title: "Lei nº 13.709/2018 · Proteção de Dados Pessoais",
    shortTitle: "LGPD",
    category: "Administração pública",
    description: "Princípios, direitos e responsabilidades no tratamento de dados pessoais.",
    details: "Texto compilado oficial · requer conexão com a internet",
    officialUrl: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
    readingKey: "lgpdLido",
    accent: "lilac",
  },
  {
    slug: "improbidade",
    title: "Lei nº 8.429/1992 · Improbidade Administrativa",
    shortTitle: "Improbidade",
    category: "Administração pública",
    description: "Disposições gerais, atos de improbidade, sanções e procedimentos, incluindo as mudanças de 2021.",
    details: "Texto compilado · atenção à Lei nº 14.230/2021",
    pdfUrl: pdfUrl(improbidadePdf),
    officialUrl: "https://www.planalto.gov.br/ccivil_03/leis/l8429.htm",
    readingKey: "improbidadeLida",
    accent: "rose",
  },
];

export function getLibraryItem(slug: string) {
  return libraryItems.find((item) => item.slug === slug || item.quizSlug === slug);
}
