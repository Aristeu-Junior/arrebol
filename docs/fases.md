# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | Pronta |
| 3 | Multijogador | Pronta |
| 4 | Contas e personagens salvos | A seguir |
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

## Fase 3: o que foi feito

- Sala `vale` no servidor, com até 100 pessoas; quando enche, abre outra cópia sozinha.
- O navegador manda só para que lado quer ir, em passos numerados de 1/60 de segundo. O servidor refaz a conta com as mesmas regras e no ritmo do relógio dele: mandar mais passos não faz ninguém correr mais.
- O próprio personagem anda na hora (`Previsao`) e só é corrigido se o servidor discordar. Os outros aparecem um pouco atrasados, e por isso lisos (`Trilha` e `RelogioDoServidor`).
- Cada um recebe só quem está perto da sua tela.
- Nome na tela inicial, nome sobre a cabeça, conversa com quem está por perto, balões de fala, limite contra excesso de mensagens.
- Queda de internet: o lugar fica guardado por 20 segundos e o jogo volta sozinho. Fechar a aba sai na hora.
- `npm run robos`: jogadores de mentira para testar, com atraso simulado.

Medido neste repositório com 50 robôs, 150 ms de atraso e tremor de até 40 ms: nenhuma correção de posição, nenhuma queda, 7% de um processador no servidor. No navegador, 3,2 ms de código por quadro e 4 KB/s recebidos com 52 pessoas no vale.

## O que a fase 4 precisa saber

- O nome e a aparência ainda vêm do navegador (`localStorage`) e só são conferidos. Com contas, passam a vir do banco. Nome igual hoje ganha um número no fim.
- A posição se perde quando a sala fecha ou a pessoa sai: todo mundo nasce na praça. `Vale.onJoin` é onde entra a posição salva; `Vale.onLeave`, onde ela deve ser gravada.
- `Vale.levar` põe alguém em outro lugar de uma vez; o navegador já aceita isso sem deslizar.
- O tempo que o Colyseus informa em `setSimulationInterval` sai errado com o envio automático desligado; por isso o `Vale` mede o próprio relógio.
- Ainda não há como silenciar ou denunciar alguém na conversa. Precisa existir antes do alfa aberto.
