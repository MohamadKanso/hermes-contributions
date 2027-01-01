import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { pages, renderPage } from "./src/pages.js";

const base = "/hermes-contributions/";
function context() {
  return {
    base,
    diagram: readFileSync("src/contributions.svg", "utf8"),
    data: JSON.parse(readFileSync("public/data/contributions.json", "utf8")),
  };
}

// Use Vite's processed template for each URL so Pages can serve direct requests
// without a rewrite or a JS router. The dev server falls back to index.html.
export default defineConfig({
  base,
  plugins: [
    {
      name: "hermes-pages",
      enforce: "post",
      transformIndexHtml(html, ctx) {
        if (!ctx.server) return;
        const path = new URL(
          ctx.originalUrl || ctx.path,
          "http://localhost",
        ).pathname
          .replace(/index\.html$/, "")
          .replace(/\/?$/, "/");
        const page = pages.find(
          (p) => base + p.path === path || "/" + p.path === path,
        );
        return renderPage(html, page || pages[0], context());
      },
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const shell = bundle["index.html"];
          const template = String(shell.source);
          if (!template.includes("<!-- page-content -->"))
            this.error("Missing page template");
          const content = context();
          for (const page of pages) {
            const source = renderPage(template, page, content);
            if (page.path)
              this.emitFile({
                type: "asset",
                fileName: page.path + "index.html",
                source,
              });
            else shell.source = source;
          }
        },
      },
    },
  ],
});
