# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | Pronta |
| 3 | Multijogador | A seguir |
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
- Arte de terceiros só com licença CC0, OGA-BY ou CC-BY: pede crédito, mas não obriga a compartilhar as versões modificadas.

## Fase 1: o que foi feito

- Cliente, servidor e regras compartilhadas em TypeScript, no mesmo repositório.
- Tela inicial desenhada por código, com estado do servidor, pessoas online e latência.
- Reconexão automática e aviso quando o navegador está com uma versão antiga.
- Testes automáticos a cada mudança e receita de publicação.

## Fase 2: o que foi feito

- Vale do Arrebol, um mapa de teste de 80 x 60 blocos: vila, roça, açude, rio com ponte, cachoeira, gruta fechada, acampamento e mata.
- Andar por teclado, clique ou toque, com colisão, desvio de quinas e busca de caminho.
- Luz de entardecer com postes, janelas e fogueira; folhas no vento; copas que ficam transparentes quando se passa por trás.
- Personagem em camadas, com cinco raças, dois corpos, cabelo, barba, sete partes de roupa e cores. Troca na hora e fica guardado no navegador.
- `npm run arte`: busca as artes livres numa versão fixa, confere a licença de cada arquivo, monta as folhas e gera o `CREDITOS.md`.

## O que a fase 3 precisa saber

- Mapa, colisão, velocidade e busca de caminho já estão em `packages/shared` e não dependem do navegador: o servidor deve usar as mesmas funções (`criarPousoAlto`, `andar`, `cabe`).
- A posição ainda é decidida no navegador. Ela passa para o servidor na fase 3, com `limparAparencia` validando a roupa de quem entra.
- `Personagem` só desenha; serve igual para os outros jogadores.
