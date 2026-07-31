# AGENTS.md — IAí? / in-browser-ai-chat

## Contexto

- Projeto: IAí? (repositório `in-browser-ai-chat`).
- Pasta: `E:\GitHub\projects\in-browser-ai-chat`.
- Repositório remoto: ainda não criado.
- Demonstração: somente local.
- Idioma principal: português do Brasil.
- Estado: primeiro MVP local.

## Regras específicas

- Ler `PROJECT_STATE.md`, README e `CHANGELOG.md` antes de alterar.
- Respeitar os padrões da raiz `E:\GitHub`.
- Atualizar os dois idiomas do README no mesmo ciclo.
- Não alterar nome, modelo, retenção ou infraestrutura sem avaliar o impacto.
- Manter histórico e modelo estritamente locais, sem backend ou telemetria.
- Não declarar privacidade absoluta nem qualidade do modelo sem evidência.

## Validação

```text
npm test
npx eslint app tests
git diff --check
```

## Documentos obrigatórios

```text
README.md
README.pt-BR.md
PROJECT_STATE.md
CHANGELOG.md
MODEL_CARD.md
```

## Restrições

- WebGPU é requisito do MVP.
- O modelo e suas licenças são externos ao código da aplicação.
- Não publicar ou criar remoto sem autorização.
