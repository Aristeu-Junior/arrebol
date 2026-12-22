# Arrebol

MMORPG de fantasia em pixel art que abre direto no navegador, com criaturas de todas as mitologias.

![Tela inicial](docs/tela-inicial.png)

**Andamento:** fase 1 de 24. Veja [docs/fases.md](docs/fases.md).

## Rodar no seu computador

Precisa do [Node.js 22](https://nodejs.org) ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Abra em duas abas para ver a contagem de pessoas mudar.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Liga cliente e servidor, atualizando a cada mudança |
| `npm test` | Testes rápidos das regras, do servidor e da arte |
| `npm run test:e2e` | Abre o jogo num navegador de verdade e confere a tela (peça `npm run build` antes) |
| `npm run build` e `npm start` | Monta e roda a versão final em http://localhost:2567 |

## Como está organizado

| Pasta | Conteúdo |
| --- | --- |
| `apps/client` | O que roda no navegador: Phaser (mundo) e React (menus) |
| `apps/server` | O servidor do jogo: Node.js e Colyseus |
| `packages/shared` | Regras e mensagens que os dois lados usam |
| `e2e` | Testes no navegador |

## Colocar no ar

O arquivo `render.yaml` publica o jogo no plano gratuito do Render. Depois da primeira vez, toda mudança que entra na `main` e passa nos testes vai ao ar sozinha.

No plano gratuito o servidor dorme após 15 minutos sem ninguém e leva cerca de um minuto para acordar.
