# Fases

Plano completo: https://claude.ai/artifact/ULrA2e5MKWL4qMQy48RMcC

| Fase | Entrega | Situação |
| --- | --- | --- |
| 1 | Esqueleto do projeto | Pronta; falta criar a hospedagem |
| 2 | Mundo em pixel art e personagem | Pronta |
| 3 | Multijogador | Pronta |
| 4 | Contas e personagens salvos | Pronta; falta criar o banco no ar |
| 5 | Combate | A seguir |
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

## O que a fase 5 precisa saber

- `nivel` já existe no banco e na lista de personagens, mas nada o muda ainda. Vida, experiência e o resto entram com um passo novo no fim de `apps/server/src/banco/migracoes.ts`; nunca mude um passo que já foi para o ar.
- O que precisa ser guardado passa por `Vale.guardar`, que só grava se algo mudou. Para o que não pode se perder nem por 10 segundos (saque raro, troca), chame `guardar` na hora.
- `ficha.versao` impede que um servidor antigo escreva por cima de um novo; toda gravação de personagem deve conferi-la.
- Cair da internet deixa o personagem parado no mapa por 20 segundos. Com combate, é preciso decidir se ele pode apanhar nesse tempo.
- O menu Aparência ainda troca qualquer roupa de graça; os equipamentos de verdade chegam com o inventário.

## Antes do alfa aberto

- Silenciar e denunciar na conversa.
- ECA Digital: idade, conversa limitada para menores e vínculo com responsável. Hoje o cadastro não pergunta a idade.
