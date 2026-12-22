# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | A seguir |
| 3 | Multijogador | |
| 4 | Contas e personagens salvos | |
| 5 | Combate | |
| 6 | Classes, atributos e ficha (**marco 1: jogar com amigos**) | |
| 7 a 11 | Primeira região completa (**marco 2: alfa fechado**) | |
| 12 a 17 | Vida de MMO (**marco 3: alfa aberto**) | |
| 18 a 20 | O mundo cresce (**marco 4: beta**) | |
| 21 a 24 | Fim de jogo e lançamento (**marco 5: versão 1.0**) | |

## Decisões tomadas

- 2D em pixel art, visto de cima. Chão em blocos de 32 pixels, personagens em quadros de 64.
- Todas as mitologias num mundo só. O jogo não tem relação com outros projetos do autor.
- O servidor decide tudo; o navegador só pede e mostra.
- Loja só de cosméticos, sem caixa de recompensa.

## Fase 1: o que foi feito

- Cliente, servidor e regras compartilhadas em TypeScript, no mesmo repositório.
- Tela inicial desenhada por código, com estado do servidor, pessoas online e latência.
- Reconexão automática e aviso quando o navegador está com uma versão antiga.
- Testes automáticos a cada mudança e receita de publicação.
