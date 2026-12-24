// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const pagesBuild = process.env["CLARA_GITHUB_PAGES"] === "true";
const base = process.env["VITE_PAGES_BASE"] || "/";
const staticPaths = ["/", "/topicos", "/biblioteca", "/quadrix", "/plano", "/horas", "/progresso", "/foco", "/simulado/regimento", "/simulado/etica", "/simulado/decreto-lei"];

export default defineConfig({
  ...(pagesBuild ? {
    nitro: false,
    vite: { base, publicDir: process.env["CLARA_PAGES_PUBLIC"] || "public" },
  } : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(pagesBuild ? {
      router: { basepath: base },
      pages: staticPaths.map((path) => ({ path: `${base.replace(/\/$/, "")}${path}` })),
      prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false, concurrency: 2 },
    } : {}),
  },
});
