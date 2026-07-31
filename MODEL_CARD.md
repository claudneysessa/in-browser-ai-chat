# Model Card — IAí? MVP

## Modelo

- Identificador de execução: `Qwen2.5-0.5B-Instruct-q4f16_1-MLC`.
- Modelo-base: `Qwen/Qwen2.5-0.5B-Instruct`.
- Runtime: WebLLM sobre WebGPU.
- Configuração: versão quantizada preparada pelo ecossistema MLC.

## Finalidade

Demonstrar, de forma educacional, que um modelo de linguagem pequeno pode ser
baixado, armazenado e executado diretamente em um navegador compatível.

## Uso pretendido

- experimentação local;
- aprendizado de Web AI;
- demonstrações de interface e arquitetura.

Não é destinado a aconselhamento médico, jurídico, financeiro ou a decisões
automatizadas de alto impacto.

## Dados e treinamento

Claudney Sarti Sessa não treinou nem ajustou o modelo. Este repositório integra
um artefato externo. A proveniência detalhada do treinamento deve ser consultada
na ficha oficial do modelo:

- https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct

## Avaliação

O projeto ainda não executou avaliação independente de qualidade, segurança ou
desempenho. A integração automatizada foi validada, mas a inferência precisa ser
testada em diferentes dispositivos WebGPU.

## Limitações

- pode gerar informações falsas, enviesadas ou incoerentes;
- possui capacidade limitada por ser um modelo pequeno;
- desempenho e disponibilidade dependem de navegador, GPU e memória;
- o texto em português pode ter qualidade inferior a idiomas mais representados
  no treinamento.

## Privacidade

As mensagens não são enviadas a um backend da aplicação. O primeiro uso baixa
artefatos externos do modelo, e o navegador mantém seu próprio cache. Conversas
ficam em IndexedDB por até sete dias e podem ser removidas manualmente.
