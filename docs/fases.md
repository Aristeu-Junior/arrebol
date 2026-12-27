# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | Pronta |
| 3 | Multijogador | Pronta |
| 4 | Contas e personagens salvos | Pronta; falta criar o banco no ar |
| 5 | Combate | Pronta; o autor jogou e gostou da luta |
| 6 | Classes, atributos e ficha (**marco 1: jogar com amigos**) | Pronta para experimentar; jogar com amigos depende da hospedagem |
| 6.1 | Combate que se entende só de olhar | Pronta para experimentar |
| 6.2 | Árvore de habilidades: cada pessoa escolhe sua direção | Pronta para experimentar |
| 6.3 | Raças com personalidade, com o Goblin | Pronta para experimentar |
| 6.4 | Visual novo: ícones, armas, trajes, vila e paisagem | Pronta para experimentar |
| 6.5 | Gente do vale: mercadores, moradores e objetivos ligados ao mundo | Pronta para experimentar |
| 6.6 | Minimapa, tela limpa e controles | A seguir |
| 7 | Equipamento, floco de neve e mundo grande | Pronta para experimentar |
| 8 a 11 | Primeira região completa (**marco 2: alfa fechado**) | Chefes e regiões já existem; faltam cavernas, raids e montarias |
| 12 a 17 | Vida de MMO (**marco 3: alfa aberto**) | |
| 18 a 20 | O mundo cresce (**marco 4: beta**) | |
| 21 a 24 | Fim de jogo e lançamento (**marco 5: versão 1.0**) | |

## Decisões tomadas

- 2D em pixel art, visto de cima. Chão em blocos de 32 pixels, personagens em quadros de 64.
- Todas as mitologias num mundo só. O jogo não tem relação com outros projetos do autor.
- O servidor decide tudo; o navegador só pede e mostra.
- Loja só de cosméticos, sem caixa de recompensa.
- Conta sem e-mail: usuário, senha e um código de resgate. Quanto menos dado pessoal, melhor.
- Banco Postgres de qualquer fornecedor. No ar, o Neon, porque o plano grátis do Supabase aceita só dois projetos ativos e não faz cópias.
- Quem não tem conta joga como visitante, e nada dele fica guardado.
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

## Fase 4: o que foi feito

- Cadastro e entrada com usuário e senha, sessão de 60 dias por aparelho, código de resgate para quem esquece a senha, e apagar conta ou personagem.
- Até quatro personagens por conta, com cinco raças, sorteio de aparência e nome único no jogo inteiro (acento, espaço e maiúscula não contam como diferença).
- Posição, nível e aparência guardados ao sair, a cada 10 segundos e quando o servidor desliga. Numa queda feia do servidor, perdem-se no máximo os últimos 10 segundos.
- Uma conta só pode estar no vale uma vez: entrar em outro aparelho tira o primeiro, com aviso, e continua do mesmo ponto.
- Visitante joga sem conta, com nome numerado e em cor apagada.
- Cópia de segurança diária, criptografada, que se restaura sozinha num banco vazio para provar que presta. Guardada por 30 dias. Como ligar: [no-ar.md](no-ar.md).

O que se guarda de cada pessoa: usuário, senha e código embaralhados (não dá para lê-los de volta) e os personagens. Endereço de internet só fica na memória, por minutos, para segurar quem tenta adivinhar senhas.

## Fase 5: o que foi feito

- Golpe comum e três habilidades por arma, esquiva que gasta fôlego, seis elementos com marcas (queimando, lento, atordoado, envenenado, enfraquecido, exposto), fraquezas e resistências.
- Todo golpe de inimigo aparece no chão antes de valer: a mancha enche e acerta quando completa. O contorno passa por cima das árvores.
- Javali de Erimanto na Mata Vermelha, draugr na Boca da Gruta, fogo-fátuo no Açude Parado e dois bonecos de treino na vila, que mostram o dano por segundo. Ninguém ataca dentro da vila.
- Inimigos se revezam: dois golpes contra a mesma pessoa chegam com pelo menos 0,42 s de folga. Sem isso, três draugr juntos tiravam 80 de vida num instante.
- Cair faz acordar na praça em 5 segundos, sem perder nada, com 3 segundos de proteção.
- O navegador mostra o próprio golpe na hora; o dano é do servidor. Ele confere cada acerto pelo que a pessoa via na tela (até 0,4 s atrás) e cada golpe sofrido pelo relógio dela (até 0,3 s), para que esquivar na hora certa funcione mesmo com internet lenta.
- Computador: clique no inimigo para correr e bater sozinho; quem anda com WASD bate para onde o cursor aponta. Q, E, R ou 1, 2, 3 nas habilidades, espaço na esquiva, J bate no mais perto. Celular: toque no inimigo ou use os botões.
- Golpe comum sai sozinho enquanto há alvo, mas nunca passa na frente de uma habilidade ou esquiva que a pessoa apertou.
- Sons simples, feitos na hora por código, com botão de desligar. Som de verdade é a fase 23.
- `npm run robos -- --luta`: robôs que caçam, batem e esquivam. Com `--sem-esquiva`, servem para medir se a luta castiga quem não desvia.
- Corrigido um engasgo que vinha da fase 3: de vez em quando, quem começava a andar parava por 50 ms na tela dos outros.

Medido com 50 robôs lutando, 150 ms de atraso e tremor de 40 ms: nenhuma correção de posição, nenhuma queda de conexão, 9% de um processador no servidor e 105 MB de memória sem banco. No navegador, 4,7 ms de código por quadro.

Quatro robôs em dois minutos: esquivando, 22 vitórias, nenhuma derrota e 14 de dano sofrido; sem esquivar, 32 vitórias, 3 derrotas e 1.081 de dano sofrido.

## Fase 6: o que foi feito

- Seis classes, cada uma com golpe comum e cinco habilidades: Guardião, Lâmina, Caçador, Mago, Sacerdote e Bardo. A arma vem da classe. As habilidades abrem nos níveis 1, 1, 2, 4 e 6.
- Níveis 1 a 10. Todo mundo que ajudou a derrubar um inimigo ganha experiência; bicho muito mais fraco dá menos.
- Três pontos de atributo por nível. A ficha mostra o que muda antes de confirmar e dá para devolver os pontos fora da luta, de graça por enquanto.
- Cada raça tem um dom: Humano aprende mais, Elfo acerta mais críticos e anda mais rápido, Anão aguenta mais e não fica atordoado, Orc entra em fúria com pouca vida, Dracônico tem fogo mais forte.
- Bênçãos (muralha, coragem, veneno, sede de sangue, olho de águia, marcha, balada, fúria) e escudos. Aparecem num anel aos pés, numa bolha em volta do corpo e ao lado da vida, com o tempo que resta.
- Inimigos com nível, mostrado em cor conforme o perigo: javali 1 a 3, fogo-fátuo 3 a 5, draugr 6 a 8.
- Teclas do gênero: 1 a 5 (ou Q, E, R, T, G) nas habilidades, espaço pula, Shift ou V esquiva, Tab troca de alvo, C ficha, K habilidades, M mapa, botão direito na habilidade 1. Todas podem ser trocadas em Menu, Teclas.
- **Ctrl não pode ser tecla do jogo**: Ctrl+W fecha a aba, e o navegador não deixa impedir.
- Mapa do vale com o lugar da pessoa, os bichos e os níveis. Menus que quase não se usam foram para dentro de Menu.
- Visitante escolhe classe e raça antes de entrar e pode trocar de classe na ficha. Personagem salvo não troca de classe nem de raça.
- `npm run amostra` monta a versão de teste, de uma página só e sem servidor. Só nela existe o botão de subir de nível.

O pulo por enquanto é só gesto: não desvia de golpe nem passa por cima de nada.

Medido por simulação: as seis classes vencem pelo menos 70% dos duelos contra javali, fogo-fátuo e draugr do próprio nível, e a mais lenta leva menos de 1,7 vez o tempo da mais rápida (`MOSTRAR=1 npx vitest run apps/server/test/luta.test.ts` mostra a tabela). Com 50 robôs lutando e 150 ms de atraso, nenhuma discordância entre navegador e servidor e nenhuma queda. Os `ajustes` que os robôs contam são o esperado: o navegador não adivinha que a pessoa ficou lenta ou acelerou.

## Fase 6.1: o que foi feito

- Cada uma das 36 habilidades tem desenho e som próprios, em `apps/client/src/cena/golpes.ts`. Um teste garante que nenhuma fica sem desenho e que nenhum se repete.
- O inimigo mostra um sinal sobre a cabeça enquanto prepara o golpe: corte, investida, área ou tiro. Os perigosos trazem o nome e quanto tempo falta. Contra outra pessoa, o sinal fica apagado.
- No chão, cada tipo de golpe tem uma textura além da cor: setas na investida, um anel que fecha na área, pontilhado no tiro.
- O dano causado salta do inimigo. O sofrido cai ao lado da pessoa, em vermelho e com o nome do golpe. Cura à direita, escudo em azul. "Esquivou!" e "Interrompido!" aparecem quando acontecem.
- Marcas viraram figuras no corpo: estrelas girando, chamas, gelo nos pés, gotas, setas para baixo e mira. O nome só aparece nas três primeiras vezes.
- Golpe forte trava o gesto por um instante, o inimigo se dobra e quem cai voa um pouco. A experiência sai do inimigo e entra na pessoa.
- Ao cair, a tela diz quem derrubou e com que golpe.
- Durante a luta, menus, conversa e nomes se apagam, e árvores que escondem um inimigo ficam transparentes. Golpes de outras pessoas aparecem mais fracos.
- Menu, Luta na tela: números, golpes dos outros, tela limpa, tremor e pausa. Quem pede menos movimento ao sistema já começa sem tremor nem pausa.
- O protocolo subiu para 6: `aviso` diz golpe, jeito, peso e alvo; `dano` diz o golpe; `esquivou` é novo; `cancela` diz se foi interrompido.

Falta ouvir de quem joga: a fase fecha quando alguém que nunca jogou entender dez segundos de luta.

## Fase 6.2: o que foi feito

- Cada classe tem três caminhos de cinco talentos, em `packages/shared/src/combate/arvore.ts`. Cada nível depois do primeiro dá um talento, separado dos pontos de atributo. Dentro do caminho eles vêm em ordem, e dá para misturar caminhos.
- O terceiro talento de cada caminho abre uma habilidade nova: são 18, com desenho, som e ícone próprios. Os outros mudam uma habilidade que a pessoa já tem ou a deixam mais forte.
- A pessoa escolhe as cinco habilidades dos botões, fora da luta. Refazer a árvore é de graça, na vila.
- O golpe comum ganha a cor do caminho em que a pessoa mais avançou, e quem está perto também vê.
- Dois Caçadores de caminhos diferentes vencem em tempo parecido: contra os três inimigos do vale, no nível 6, os três caminhos levam de 5,7 a 6,7 segundos em média. Nas outras classes, o caminho mais lento leva no máximo 25% mais que o mais rápido. `MOSTRAR=1 npx vitest run apps/server/test/luta.test.ts -t caminhos --silent=false` mostra a tabela.
- Veneno e fogo novos não apagam mais um mais forte que já estava lá.
- O protocolo subiu para 7: `golpe` diz a habilidade, `campo` e `corrente` também; `devolveu` e `explodiu` são novos; chegam `aprender`, `esquecer` e `barra`. O banco ganhou as colunas `caminhos` e `barra`.

## Fase 6.3: o que foi feito

- Cada raça tem um dom, uma fraqueza e uma habilidade ativa, em `packages/shared/src/combate/racas.ts`. A habilidade abre no nível 3 e tem botão próprio (F), fora das cinco escolhidas.
- Humano: Segundo fôlego enche o fôlego. Elfo: Passo leve faz os inimigos perderem a pessoa de vista, e o golpe que quebra o sumiço é crítico. Anão: Pele de pedra anula um golpe. Orc: Urro põe os inimigos para correr. Dracônico: Sopro de fogo em leque. Goblin: Bomba que joga todos para longe.
- Fraquezas novas: Elfo tem menos vida, Anão anda mais devagar, Orc recebe menos cura, Dracônico sofre mais com gelo, Goblin tem menos vida e menos dano.
- Goblin é a sexta raça: cabeça própria, corpo baixo, e toda roupa e todo cabelo servem nele. O dom dele, mais ouro e mais itens, passou a valer na fase 6.5.
- Na simulação, as seis raças vencem em todas as classes. O tempo médio da mais lenta fica a menos de 15% do da mais rápida, e a mais rápida nunca é a que menos sofre.
- O jogador simulado parou de puxar o inimigo para fora do território dele, onde ele desiste e volta curado. As tabelas ficaram mais justas, e o Armadilheiro e o caminho do Sangue ganharam um pouco de força.
- Corrigido um defeito que vinha da 6.1: quem subia de nível ou aprendia um talento acelerado por uma bênção perdia a rapidez por um instante, e o navegador discordava do servidor.
- O protocolo subiu para 8: a ação 6 agora é a da raça, a esquiva é a 7 e o pulo, a 8.

## Fase 6.4: o que foi feito

- Os ícones foram todos redesenhados, com 40 pixels de lado, volume, luz do alto e um fundo que diz o tipo do golpe. O pincel é `apps/client/src/arte/gravura.ts`: trabalha só com números, por isso é testado fora do navegador. Um teste garante que nenhum se parece com outro.
- Cada classe tem três armas à escolha, 18 ao todo, em `ARMAS_DA_CLASSE`. Por enquanto muda só o desenho e, em algumas, o jeito de bater: lança espeta, rapieira corta (`movimentoDaArma`).
- O mesmo desenho de arma serve para o ícone e para a mão (`apps/client/src/arte/armas.ts`). `ferramentas/arte/armas.mjs` mede no acervo o ângulo e o lugar da mão em cada quadro e desenha a arma ali. Só o arco ainda vem pronto do acervo, porque a corda puxada muda de forma.
- Trajes novos: elmo alado e ombreiras no Guardião, aljava no Caçador, manto curto no Sacerdote, chapéu de pena no Bardo; bandana e chapéu da lua para quem quiser. A aparência ganhou a parte `ombros`.
- A vila ganhou praça de pedra, feira com três barracas, ferraria, poço, quadro de avisos, arcos nas entradas, bancos, bandeirolas e mais duas casas. O vale ganhou platôs, túmulos na boca da gruta, tendas dos Pactários, horta, trapiche no açude e canteiros de flores.
- O que o acervo não tinha foi desenhado em `ferramentas/arte/proprias.ts`.
- `apps/client/src/cena/Ambiente.ts` cuida de sombras compridas, manchas no gramado, sombra de nuvens, fumaça, fagulhas, borboletas, vaga-lumes e pássaros. Não muda regra nenhuma. Quem pede menos movimento ao sistema fica só com sombras e cores.
- Objetos fora da tela não são mais desenhados.
- O protocolo subiu para 9, porque a aparência viaja com uma parte a mais.

## Fase 6.5: o que foi feito

- Oito moradores: Marta (guarda), Tobias (padeiro), Lívia (fruteira), Amina (panos e trocas), Ingrid (ferreira), Nilo (pescador, no trapiche), Anselmo (lavrador) e Veska (nas tendas dos Pactários). Fala-se com X, com o botão que aparece perto deles, ou com um clique: a pessoa anda até lá sozinha.
- Nove objetivos em `packages/shared/src/gente/objetivos.ts`. Uns pedem para derrotar, outros para juntar, levar, falar ou visitar, sempre em lugares que já existem no vale. Uma seta mostra o rumo, e o mapa marca o lugar.
- Ouro e seis coisas: pão e maçã curam, inclusive na luta (H); o fio de Ariadne leva de volta à praça; presa, brasa e osso caem dos bichos e a Amina compra. A Ingrid amola a arma.
- A mochila (B) mostra objetivos e coisas. O equipamento chegou na fase 7.
- O dom do Goblin está valendo: 25% mais ouro e mais chance de achar coisas.
- O servidor decide preço, distância, recompensa e o que cai (`apps/server/src/mundo/Convivio.ts`), e grava na hora cada troca e cada entrega. O banco ganhou a coluna `bolsa`.
- O protocolo subiu para 10: chegam `tratar` e `usar`, o jogador leva a `bolsa`, e o evento `achou` é novo.

## Fase 7: o que foi feito

- **Floco de neve.** A árvore de cada classe virou um floco de 55 nós: seis pontas a partir do centro. Nada se desaprende, e no nível 30 a experiência segue virando centelhas até o floco se completar. Aprender pede segurar o botão, e ao fim o personagem mostra o que aprendeu. São 60 habilidades novas, 36 combos e uma segunda página da barra (6 a 0).
- **Equipamento.** 295 peças em `packages/shared/src/equipamento`: 153 armas (51 espadas, 22 arcos, 18 cajados e mais nove tipos), elmos, ombreiras, armaduras, botas, capas, amuletos e anéis. Seis raridades, de comum a mítica, com atributos sorteados e dons. A arma, a roupa e a capa aparecem no corpo e no retrato. Cada peça diz de quem cai.
- **Mundo.** De 80 por 60 para 240 por 200 blocos: dez vezes a área. Além do vale há 16 regiões, cada uma com chão, céu, clima, mata, construções, inimigos e chefe próprios. Uma linha por região em `mundo/regioes.ts`.
- **Inimigos.** 50 tipos de inimigo, 15 deles chefes. Três chefes não estão no mapa de propósito: descobrir onde moram é parte do jogo.
- **Objetivos.** 39, dos quais 30 levam para fora do vale, do nível 3 ao 29.
- **Viagem.** Quem pisa numa região passa a viajar para ela pelo mapa, fora de luta. A primeira vez é a pé.
- **Equilíbrio.** Um teste luta em cada região com as seis classes, no nível e com a roupa que se tem ali: os inimigos comuns caem em menos de 24 segundos e os chefes são vencidos por uma pessoa sozinha pelo menos metade das vezes.
- O protocolo subiu para 13. O mapa de quem já jogava continua valendo: o vale não saiu do lugar.

### Melhorias depois da fase 7

- **Câmera.** O mundo aparece de mais longe, em escala inteira (`cena/zoom.ts`), e o minimapa virou um círculo no canto, com o nome do lugar.
- **Tela.** Retrato com vida e fôlego, menus por ícone, pausa, diário e conversa com moradores refeitos (`tela.css`, `ui/`). Nomes trocados: Menu virou Opções, Ficha virou Personagem, Conversar virou Conversa e Botões da luta virou Barra de ação; os objetivos saíram da mochila para o Diário.
- **Floco.** As pontas de fora custam mais e as provas pedem objetivos cumpridos com os moradores.
- **Falas.** 180 falas de moradores, escolhidas pela classe, pela raça, pelo nível, pelo que a pessoa já fez e por onde já passou (`gente/falas.ts`). Não se repetem enquanto houver outra que sirva.
- **Roupas.** Cada peça tem forma própria. O quarto campo de `desenho`, em `equipamento/vestes.ts`, traz adornos (`arte/adornos.ts`: chifres, peles, asas, saiotes) e estampas (`arte/estampas.ts`), como `pele:madeira+onca:preto`. O ícone usa os mesmos desenhos. Um teste reprova duas roupas do mesmo lugar com a mesma forma: trocar só a cor não basta.
- **Monumentos.** `ferramentas/arte/volume.ts` dá fundura, face lateral e pé a 48 construções. Construção nova entra em `VOLUMES`. A sombra de contato é pintada em `cena/Ambiente.ts`.
- **Versão de teste.** `npm run amostra` começa com roupas para provar e todas as regiões abertas no mapa.

### Aparar, para experimentar

- **Como é.** Um botão novo (o direito do mouse, U, ou o das espadas cruzadas no celular) ergue a arma por 16 passos, 0,27 s. Golpe de perto que chega nesse tempo não fere, e o inimigo fica atordoado por 1,2 s e exposto. Tiro volta para quem atirou, com o dano dele. Área no chão não se apara: só saindo.
- **O preço.** Gasta 20 de fôlego e descansa 0,9 s. Quem acerta recebe o fôlego de volta e já pode aparar de novo; quem erra leva o golpe inteiro e, com a arma erguida, não faz mais nada.
- **A hora.** O sinal em cima do inimigo fica dourado 0,34 s antes do golpe, só no que dá para aparar.
- **Onde mora.** Tempos em `combate/corpo.ts` (`JANELA_DO_APARAR` e vizinhos), o que se apara em `daParaAparar`, o prêmio em `Luta.aparou`. O servidor confere pelo relógio da pessoa, como na esquiva. O protocolo subiu para 14.

### Sem andar pelo mouse

- No computador, o mouse não move o personagem: o botão esquerdo bate para onde o cursor aponta e o direito apara. Clicar num morador ao alcance abre a conversa. No celular, tocar no chão continua andando.
- O golpe comum de perto só dá o passo à frente quando há inimigo na direção da mira (`Acao.noVazio`). Sem isso, bater no vazio era um jeito de andar pelo mouse.

### Como crescer o que há

- **Região**: uma entrada em `REGIOES`, com blocos contados do canto dela. O chão vem do bioma (`biomas.ts`); o clima, de `cena/Clima.ts`; o céu, de `CEU`.
- **Inimigo**: ficha em `combate/bichos.ts` e aparência em `ferramentas/arte/pecas.mjs` (forma de gente, montada com peças, `enfeite` e `arma`) ou em `bestas.ts` (corpo próprio). Depois `npm run arte`. A folha dele só é baixada quando alguém chega perto.
- **Peça**: uma linha em `equipamento/armas.ts` ou `vestes.ts`. O desenho da arma sai do texto da linha.
- **Construção**: desenho em `ferramentas/arte/lugares.ts` e colisão em `mundo/objetos.ts`.
- Cenário, sombras e fumaça existem só perto da câmera (`cena/perto.ts`). Não percorra `mapa.objetos` a cada quadro: são quase 17 mil.

## O que as próximas fases precisam saber

- Morador novo entra em `gente/moradores.ts`; objetivo, em `gente/objetivos.ts`; coisa, em `gente/itens.ts`, com desenho em `gravarCoisa` (`arte/icones.ts`). Um teste confere que dá para chegar a cada morador, que nenhum bicho enxerga quem conversa e que cada objetivo se cumpre.
- `bencaos` viaja em 16 bits e os 16 estão ocupados. A próxima bênção pede `uint32` e um protocolo novo.
- A fase 10 (missões) parte de `Bolsa.ativos` e `Bolsa.feitos`; a 7 (itens) parte de `Bolsa.itens`.

- Arma nova: entra em `OPCOES.arma` e `ARMAS_DA_CLASSE`, ganha desenho em `arte/armas.ts`, fundo em `arte/icones.ts` e pose em `ferramentas/arte/armas.mjs`; depois `npm run arte`.
- As barracas têm espaço para alguém atrás do balcão, embaixo do toldo.

- Habilidade de uma pessoa se lê com `habilidadeDe(classe, caminhos, nome)`; `habilidade(nome)` é a versão sem talentos. O corpo leva a barra e os caminhos, porque a recarga é prevista no navegador.
- A especialização (fase 18) parte de `caminhoPrincipal(caminhos)`.
- Um servidor com todo mundo no nível 10, para testar a árvore: `npx tsx e2e/servidor-alto.ts 2598`, depois de `npm run build`.
- Habilidade nova precisa de um desenho em `golpes.ts` e de um ícone em `arte/icones.ts`; som em `arte/som.ts` é opcional. Bicho novo ganha sinal e textura sozinho, pelo formato do ataque (`jeitoDoAtaque`).

- Regras de classe, raça, nível e atributo: `packages/shared/src/combate/classes.ts`. Habilidades: `habilidades.ts`. Bênçãos: `bencaos.ts`. Desenho: `apps/client/src/cena/Efeitos.ts`.
- `numerosDe(ficha)` transforma tudo em números de luta. Os talentos que mexem em números já entram ali; os equipamentos (7) também devem entrar.
- O navegador prevê o próprio corpo com `darPasso`. O que muda passo, ritmo, recarga ou fôlego precisa estar em `Corpo`; o que só muda dano, vida ou marca pode ficar no servidor.
- A barra escolhida fica em `ficha.barra`. Um espaço que o nível ainda não abriu guarda a habilidade da classe que vai estreá-lo.
- Chefes da fase 8 em diante precisam decidir se resistem ao Urro e à Bomba (`assusta` e `empurrao`).
- Experiência, nível e pontos ficam guardados por `Vale.guardar`. Coluna nova entra com um passo novo no fim de `apps/server/src/banco/migracoes.ts`; nunca mude um passo que já foi para o ar.
- A vida não fica guardada: quem sai e volta entra com ela cheia. Não há luta entre pessoas.
- `ficha.versao` impede que um servidor antigo escreva por cima de um novo; toda gravação de personagem deve conferi-la.
- Para o que não pode se perder nem por 10 segundos (saque raro, troca), chame `guardar` na hora.
- O menu Aparência ainda troca qualquer roupa de graça; os equipamentos de verdade chegam com o inventário.

## Antes do alfa aberto

- Silenciar e denunciar na conversa.
- ECA Digital: idade, conversa limitada para menores e vínculo com responsável. Hoje o cadastro não pergunta a idade.
