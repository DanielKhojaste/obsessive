import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathOf } from "../src/early.ts";
import { endpoint, savedFiles } from "../src/save.ts";
import { fileName } from "../src/styles.ts";

let folder: string;
let at: string;
const server = createServer((request, response) => void endpoint(folder)(request, response, () => response.writeHead(404).end("next")));
before(async () => {
  folder = join(await mkdtemp(join(tmpdir(), "obsessive-")), "saved");
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => {
  server.close();
  await rm(join(folder, ".."), { recursive: true });
});
const put = (name: string, body: string, headers = {}) => fetch(`${at}/__obsessive/${name}`, { method: "PUT", body, headers: { "content-type": "application/json", ...headers } });

test("reads what it wrote", async () => {
  const empty = await fetch(`${at}/__obsessive/shop.json`);
  assert.equal(empty.headers.get("x-obsessive"), "save");
  assert.equal(await empty.json(), null);
  assert.equal((await put("shop.json", `{"styles":[{"name":"É"}]}`)).status, 200);
  assert.deepEqual(await (await fetch(`${at}/base/__obsessive/shop.json?x`)).json(), { styles: [{ name: "É" }] });
  assert.deepEqual(await readdir(folder), ["shop.json"]);
  assert.deepEqual(await savedFiles(folder), [{ fileName: "__obsessive/shop.json", source: await readFile(join(folder, "shop.json"), "utf8") }]);
});

test("doesn't write anything else", async () => {
  assert.equal((await put("..%2Fshop.json", `{"styles":[]}`)).status, 404);
  assert.equal((await put("shop.json", `{"styles":`)).status, 400);
  assert.equal((await put("shop.json", `{}`)).status, 400);
  assert.equal((await put("shop.json", `{"styles":[]}`, { "content-type": "text/plain" })).status, 403);
  assert.equal((await put("shop.json", `{"styles":[]}`, { origin: "https://example.com" })).status, 403);
  assert.equal((await fetch(`${at}/other`)).status, 404);
  assert.match(await readFile(join(folder, "shop.json"), "utf8"), /É/);
});

test("names of pages and files", () => {
  assert.deepEqual(["/", "/index.html", "/shop/", "/shop.html", "/shop/index.html", "/a/b"].map(pathOf), ["/", "/", "/shop", "/shop", "/shop", "/a/b"]);
  assert.deepEqual(["/", "/design-2-3", "/a/b"].map(fileName), ["index", "design-2-3", "a-b"]);
});
