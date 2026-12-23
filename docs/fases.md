# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | Pronta |
| 3 | Multijogador | Pronta |
| 4 | Contas e personagens salvos | Pronta; falta criar o banco no ar |
| 5 | Combate | Pronta para experimentar; só fecha quando o autor jogar dez minutos e achar a luta gostosa |
| 6 | Classes, atributos e ficha (**marco 1: jogar com amigos**) | A seguir |
| 7 a 11 | Primeira região completa (**marco 2: alfa fechado**) | |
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

## O que a fase 6 precisa saber

- Quem decide as habilidades hoje é a arma (`kitDaArma`, em `packages/shared/src/combate/habilidades.ts`). As classes entram no lugar dela, com cinco habilidades: a barra, os ícones (`arte/icones.ts`) e as teclas hoje têm quatro espaços mais a esquiva.
- `VIDA_MAXIMA`, `FOLEGO_MAXIMO` e o dano são iguais para todos. Os atributos precisam entrar em `Corpo` ou ao lado dele, e valer dos dois lados, porque o navegador prevê os próprios golpes.
- O acontecimento `morte` já diz quem derrubou (`de`), e `Bicho.odio` diz quem ajudou: é daí que sai a experiência.
- A vida não fica guardada: quem sai e volta entra com ela cheia. Quem cai da internet pode apanhar durante os 20 segundos em que o personagem espera.
- Quem sai enquanto está caído volta na praça.
- Não há luta entre pessoas; os golpes só acertam bichos.
- `nivel` já existe no banco e na lista de personagens, mas nada o muda ainda. Experiência e o resto entram com um passo novo no fim de `apps/server/src/banco/migracoes.ts`; nunca mude um passo que já foi para o ar.
- O que precisa ser guardado passa por `Vale.guardar`, que só grava se algo mudou. Para o que não pode se perder nem por 10 segundos (saque raro, troca), chame `guardar` na hora.
- `ficha.versao` impede que um servidor antigo escreva por cima de um novo; toda gravação de personagem deve conferi-la.
- O menu Aparência ainda troca qualquer roupa de graça; os equipamentos de verdade chegam com o inventário.

## Antes do alfa aberto

- Silenciar e denunciar na conversa.
- ECA Digital: idade, conversa limitada para menores e vínculo com responsável. Hoje o cadastro não pergunta a idade.
