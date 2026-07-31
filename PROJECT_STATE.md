# Estado atual — IAí? / in-browser-ai-chat

Última revisão: 2026-07-31.

## Identidade

- Pasta: `E:\GitHub\projects\in-browser-ai-chat`.
- Repositório: `https://github.com/claudneysessa/in-browser-ai-chat`.
- Demonstração: `https://claudneysessa.github.io/in-browser-ai-chat/`.
- Branch: `main`.
- Versão: MVP público.

## Estado validado

- Interface responsiva de chat criada.
- WebLLM integrado ao modelo Qwen2.5 0.5B quantizado.
- Download, progresso, streaming e interrupção implementados.
- Histórico local de sete dias implementado em IndexedDB.
- Limpeza de conversas e do cache do modelo implementadas separadamente.
- Modo Pesquisa consulta a Wikipédia e anexa fontes à memória da conversa.
- Build, testes automatizados e lint aprovados.

## Como validar

```text
npm test
npx eslint app tests
git diff --check
```

## Último marco

- Commit: `16e63a2`.
- Entrega: repositório público, CI e GitHub Pages validados.

## Próximo passo recomendado

- Ampliar a validação para outros dispositivos e GPUs.

## Pendências

- Testar GPUs e resoluções previstas pelo padrão do portfólio.
- Confirmar tamanho efetivo do download e comportamento da expiração.
- Tratar alertas transitivos de segurança quando houver atualização compatível.

## Decisões abertas

- Identidade confirmada: IAí? na interface e in-browser-ai-chat no GitHub.
- Avaliar modelos alternativos apenas após medir desempenho em mais dispositivos.

## Não refazer

- Não substituir armazenamento local por backend sem mudança explícita de escopo.
