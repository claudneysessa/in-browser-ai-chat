import { mkdir, writeFile } from "node:fs/promises";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("pages", `${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const env = {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  };
const context = { waitUntil() {}, passThroughOnException() {} };
let request = new Request("https://claudneysessa.github.io/", {
  headers: { accept: "text/html" },
});
let response = await worker.fetch(request, env, context);

if (response.status >= 300 && response.status < 400) {
  const location = response.headers.get("location");
  if (!location) throw new Error("Static export redirect has no location");
  request = new Request(new URL(location, request.url), {
    headers: { accept: "text/html" },
  });
  response = await worker.fetch(request, env, context);
}

if (!response.ok) {
  throw new Error(`Static export failed with HTTP ${response.status}`);
}

await mkdir(new URL("../dist/client/", import.meta.url), { recursive: true });
const html = (await response.text()).replaceAll(
  "/assets/",
  "/in-browser-ai-chat/assets/",
).replaceAll(
  "/in-browser-ai-chat/in-browser-ai-chat/assets/",
  "/in-browser-ai-chat/assets/",
);
await writeFile(new URL("../dist/client/index.html", import.meta.url), html);
await writeFile(new URL("../dist/client/.nojekyll", import.meta.url), "");
