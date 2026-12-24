import { cp, mkdir, mkdtemp, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// GitHub Pages hosts only dist/client; no server bundle or Lovable proxy is needed.
const base = process.env.VITE_PAGES_BASE || "/";
if (!/^\/(?:[A-Za-z0-9_.-]+\/)*$/.test(base)) throw new Error("VITE_PAGES_BASE deve começar e terminar com /.");
const publicDir = await mkdtemp(join(tmpdir(), "clara-pages-"));
await cp("public", publicDir, { recursive: true });
await mkdir(join(publicDir, "legislacao"), { recursive: true });
for (const file of await readdir("src/assets")) {
  if (!file.endsWith(".pdf.asset.json")) continue;
  const asset = JSON.parse(await readFile(join("src/assets", file), "utf8"));
  let bytes;
  try {
    bytes = await readFile(join("pages-public", "legislacao", asset.original_filename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const origin = process.env.CLARA_ASSET_ORIGIN || "https://trilha-de-foco.lovable.app";
    const response = await fetch(new URL(asset.url, origin));
    if (!response.ok) throw new Error(`Não foi possível baixar ${asset.original_filename}: ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new Error(`PDF inválido: ${asset.original_filename}`);
  await writeFile(join(publicDir, "legislacao", asset.original_filename), bytes);
}
const result = spawnSync("bun", ["run", "build"], {
  stdio: "inherit",
  env: { ...process.env, CLARA_GITHUB_PAGES: "true", VITE_GITHUB_PAGES: "true", VITE_PAGES_BASE: base, CLARA_PAGES_PUBLIC: publicDir },
});
if (result.status !== 0) process.exit(result.status || 1);
const routes = ["", "topicos/", "biblioteca/", "quadrix/", "plano/", "horas/", "progresso/", "foco/", "simulado/regimento/", "simulado/etica/", "simulado/decreto-lei/"];
for (const route of routes) await readFile(join("dist/client", route, "index.html"));
await writeFile("dist/client/.nojekyll", "");
console.log(`GitHub Pages pronto: ${routes.length} páginas, 4 PDFs, caminho ${base}`);