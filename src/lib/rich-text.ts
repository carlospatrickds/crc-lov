export const TEXT_STYLES = ["bold", "red", "blue", "mark"] as const;
export type TextStyle = (typeof TEXT_STYLES)[number];
/** Trecho com estilo. O texto continua puro, então busca, cópia e backups antigos seguem funcionando. */
export type TextMark = { start: number; end: number; style: TextStyle };
export type RichValue = { text: string; marks: TextMark[] };

export const STYLE_CLASS: Record<TextStyle, string> = {
  bold: "font-bold",
  red: "text-[#b3261e]",
  blue: "text-[#1d4ed8]",
  mark: "rounded-[3px] bg-[#ffe27a]",
};

/** Une trechos vizinhos do mesmo estilo e descarta os vazios. */
export function compactMarks(marks: TextMark[]): TextMark[] {
  const result: TextMark[] = [];
  for (const style of TEXT_STYLES) {
    let last: TextMark | undefined;
    for (const mark of marks.filter((item) => item.style === style && item.end > item.start).sort((a, b) => a.start - b.start)) {
      if (last && mark.start <= last.end) last.end = Math.max(last.end, mark.end);
      else { last = { ...mark }; result.push(last); }
    }
  }
  return result;
}

const without = (marks: TextMark[], start: number, end: number, styles: readonly TextStyle[]) => marks.flatMap((mark) => {
  if (!styles.includes(mark.style) || mark.end <= start || mark.start >= end) return [mark];
  return [{ ...mark, end: Math.min(mark.end, start) }, { ...mark, start: Math.max(mark.start, end) }].filter((part) => part.end > part.start);
});

/** Aplica o estilo; se o trecho todo já o tem, retira. Vermelho e azul não se misturam. */
export function toggleStyle(marks: TextMark[], start: number, end: number, style: TextStyle): TextMark[] {
  const covered = compactMarks(marks).some((mark) => mark.style === style && mark.start <= start && mark.end >= end);
  const cleared = without(marks, start, end, style === "red" || style === "blue" ? ["red", "blue"] : [style]);
  return compactMarks(covered ? cleared : [...cleared, { start, end, style }]);
}

export const clearStyles = (marks: TextMark[], start: number, end: number) => compactMarks(without(marks, start, end, TEXT_STYLES));

/** Troca um trecho do texto, como ao colar, e mantém os estilos do restante no lugar. */
export function replaceRange({ text, marks }: RichValue, start: number, end: number, insert: string): RichValue {
  const shift = insert.length - (end - start);
  const moved = marks.flatMap((mark) => [
    { ...mark, end: Math.min(mark.end, start) },
    { ...mark, start: Math.max(mark.start, end) + shift, end: mark.end + shift },
  ]).filter((mark) => mark.end > mark.start);
  // Colar no meio de um trecho pintado não deve quebrá-lo em dois.
  const inside = marks.filter((mark) => mark.start < start && mark.end > end).map((mark) => ({ ...mark, end: mark.end + shift }));
  return { text: text.slice(0, start) + insert + text.slice(end), marks: compactMarks([...moved, ...inside]) };
}

export function trimRich({ text, marks }: RichValue): RichValue {
  const lead = text.length - text.trimStart().length;
  const trimmed = text.trim();
  return { text: trimmed, marks: normalizeMarks(marks.map((mark) => ({ ...mark, start: mark.start - lead, end: mark.end - lead })), trimmed) };
}

export function normalizeMarks(value: unknown, text: string): TextMark[] {
  if (!Array.isArray(value)) return [];
  let marks: TextMark[] = [];
  for (const item of value as Partial<TextMark>[]) {
    if (!item || typeof item !== "object" || !TEXT_STYLES.includes(item.style as TextStyle)) continue;
    const start = Math.max(0, Math.floor(Number(item.start)));
    const end = Math.min(text.length, Math.floor(Number(item.end)));
    if (end > start) marks = [...(item.style === "red" || item.style === "blue" ? without(marks, start, end, ["red", "blue"]) : marks), { start, end, style: item.style as TextStyle }];
  }
  return compactMarks(marks);
}

/** Divide o texto em pedaços, cada um com seus estilos. */
export function richSegments(text: string, marks: TextMark[]): { text: string; styles: TextStyle[] }[] {
  const cuts = [...new Set([0, text.length, ...marks.flatMap((mark) => [mark.start, mark.end])])].filter((cut) => cut >= 0 && cut <= text.length).sort((a, b) => a - b);
  return cuts.slice(0, -1).map((start, index) => ({
    text: text.slice(start, cuts[index + 1]),
    styles: TEXT_STYLES.filter((style) => marks.some((mark) => mark.style === style && mark.start <= start && mark.end > start)),
  }));
}
