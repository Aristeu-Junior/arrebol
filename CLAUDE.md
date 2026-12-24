# Arrebol

MMORPG 2D em pixel art no navegador. Leia `docs/fases.md` antes de começar: ele diz em que fase estamos e o que já foi decidido.

## Regras do projeto

- O autor escreve em português. Código, comentários, commits e textos do jogo também são em português.
- Nada do que vem do cliente é confiável. Dano, saque, posição e trocas são decididos no servidor.
- Regras de jogo ficam em `packages/shared`, sem depender de Phaser, React ou Colyseus, para poderem ser testadas sozinhas.
- Mudou a conversa entre cliente e servidor de um jeito incompatível? Suba `VERSAO_DO_PROTOCOLO`.
- Pixel art sempre em escala inteira (`enquadrar`, em `apps/client/src/cena/zoom.ts`). Nunca suavize nem use meio pixel.
- Imagens que as animações usam são criadas uma vez só (`figura`); recriá-las quebra o jogo ao redimensionar.
- Arte de terceiros entra só pelo catálogo em `ferramentas/arte`, que confere licença e autoria. Nunca edite `apps/client/src/arte/gerado` nem `CREDITOS.md` à mão: rode `npm run arte`.
- Objeto novo no cenário: recorte em `ferramentas/arte/cenario.mjs`, ou desenho próprio em `ferramentas/arte/proprias.ts`, e colisão em `packages/shared/src/mundo/objetos.ts`.

## Antes de entregar

Rode `npm run check`. Olhe as capturas em `test-results/` no tamanho de computador e de celular. Ao fechar uma fase, atualize `FASE_ATUAL` e `docs/fases.md`.

Trabalhe em um ramo por fase (`fase-2`, `fase-3`) e abra um pull request.
