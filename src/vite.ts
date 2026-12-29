import { resolve } from "node:path";
import type { Plugin } from "vite";
import { early } from "./early.ts";
import { endpoint, FOLDER, savedFiles, type SaveOptions } from "./save.ts";

/** Saves the styles in the project, and keeps a changed page from jumping when it loads */
export default function obsessive({ folder = FOLDER, build = true }: SaveOptions = {}): Plugin {
  let path = folder;
  return {
    name: "obsessive",
    configResolved(config) {
      path = resolve(config.root, folder);
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => void endpoint(path)(request, response, next));
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => void endpoint(path)(request, response, next));
    },
    transformIndexHtml: () => [{ tag: "script", children: early, injectTo: "head" }],
    async generateBundle() {
      if (build) for (const file of await savedFiles(path)) this.emitFile({ type: "asset", ...file });
    },
  };
}
