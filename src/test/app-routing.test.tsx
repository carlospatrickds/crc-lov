import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("adds the GitHub repository path to study links", () => {
    const router = createRouter({ routeTree, basepath: "/meu-guia/", trailingSlash: "always", context: { queryClient: new QueryClient() } });
    for (const path of ["", "topicos", "biblioteca", "quadrix", "plano", "horas", "progresso", "foco", "simulado/regimento", "simulado/etica", "simulado/decreto-lei"]) {
      const location = router.buildLocation({ to: `/${path}` });
      expect(location.href).toBe(`/meu-guia/${path}${path ? "/" : ""}`);
    }
  });
});
