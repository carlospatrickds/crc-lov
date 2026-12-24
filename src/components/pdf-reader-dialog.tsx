import { useEffect, useState } from "react";
import { Download, ExternalLink, LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function PdfReaderDialog({ title, url, open, onOpenChange }: { title: string; url: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [blobUrl, setBlobUrl] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setError(false);
    setBlobUrl("");
    let objectUrl = "";
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Documento indisponível");
        return response.blob();
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
        setBlobUrl(objectUrl);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(true);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, url]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92dvh] max-w-[1100px] flex-col gap-3 overflow-hidden rounded-2xl p-4 sm:p-6">
        <DialogHeader className="shrink-0 pr-2 text-left">
          <DialogTitle className="font-serif text-xl sm:text-2xl">{title}</DialogTitle>
          <DialogDescription>Leia no seu ritmo. A marcação de concluído fica disponível ao fechar.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-lg"><a href={url} download><Download />Baixar PDF</a></Button>
          <Button asChild variant="ghost" size="sm" className="rounded-lg"><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink />Abrir em nova guia</a></Button>
          <Button variant="secondary" size="sm" className="ml-auto rounded-lg" onClick={() => onOpenChange(false)}>Fechar leitor</Button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border bg-muted">
          {blobUrl ? <iframe src={`${blobUrl}#view=FitH`} title={`Leitor: ${title}`} className="h-full w-full" /> : null}
          {!blobUrl && !error ? <div className="grid h-full place-items-center text-sm text-muted-foreground"><div className="flex items-center gap-2"><LoaderCircle className="size-4 animate-spin" />Preparando o documento…</div></div> : null}
          {error ? <div className="grid h-full place-items-center p-6 text-center"><div><p className="font-semibold">Não foi possível abrir o leitor aqui.</p><p className="mt-2 text-sm text-muted-foreground">Você ainda pode baixar o PDF ou abri-lo em uma nova guia.</p></div></div> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
