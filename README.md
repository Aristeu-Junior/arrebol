# Arrebol

MMORPG de fantasia em pixel art que abre direto no navegador, com criaturas de todas as mitologias.

![Luta contra os draugr na Boca da Gruta](docs/luta.png)

![A vila de Pouso Alto](docs/vila.png)

![Várias pessoas no vale](docs/juntos.png)

![Escolha de personagem](docs/personagem.png)

![Tela inicial](docs/tela-inicial.png)

**Andamento:** fase 6.3 de 24. Veja [docs/fases.md](docs/fases.md).

## Rodar no seu computador

Precisa do [Node.js 22](https://nodejs.org) ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. As contas criadas aqui ficam na pasta `.dados`, só no seu computador. Apague a pasta para começar do zero.

Abra em duas janelas para ver um personagem na tela do outro. Para encher o vale, rode `npm run robos` em outro terminal.

## Como se joga

| | Computador | Celular |
| --- | --- | --- |
| Andar | WASD ou setas | Toque no chão |
| Lutar | Botão esquerdo bate para onde o cursor aponta | Toque no inimigo ou no botão grande |
| Habilidades | 1 a 5, ou Q, E, R, T e G. As da segunda página, de 6 a 0 | Botões menores; o botão 2 troca de página |
| Habilidade da raça | F | Botão no canto de cima |
| Esquivar | Shift ou V | Botão da bota |
| Aparar | Botão direito ou U, quando o sinal do inimigo ficar dourado | Botão das espadas cruzadas |
| Pular | Espaço | Botão da seta |
| Trocar de alvo | Tab | Toque em outro inimigo |
| Ficha, habilidades e mapa | C, K e M | Botões do alto |
| Conversar | Enter | Conversar |

Em Habilidades ficam o floco de talentos e a escolha dos botões. A árvore é um floco de neve que só cresce: nada se desaprende.

No computador, as teclas podem ser trocadas em Menu, Teclas.

Saia da área vermelha antes que ela encha.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Liga cliente e servidor, atualizando a cada mudança |
| `npm test` | Testes rápidos das regras, do servidor e da arte |
| `npm run test:e2e` | Abre o jogo num navegador de verdade e confere a tela (peça `npm run build` antes) |
| `npm run robos` | Põe 50 jogadores de mentira no vale. Aceita `-- --quantos 10 --atraso 150 --luta` |
| `npm run arte` | Remonta as folhas de arte e a lista de créditos (só quando a arte mudar) |
| `npm run build` e `npm start` | Monta e roda a versão final em http://localhost:2567 |

## Como está organizado

| Pasta | Conteúdo |
| --- | --- |
| `apps/client` | O que roda no navegador: Phaser (mundo) e React (menus) |
| `apps/server` | O servidor do jogo: Node.js e Colyseus |
| `packages/shared` | Regras e mensagens que os dois lados usam |
| `ferramentas/arte` | Catálogo e montador das artes livres |
| `ferramentas/copia` | Cópia de segurança do banco |
| `e2e` | Testes no navegador |

## Arte

Personagens e cenário são do projeto Liberated Pixel Cup, com crédito a cada artista em [CREDITOS.md](CREDITOS.md) e dentro do jogo.

## Colocar no ar

O passo a passo está em [docs/no-ar.md](docs/no-ar.md). Depois da primeira vez, toda mudança que entra na `main` e passa nos testes vai ao ar sozinha.

No plano gratuito o servidor dorme após 15 minutos sem ninguém e leva cerca de um minuto para acordar.
