# IAí? — Local AI in the browser

🇺🇸 English · [🇧🇷 Leia em português](./README.pt-BR.md)

[![CI](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/ci.yml)
[![Pages](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/pages.yml/badge.svg)](https://claudneysessa.github.io/in-browser-ai-chat/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebLLM](https://img.shields.io/badge/WebLLM-browser%20AI-9FE870)](https://github.com/mlc-ai/web-llm)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

> AI directly in the browser? Yes — this project proves it with a real,
> privacy-first experience and no inference backend.

[Open the live demo](https://claudneysessa.github.io/in-browser-ai-chat/)

![Real IAí? demonstration](./docs/images/iai-demo.gif)

## What it is

**IAí?** is the playful product identity; **in-browser-ai-chat** is the formal
repository name. It runs the quantized
`Qwen2.5-0.5B-Instruct-q4f16_1-MLC` model on the user's device through WebLLM
and WebGPU.

It began as an original extension of Erick Wendel's Web AI classes in the
Software Engineering with Applied AI graduate program. It is not affiliated
with Ollama; only the familiar local-chat product idea served as inspiration.

## Course notes

- **Institution:** UNIPDS.
- **Program:** graduate program in Software Engineering with Applied AI.
- **Teaching reference:** Web AI classes taught by Erick Wendel.
- **Repository status:** an original study and portfolio extension, not
  official material from the instructor or institution.

The project keeps the class premise — AI running in the browser — and extends
it with an original identity, local persistence, cache management, cited
retrieval, tests, bilingual documentation, and continuous deployment.

## Working features

- model download, caching, loading, and independent removal;
- real streamed generation and interruption;
- seven-day IndexedDB conversation history;
- individual conversation deletion and complete cleanup;
- optional Wikipedia retrieval with links stored beside the answer;
- responsive UI and WebGPU compatibility feedback.

## Retrieval is not training

With **Research** enabled, the query leaves the device for Wikipedia's public
API. Retrieved passages are temporary context for that answer only: Qwen's
weights never change. This is RAG-like retrieval, not model training.

```text
question ──► Wikipedia ──► passages + sources
   │                            │
   └────────► Qwen on WebGPU ◄──┘──► streamed answer
                          │
                          └──► local IndexedDB history
```

Without Research, prompts and answers are not sent to an application server.
The first run still downloads model artifacts from WebLLM ecosystem hosts.

## Run locally

Requires Node.js 22.13+, a recent Chrome or Edge, and a WebGPU-capable device.

```bash
npm install
npm run dev
```

The first load may use hundreds of megabytes. The UI figure is a memory estimate
and varies across browsers and devices.

## Validate

```bash
npm run lint
npm test
npm run build:pages
```

## Architecture and decisions

React/TypeScript power the UI; WebLLM loads Qwen; WebGPU runs inference;
IndexedDB retains temporary history; Vinext/Vite produces the static GitHub
Pages build. See the [Model Card](./MODEL_CARD.md) for model details.

## Limitations

- small models can be wrong, overly terse, or fabricate details;
- WebGPU support and performance vary;
- retrieved sources do not guarantee every generated sentence is correct;
- Wikipedia is the only retrieval provider in this version;
- history does not sync across devices.

## Authorship, credits, and license

Created by **Claudney Sarti Sessa**. Application code is [MIT licensed](./LICENSE).
WebLLM, Qwen2.5, and model artifacts retain their own licenses:

- [WebLLM](https://github.com/mlc-ai/web-llm)
- [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)

This independent educational project is not affiliated with Brazilian
publications that also use the expression “IAí?”.
