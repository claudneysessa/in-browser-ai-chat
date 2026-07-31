# IAí? — IA local no navegador

[🇺🇸 Read in English](./README.md) · 🇧🇷 Português

[![CI](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/ci.yml)
[![Pages](https://github.com/claudneysessa/in-browser-ai-chat/actions/workflows/pages.yml/badge.svg)](https://claudneysessa.github.io/in-browser-ai-chat/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebLLM](https://img.shields.io/badge/WebLLM-browser%20AI-9FE870)](https://github.com/mlc-ai/web-llm)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

> Uma IA direto do navegador? É possível, sim — e este projeto prova com uma
> experiência real, privada por padrão e sem backend de inferência.

[Abrir demonstração](https://claudneysessa.github.io/in-browser-ai-chat/)

![Demonstração real do IAí?](./docs/images/iai-demo.gif)

## O que é

**IAí?** é a identidade divertida da interface; **in-browser-ai-chat** é o nome
formal do repositório. O projeto executa o modelo quantizado
`Qwen2.5-0.5B-Instruct-q4f16_1-MLC` no próprio dispositivo com WebLLM e WebGPU.

Ele nasceu como aprofundamento autoral das aulas de Web AI de Erick Wendel na
pós-graduação em Engenharia de Software com IA Aplicada. Não é afiliado ao
Ollama; a referência está apenas na familiaridade de um chat local.

## Notas do curso

- **Instituição:** UNIPDS.
- **Curso:** pós-graduação em Engenharia de Software com IA Aplicada.
- **Referência didática:** aulas de Web AI ministradas por Erick Wendel.
- **Natureza deste repositório:** aprofundamento autoral para estudo e
  portfólio; não é material oficial do professor ou da instituição.

O projeto preserva a ideia demonstrada em aula — IA executada no navegador — e
a expande com identidade própria, persistência local, gestão de cache, pesquisa
com fontes, testes, documentação bilíngue e publicação contínua.

## O que já funciona

- download, cache, carregamento e remoção independente do modelo;
- respostas reais em streaming e interrupção da geração;
- histórico no IndexedDB, com expiração após sete dias;
- exclusão de uma conversa ou limpeza completa;
- pesquisa opcional na Wikipédia, com links preservados na resposta;
- interface responsiva e indicação de compatibilidade com WebGPU.

## Pesquisa não é treinamento

Com **Pesquisa** ligada, a pergunta sai do dispositivo para a API pública da
Wikipédia. Os trechos encontrados entram apenas no contexto daquela resposta:
os pesos do Qwen não são alterados. Esta técnica aproxima-se de RAG e evita
vender busca online como “treinamento”.

```text
pergunta ──► Wikipédia ──► trechos + fontes
    │                           │
    └────────► Qwen no WebGPU ◄─┘──► resposta em streaming
                         │
                         └──► histórico local no IndexedDB
```

Sem Pesquisa, mensagens e respostas não passam por um servidor da aplicação.
O primeiro uso ainda baixa os artefatos do modelo a partir dos hosts mantidos
pelo ecossistema WebLLM.

## Rodar localmente

Requer Node.js 22.13+, Chrome ou Edge recente e dispositivo com WebGPU.

```bash
npm install
npm run dev
```

O primeiro carregamento pode consumir centenas de megabytes. O valor exibido na
interface é uma estimativa de memória e pode variar por navegador/dispositivo.

## Validar

```bash
npm run lint
npm test
npm run build:pages
```

## Arquitetura e decisões

React/TypeScript cuidam da interface; WebLLM carrega o Qwen; WebGPU executa a
inferência; IndexedDB guarda o histórico temporário; Vinext/Vite gera o site
estático publicado no GitHub Pages. Consulte também o [Model Card](./MODEL_CARD.md).

## Limitações

- modelos pequenos podem errar, simplificar demais ou inventar informações;
- a disponibilidade e o desempenho de WebGPU variam;
- fontes recuperadas não garantem que toda frase gerada esteja correta;
- a Wikipédia é a única fonte de pesquisa desta versão;
- não há sincronização entre dispositivos.

## Autoria, créditos e licença

Aplicação criada por **Claudney Sarti Sessa**. Código sob [MIT](./LICENSE).
WebLLM, Qwen2.5 e os artefatos do modelo mantêm suas próprias licenças:

- [WebLLM](https://github.com/mlc-ai/web-llm)
- [Qwen2.5-0.5B-Instruct](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct)

Este projeto educacional independente não possui vínculo com as publicações
brasileiras que também utilizam a expressão “IAí?”.
