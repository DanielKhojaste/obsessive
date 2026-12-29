import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";

/* The saved styles as files of the project. The dev server reads and writes them, a build has a copy. */

export interface SaveOptions {
  /** the folder in the project */
  folder?: string;
  /** Put the saved styles in a build too, so they are on every device that opens it. Only names and values are in them */
  build?: boolean;
}
export const FOLDER = "saved-styles";
/** where a page finds them */
export const PUBLIC = "__obsessive";
const LIMIT = 1_000_000;
const NAME = new RegExp(`/${PUBLIC}/([a-z0-9-]+)\\.json$`);

/** GET reads a file, PUT writes it. For the dev server only */
export function endpoint(folder: string) {
  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const name = NAME.exec(request.url?.split("?")[0] ?? "")?.[1];
    if (!name) return next();
    const file = join(folder, `${name}.json`);
    // the header tells the panels that they can save here
    const answer = (status: number, body = "null") => void response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", "x-obsessive": "save" }).end(body);
    try {
      if (request.method === "GET") return answer(200, await readFile(file, "utf8").catch(() => "null"));
      if (request.method !== "PUT") return answer(405);
      // only a page of this server can write
      const { origin, host } = request.headers;
      if (request.headers["content-type"] !== "application/json" || (origin && new URL(origin).host !== host)) return answer(403);
      const parts: Buffer[] = [];
      let size = 0;
      for await (const part of request as AsyncIterable<Buffer>) {
        if ((size += part.length) > LIMIT) return answer(413);
        parts.push(part);
      }
      const project = JSON.parse(Buffer.concat(parts).toString("utf8"));
      if (!Array.isArray(project?.styles)) return answer(400);
      await mkdir(folder, { recursive: true });
      // whole or not at all: a save that is cut off doesn't leave half a file
      await writeFile(`${file}.tmp`, `${JSON.stringify(project, null, 2)}\n`);
      await rename(`${file}.tmp`, file);
      answer(200);
    } catch (error) {
      answer(error instanceof SyntaxError ? 400 : 500);
    }
  };
}

/** The files as they go into a build */
export async function savedFiles(folder: string): Promise<{ fileName: string; source: string }[]> {
  const names = (await readdir(folder).catch(() => [])).filter((name) => name.endsWith(".json"));
  return Promise.all(names.map(async (name) => ({ fileName: `${PUBLIC}/${name}`, source: await readFile(join(folder, name), "utf8") })));
}
