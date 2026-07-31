import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renderiza a experiência IAí? em português", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="pt-BR">/i);
  assert.match(html, /<title>IAí\? — IA local no navegador<\/title>/i);
  assert.match(html, /Uma IA direto do navegador/);
  assert.match(html, /É possível, sim — e está aqui/);
  assert.match(html, /Quero ver funcionando/);
  assert.doesNotMatch(html, /class="brand-mark"|class="welcome-mark"/);
  assert.match(html, /Qwen2\.5-0\.5B-Instruct/);
  assert.match(html, /Histórico por 7 dias/);
  assert.match(html, /Powered by/);
  assert.match(html, /Claudney Sarti Sessa/);
  assert.match(html, /Web AI com Erick Wendel/);
  assert.match(html, /UNIPDS/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("mantém histórico e modelo no navegador com limpeza independente", async () => {
  const source = await readFile(
    new URL("../app/browser-mind.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /indexedDB\.open/);
  assert.match(source, /RETENTION_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(source, /clearConversationStore/);
  assert.match(source, /deleteModelAllInfoInCache/);
  assert.match(source, /Remover modelo/);
  assert.match(source, /Qwen2\.5-0\.5B-Instruct-q4f16_1-MLC/);
  assert.match(source, /interruptGenerate/);
  assert.match(source, /stream:\s*true/);
  assert.match(source, /"gpu" in navigator/);
});

test("pesquisa fontes online e as apresenta sem simular treinamento", async () => {
  const source = await readFile(
    new URL("../app/browser-mind.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /wikipedia\.org\/w\/api\.php/);
  assert.match(source, /Promise\.all/);
  assert.match(source, /language: "pt" \| "en"/);
  assert.match(source, /Fontes consultadas/);
  assert.match(source, /FONTES PESQUISADAS/);
  assert.match(source, /usando somente as fontes fornecidas/);
  assert.match(source, /rel="noreferrer"/);
});
