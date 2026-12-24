import { useEffect, useRef } from "react";
import { Bold, Eraser, Highlighter } from "lucide-react";
import { clearStyles, normalizeMarks, replaceRange, richSegments, STYLE_CLASS, TEXT_STYLES, toggleStyle, type RichValue, type TextMark, type TextStyle } from "@/lib/rich-text";

/** Caractere invisível que segura o cursor dentro (ou fora) de um estilo antes de digitar. Nunca é salvo. */
const HOLD = "\u200b";
const classOf = (styles: TextStyle[]) => styles.map((style) => STYLE_CLASS[style]).join(" ");

export function RichText({ text, marks }: RichValue) {
  return <>{richSegments(text, marks).map((part, index) => <span key={index} className={classOf(part.styles)}>{part.text}</span>)}</>;
}

type Point = { node: Node; offset: number };

/** Lê o que está na caixa: texto, estilos e a posição de cada ponto da seleção. */
function readEditor(root: HTMLElement, points: Point[] = []): RichValue & { offsets: (number | null)[] } {
  let text = "";
  const marks: TextMark[] = [];
  const offsets: (number | null)[] = points.map(() => null);
  const clean = (value: string) => value.replace(/\u200b/g, "").replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n");
  const note = (node: Node, offset: number) => points.forEach((point, index) => { if (point.node === node && point.offset === offset) offsets[index] = text.length; });
  const walk = (node: Node, styles: TextStyle[]) => {
    if (node.nodeType === 3) {
      const value = node.nodeValue ?? "";
      points.forEach((point, index) => { if (point.node === node) offsets[index] = text.length + clean(value.slice(0, point.offset)).length; });
      const start = text.length;
      text += clean(value);
      for (const style of styles) marks.push({ start, end: text.length, style });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const block = node !== root && /^(DIV|P)$/.test(node.tagName);
    if (block && text && !text.endsWith("\n")) text += "\n";
    if (node.tagName === "BR") {
      const placeholder = node.dataset["end"] !== undefined || (/^(DIV|P)$/.test(node.parentElement?.tagName ?? "") && node.parentElement !== root && !node.nextSibling);
      if (!placeholder) text += "\n";
      return;
    }
    const own = (node.dataset["styles"] ?? "").split(" ").filter((style): style is TextStyle => (TEXT_STYLES as readonly string[]).includes(style));
    const all = [...new Set([...styles, ...own])];
    node.childNodes.forEach((child, index) => { note(node, index); walk(child, all); });
    note(node, node.childNodes.length);
    if (block && node.nextSibling) text += "\n";
  };
  walk(root, []);
  // Ao apagar tudo, o navegador deixa uma quebra solta: a caixa está vazia.
  if (text === "\n") text = "";
  return { text, marks: normalizeMarks(marks, text), offsets };
}

function piece(text: string, styles: TextStyle[]) {
  const span = document.createElement("span");
  span.textContent = text;
  if (styles.length) { span.dataset["styles"] = styles.join(" "); span.className = classOf(styles); }
  return span;
}

function paint(root: HTMLElement, { text, marks }: RichValue) {
  root.replaceChildren(...richSegments(text, marks).map((part) => piece(part.text, part.styles)));
  // Uma linha vazia no fim só aparece com uma quebra depois dela.
  if (text.endsWith("\n")) { const end = document.createElement("br"); end.dataset["end"] = ""; root.append(end); }
}

function pointAt(root: HTMLElement, offset: number): Point {
  let left = offset;
  let last: Point = { node: root, offset: 0 };
  for (const child of Array.from(root.childNodes)) {
    const node = child.firstChild;
    if (!node) continue;
    const length = node.nodeValue?.length ?? 0;
    if (left <= length) return { node, offset: left };
    left -= length;
    last = { node, offset: length };
  }
  return last;
}

function select(root: HTMLElement, start: number, end: number) {
  const from = pointAt(root, start);
  const to = pointAt(root, end);
  window.getSelection()?.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
}

type Selected = { start: number; end: number };

export function RichTextField({ id, label, hint, value, placeholder, className, onChange }: { id: string; label: string; hint?: string; value: RichValue; placeholder: string; className?: string; onChange: (value: RichValue) => void }) {
  const editor = useRef<HTMLDivElement>(null);
  const range = useRef<Selected>({ start: value.text.length, end: value.text.length });

  /** Guarda a seleção. No celular, tocar num botão pode tirá-la da caixa: aí vale a última. */
  function remember() {
    const root = editor.current;
    const selection = window.getSelection();
    if (!root || !selection?.anchorNode || !selection.focusNode || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return;
    const [a, b] = readEditor(root, [{ node: selection.anchorNode, offset: selection.anchorOffset }, { node: selection.focusNode, offset: selection.focusOffset }]).offsets;
    if (a === null || a === undefined || b === null || b === undefined) return;
    range.current = { start: Math.min(a, b), end: Math.max(a, b) };
  }

  useEffect(() => {
    const root = editor.current;
    if (!root) return;
    // Só texto puro onde o navegador permite; nos outros, colar e quebrar linha são tratados aqui.
    try { root.contentEditable = "plaintext-only"; } catch { root.contentEditable = "true"; }
    paint(root, value);
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
    // A caixa é a dona do texto enquanto está aberta: só recebe o valor inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function commit(next: RichValue, start: number, end: number) {
    const root = editor.current;
    if (!root) return;
    const { scrollTop } = root;
    paint(root, next);
    root.focus({ preventScroll: true });
    select(root, start, end);
    root.scrollTop = scrollTop;
    range.current = { start, end };
    onChange(next);
  }

  /** Sem seleção, o estilo passa a valer para o que for digitado a seguir. */
  function holdStyle(current: RichValue, at: number, style: TextStyle | null) {
    const root = editor.current;
    if (!root) return;
    const selection = window.getSelection();
    const inside = selection?.focusNode && root.contains(selection.focusNode) ? selection.focusNode.parentElement?.closest<HTMLElement>("[data-styles]") : null;
    const active = (inside && root.contains(inside) ? (inside.dataset["styles"] ?? "").split(" ") : []) as TextStyle[];
    const rest = active.filter((item) => item !== style && !((style === "red" || style === "blue") && (item === "red" || item === "blue")));
    const styles = style === null ? [] : active.includes(style) ? rest : [...rest, style];
    paint(root, current);
    root.focus({ preventScroll: true });
    const holder = piece(HOLD, styles);
    const { node, offset } = pointAt(root, at);
    if (node === root) root.prepend(holder);
    else {
      const span = node.parentElement as HTMLElement;
      const tail = (node.nodeValue ?? "").slice(offset);
      if (tail) { const after = span.cloneNode(false) as HTMLElement; after.textContent = tail; node.nodeValue = (node.nodeValue ?? "").slice(0, offset); span.after(holder, after); }
      else span.after(holder);
    }
    window.getSelection()?.collapse(holder.firstChild, 1);
  }

  function apply(style: TextStyle | null) {
    const root = editor.current;
    if (!root) return;
    remember();
    const current = readEditor(root);
    const { start, end } = range.current;
    if (start === end) { holdStyle(current, start, style); return; }
    commit({ text: current.text, marks: style ? toggleStyle(current.marks, start, end, style) : clearStyles(current.marks, start, end) }, start, end);
  }

  function insert(text: string) {
    const root = editor.current;
    if (!root) return;
    remember();
    const { start, end } = range.current;
    const clean = text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").replace(/\u200b/g, "");
    commit(replaceRange(readEditor(root), start, end, clean), start + clean.length, start + clean.length);
  }

  const tool = "grid h-9 min-w-9 place-items-center rounded-lg border bg-card px-2 text-sm font-bold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
  const keep = (event: { preventDefault: () => void }) => event.preventDefault();

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <span id={`${id}-label`} className="cursor-default text-sm leading-none font-medium" onClick={() => editor.current?.focus()}>{label}</span>
        <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label={`Destacar palavras: ${label}`} aria-controls={id}>
          <button type="button" className={tool} title="Negrito" aria-label="Negrito" onMouseDown={keep} onClick={() => apply("bold")}><Bold className="size-4" /></button>
          <button type="button" className={`${tool} ${STYLE_CLASS.red}`} title="Vermelho" aria-label="Vermelho" onMouseDown={keep} onClick={() => apply("red")}>A</button>
          <button type="button" className={`${tool} ${STYLE_CLASS.blue}`} title="Azul" aria-label="Azul" onMouseDown={keep} onClick={() => apply("blue")}>A</button>
          <button type="button" className={`${tool} bg-[#ffe27a]! text-foreground`} title="Marca-texto" aria-label="Marca-texto" onMouseDown={keep} onClick={() => apply("mark")}><Highlighter className="size-4" /></button>
          <button type="button" className={`${tool} text-muted-foreground`} title="Tirar destaque" aria-label="Tirar destaque" onMouseDown={keep} onClick={() => apply(null)}><Eraser className="size-4" /></button>
        </div>
      </div>
      <div className="relative">
        {value.text ? null : <p aria-hidden className="pointer-events-none absolute inset-x-0 top-0 px-3 py-2 text-base text-muted-foreground md:text-sm">{placeholder}</p>}
        <div
          ref={editor}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-placeholder={placeholder}
          tabIndex={0}
          className={`max-h-72 overflow-y-auto rounded-md border border-input bg-transparent px-3 py-2 text-base break-words whitespace-pre-wrap shadow-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none md:text-sm ${className ?? ""}`}
          onInput={() => { if (editor.current) { const { text, marks } = readEditor(editor.current); onChange({ text, marks }); } }}
          onPaste={(event) => { event.preventDefault(); insert(event.clipboardData.getData("text/plain")); }}
          onDrop={keep}
          onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") { event.preventDefault(); apply("bold"); } }}
        />
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
