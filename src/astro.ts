import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { early } from "./early.ts";
import { FOLDER, PUBLIC, savedFiles, type SaveOptions } from "./save.ts";
import vite from "./vite.ts";

/** The part of an Astro integration that is needed here, so the package doesn't need Astro itself */
interface Setup {
  config: { root: URL };
  injectScript(stage: "head-inline", content: string): void;
  updateConfig(config: { vite: { plugins: ReturnType<typeof vite>[] } }): unknown;
}
interface Integration {
  name: string;
  hooks: {
    "astro:config:setup"(setup: Setup): void;
    "astro:build:done"(build: { dir: URL }): Promise<void>;
  };
}

/** The Vite plugin for Astro, which makes its pages and its builds in its own way */
export default function obsessive({ folder = FOLDER, build = true }: SaveOptions = {}): Integration {
  let path = folder;
  return {
    name: "obsessive",
    hooks: {
      "astro:config:setup"({ config, injectScript, updateConfig }) {
        path = join(fileURLToPath(config.root), folder);
        updateConfig({ vite: { plugins: [vite({ folder: path, build: false })] } });
        injectScript("head-inline", early);
      },
      async "astro:build:done"({ dir }) {
        const files = build ? await savedFiles(path) : [];
        if (files.length) await mkdir(new URL(`${PUBLIC}/`, dir), { recursive: true });
        for (const { fileName, source } of files) await writeFile(new URL(fileName, dir), source);
      },
    },
  };
}
