import type { TipoDeBicho } from "../combate/bichos.ts";
import { BLOCO } from "../mundo/mapa.ts";
import { REGIOES } from "../mundo/regioes.ts";
import type { Ponto } from "../mundo/movimento.ts";
import type { NomeDeItem } from "./itens.ts";
import type { NomeDeMorador } from "./moradores.ts";

export type Meta =
  /** Só chegar em quem recebe. */
  | { tipo: "falar" }
  | { tipo: "derrotar"; bicho: TipoDeBicho; quantos: number; onde: Ponto; lugar: string }
  /** Gasta o que foi juntado, na hora de entregar. */
  | { tipo: "juntar"; item: NomeDeItem; quantos: number; onde: Ponto; lugar: string }
  | { tipo: "visitar"; onde: Ponto; raio: number; lugar: string };

export interface Objetivo {
  nome: string;
  /** Quem pede. O primeiro ninguém pede: a pessoa já chega com ele. */
  de: NomeDeMorador | null;
  /** Quem recebe e paga. */
  para: NomeDeMorador;
  nivel: number;
  depois: readonly string[];
  pedido: string;
  /** Uma linha, para o canto da tela. */
  resumo: string;
  /** O que diz quem recebe ao ver a pessoa chegar com tudo pronto. */
  chegada: string;
  /** O que diz quem recebe enquanto falta. */
  espera: string;
  obrigado: string;
  meta: Meta;
  premio: { ouro: number; experiencia: number; itens?: Partial<Record<NomeDeItem, number>> };
}

const em = (x: number, y: number): Ponto => ({ x: x * BLOCO, y: y * BLOCO });

/** Uma caçada fora do vale. O lugar e o prêmio saem da região e do nível. */
function caca(
  [id, bicho, quantos]: readonly [regiao: string, bicho: TipoDeBicho, quantos: number],
  { itens, ...o }: Pick<Objetivo, "nome" | "nivel" | "depois" | "pedido" | "resumo" | "chegada" | "espera" | "obrigado"> & { de: NomeDeMorador; itens?: Objetivo["premio"]["itens"] },
): Objetivo {
  const regiao = REGIOES.find((r) => r.id === id);
  const vaga = regiao?.bichos.find(([tipo]) => tipo === bicho);
  if (!regiao || !vaga) throw new Error(`Não há ${bicho} em ${id}`);
  const chefe = quantos === 1;
  return {
    ...o, para: o.de, meta: { tipo: "derrotar", bicho, quantos, onde: em(regiao.x + vaga[1], regiao.y + vaga[2]), lugar: regiao.nome },
    premio: { ouro: Math.round(o.nivel * (chefe ? 24 : 11)), experiencia: Math.round(50 * o.nivel ** 1.6 * (chefe ? 0.45 : 0.28)), ...(itens ? { itens } : {}) },
  };
}

export const OBJETIVOS = {
  "boas-vindas": {
    nome: "Recém-chegado", de: null, para: "marta", nivel: 1, depois: [],
    pedido: "", resumo: "Fale com a capitã Marta, junto ao quadro de avisos", chegada: "Rosto novo na praça. Chegou agora?", espera: "",
    obrigado: "Mais um que a estrada trouxe. Sou Marta, cuido da guarda. Tome umas moedas para o primeiro pão e volte a falar comigo: tenho serviço.",
    meta: { tipo: "falar" }, premio: { ouro: 12, experiencia: 10 },
  },
  javalis: {
    nome: "Javalis na trilha", de: "marta", para: "marta", nivel: 1, depois: ["boas-vindas"],
    pedido: "Uma vara de javalis desceu da mata e tomou o caminho do outro lado da ponte. São da raça de Erimanto: grandes e sem juízo. Derrube quatro, e a estrada volta a ser estrada.",
    resumo: "Derrote javalis depois da ponte, a leste", chegada: "A estrada ficou quieta. Foi você?", espera: "Ainda ouço os cascos daqui.",
    obrigado: "Limpo e rápido. Os carroceiros vão beber à sua saúde, e eles bebem bastante.",
    meta: { tipo: "derrotar", bicho: "javali", quantos: 4, onde: em(64, 32.5), lugar: "Mata Vermelha" }, premio: { ouro: 25, experiencia: 40, itens: { pao: 2 } },
  },
  fornada: {
    nome: "Fornada para o Nilo", de: "tobias", para: "nilo", nivel: 1, depois: ["boas-vindas"],
    pedido: "Nilo está no trapiche do açude desde ontem, e aposto que só comeu isca. Leve esta fornada para ele antes que esfrie. O açude fica a sudoeste.",
    resumo: "Leve o pão ao Nilo, no trapiche do açude", chegada: "Esse cheiro. Não me diga que é pão do Tobias.", espera: "",
    obrigado: "Pão do Tobias! Fique com dois, eu divido o resto com os peixes. Já que veio até aqui, olhe a água um instante. Vê aquelas luzes?",
    meta: { tipo: "falar" }, premio: { ouro: 14, experiencia: 25, itens: { pao: 2 } },
  },
  luzes: {
    nome: "Luzes no açude", de: "nilo", para: "nilo", nivel: 3, depois: ["fornada"],
    pedido: "Fogo-fátuo. Bonito de longe, queima de perto. Eles juntam em volta do açude e afastam os peixes. Apague três e eu volto a dormir à noite. Gelo e luz fazem mais efeito.",
    resumo: "Apague fogos-fátuos em volta do açude", chegada: "A água escureceu. Conte.", espera: "Ainda tem luz demais nessa água.",
    obrigado: "Escuro de novo. Escuro bom. Tome, estava guardando para um barco, mas barco eu não tenho.",
    meta: { tipo: "derrotar", bicho: "fogo-fatuo", quantos: 3, onde: em(25.5, 49), lugar: "Açude Parado" }, premio: { ouro: 34, experiencia: 75, itens: { maca: 1 } },
  },
  presas: {
    nome: "Presas para o colar", de: "amina", para: "amina", nivel: 1, depois: ["javalis"],
    pedido: "Uma noiva do outro lado da serra quer um colar de presas de javali. Cinco, inteiras. Pago mais do que valem, porque ela paga mais ainda.",
    resumo: "Junte presas de javali", chegada: "Ouvi um chocalho na sua mochila. São elas?", espera: "Cinco presas. Eu sei contar, a noiva também.",
    obrigado: "Perfeitas. Leve um dos meus fios. Quando a mata fechar, segure a ponta e pense na praça.",
    meta: { tipo: "juntar", item: "presa", quantos: 5, onde: em(68, 36), lugar: "Mata Vermelha" }, premio: { ouro: 30, experiencia: 45, itens: { fio: 1 } },
  },
  uivos: {
    nome: "Uivos a nordeste", de: "anselmo", para: "anselmo", nivel: 2, depois: ["javalis"],
    pedido: "Tem um uivo que vem de depois do rio, lá para nordeste. Não é lobo. Lobo respira entre um uivo e outro. Você vai lá ver o que é? Eu fico aqui, cuidando da couve.",
    resumo: "Descubra de onde vem o uivo, ao norte do acampamento", chegada: "Voltou inteiro! E o uivo, o que era?", espera: "Já foi? Não foi. Eu ouvi o uivo agora.",
    obrigado: "Uma pedra com um lobo gravado? E é ela que uiva? Então está bem. Pedra não come couve. Mas fale com a Veska, no acampamento. Ela entende de coisa que não devia falar.",
    meta: { tipo: "visitar", onde: em(62.4, 16.6), raio: 110, lugar: "Pedra do Lobo" }, premio: { ouro: 24, experiencia: 55 },
  },
  pacto: {
    nome: "O que a pedra guarda", de: "veska", para: "veska", nivel: 4, depois: ["uivos"],
    pedido: "A pedra é uma tranca. Fenrir está preso longe daqui, mas toda corrente tem mais de um elo. Se ela uiva, outro elo cedeu. Vá até a boca da gruta, ao norte da vila, e olhe os túmulos. Só olhe, e volte.",
    resumo: "Veja os túmulos na boca da gruta, ao norte da vila", chegada: "Seus olhos mudaram. Você viu.", espera: "Você ainda não viu. Seus olhos estão calmos demais.",
    obrigado: "Covas abertas por dentro. Era o que eu temia. Os mortos estão segurando a corrente, e estão cansados.",
    meta: { tipo: "visitar", onde: em(30.5, 11.5), raio: 90, lugar: "Boca da Gruta" }, premio: { ouro: 30, experiencia: 90, itens: { maca: 1 } },
  },
  ossos: {
    nome: "Liga de osso", de: "ingrid", para: "ingrid", nivel: 5, depois: ["javalis"],
    pedido: "Osso de draugr na têmpera deixa o aço mais duro que promessa de anão. Eles andam na boca da gruta. Traga quatro. Fogo ajuda, e luz também.",
    resumo: "Junte ossos antigos dos draugar", chegada: "Estou sentindo cheiro de cova. Trouxe os ossos?", espera: "Quatro ossos. O fogo já está aceso.",
    obrigado: "Ouviu o som? Isso é aço contente. Seu ouro, e uma maçã, que a Lívia me deve favores.",
    meta: { tipo: "juntar", item: "osso", quantos: 4, onde: em(30.5, 11), lugar: "Boca da Gruta" }, premio: { ouro: 50, experiencia: 130, itens: { maca: 1 } },
  },
  vigilia: {
    nome: "Vigília na gruta", de: "marta", para: "marta", nivel: 6, depois: ["pacto", "ossos"],
    pedido: "Veska me contou da corrente. Não gosto dela, mas ela não mente. Vamos dar descanso a quem pudermos. Derrube cinco draugar na boca da gruta e volte inteiro.",
    resumo: "Derrote draugar na boca da gruta", chegada: "Contei os passos na gruta. São cinco a menos.", espera: "A noite ainda anda.",
    obrigado: "Cinco a menos de pé. Mas a gruta desce, e o que os acorda está lá embaixo. Quando abrirmos caminho, quero você do meu lado.",
    meta: { tipo: "derrotar", bicho: "draugr", quantos: 5, onde: em(30.5, 11), lugar: "Boca da Gruta" }, premio: { ouro: 90, experiencia: 240, itens: { maca: 2 } },
  },
  // ---------------------------------------------------------------- além do vale
  "moinho-parado": caca(["moinho", "rato", 6], {
    nome: "O moinho parou", de: "anselmo", nivel: 3, depois: ["boas-vindas"],
    pedido: "Meu trigo está na fazenda do moinho, ao sul da vila. Estava. Os ratos de lá ficaram do tamanho de cachorro, e cachorro não come trigo. Enxote seis e eu volto a moer.",
    resumo: "Derrote ratos na fazenda do moinho, ao sul", chegada: "O moinho gemeu hoje cedo. Foi de alívio?", espera: "Ainda ouço dente roendo. Ou é a minha couve reclamando.",
    obrigado: "Seis! Então sobraram uns quarenta. Mas esses vão pensar duas vezes. Rato pensa, sabia? É isso que me assusta.", itens: { pao: 2 },
  }),
  "farinha-com-susto": caca(["moinho", "espantalho", 4], {
    nome: "Farinha com susto", de: "tobias", nivel: 4, depois: ["moinho-parado"],
    pedido: "O Anselmo jura que os espantalhos mudaram de lugar. Eu ri. Depois um deles entregou a farinha na minha porta. Eu não pedi farinha para espantalho nenhum. Dê um jeito em quatro.",
    resumo: "Derrote espantalhos na fazenda do moinho", chegada: "Hoje a farinha veio com o moleiro. De carne e osso!", espera: "Tem palha no meu balcão. Eu não vendo palha.",
    obrigado: "Obrigado. Este pão saiu com um botão dentro. Não pergunte. Tire o botão e coma.", itens: { pao: 3 },
  }),
  "coroa-de-queijo": caca(["moinho", "rei-rato", 1], {
    nome: "Coroa de queijo", de: "anselmo", nivel: 6, depois: ["farinha-com-susto"],
    pedido: "Descobri quem manda nos ratos. Outro rato. De coroa! Fica no pátio do moinho, recebendo visita. Eu não me ajoelho para rato. Você também não se ajoelhe.",
    resumo: "Derrube o Rei dos Ratos, no moinho", chegada: "Os ratos passaram correndo para o outro lado. Sem o rei.", espera: "Ele mandou me cobrar imposto. Um rato!",
    obrigado: "E a coroa? Era de queijo? Eu sabia. Não, eu não sabia. Mas faz sentido.", itens: { maca: 1 },
  }),
  pedagio: caca(["salteadores", "goblin", 6], {
    nome: "Pedágio", de: "marta", nivel: 5, depois: ["javalis"],
    pedido: "Uns goblins fincaram barraca na mata ao sul da ponte e cobram pedágio de quem passa. A estrada é do vale. Explique isso a seis deles, do jeito que eles entendem.",
    resumo: "Derrote goblins no acampamento dos salteadores", chegada: "Um carroceiro passou sem pagar. Você explicou bem.", espera: "Continuam cobrando. Agora com recibo.",
    obrigado: "O recibo deles tinha erro de conta. Fiquei quase com pena. Quase.", itens: { pao: 2 },
  }),
  "aco-roubado": caca(["salteadores", "orc", 4], {
    nome: "Aço roubado", de: "ingrid", nivel: 7, depois: ["pedagio"],
    pedido: "Os orcs que mandam naqueles goblins levaram uma carga minha. Reconheço meu aço de longe: é o que não quebra. Derrube quatro antes que aprendam a afiar.",
    resumo: "Derrote orcs no acampamento dos salteadores", chegada: "Ouvi meu aço caindo no chão. Quatro vezes.", espera: "Eles estão usando meu machado para cortar lenha. Lenha!",
    obrigado: "Era o que eu precisava ouvir. Volte quando a sua arma cansar. Eu não canso.", itens: { maca: 1 },
  }),
  "quem-acende": caca(["cemiterio", "esqueleto", 6], {
    nome: "Quem acende as velas", de: "veska", nivel: 8, depois: ["pacto"],
    pedido: "Há um cemitério a leste, depois do acampamento. As velas de lá nunca apagam, e ninguém da vila as acende. Os ossos levantam para cuidar delas. Deite seis de volta, com respeito.",
    resumo: "Derrote esqueletos no Cemitério das Velas, a leste", chegada: "Senti seis velas se apagarem. Obrigada por não soprar.", espera: "Ainda estão de pé. A cera deles não acaba.",
    obrigado: "Eles agradecem, à maneira deles. Mas alguém os acorda toda noite, e não é a corrente. É alguém com uma ferramenta.",
  }),
  "ultima-cova": caca(["cemiterio", "coveiro", 1], {
    nome: "A última cova", de: "veska", nivel: 10, depois: ["quem-acende"],
    pedido: "Encontrei o nome dele numa lápide sem data. O Coveiro. Enterrou a cidade inteira e não sobrou ninguém para enterrá-lo. Ele cava para esquecer isso. Dê a ele o descanso que ele deu aos outros.",
    resumo: "Derrube o Coveiro, no Cemitério das Velas", chegada: "A terra parou de cair. Finalmente.", espera: "Ainda ouço a marreta. Uma batida por nome.",
    obrigado: "Pus a data na lápide. Hoje. É um bom dia para se terminar um trabalho.", itens: { maca: 2 },
  }),
  "gente-de-pedra": caca(["micenas", "hoplita", 5], {
    nome: "Gente de pedra", de: "amina", nivel: 9, depois: ["presas"],
    pedido: "Um cliente quer estátua de Micenas, daquelas com cara de susto. Fui ver. Tinha soldado morto montando guarda, e a cara de susto era a minha. Tire cinco do caminho.",
    resumo: "Derrote hoplitas nas Ruínas de Micenas", chegada: "Já posso mandar a carroça para Micenas?", espera: "O cliente pergunta todo dia. Eu respondo todo dia.",
    obrigado: "Ótimo. Só uma coisa me incomoda. Nenhum escultor assina aquelas estátuas. Nenhum.", itens: { fio: 2 },
  }),
  "nao-olhe": caca(["micenas", "medusa", 1], {
    nome: "Não olhe", de: "amina", nivel: 12, depois: ["gente-de-pedra"],
    pedido: "Descobri a escultora. Ela mora no templo, tem cobra no lugar do cabelo e não aceita encomenda. Os meus carroceiros ainda estão lá, em pedra. Vá, e não olhe por muito tempo.",
    resumo: "Derrube Medusa, no templo de Micenas", chegada: "Você piscou! Que bom. Eu estava com medo de perguntar.", espera: "Se olhar para ela, olhe de lado.",
    obrigado: "Um carroceiro mexeu o dedinho hoje cedo. Vai levar anos, mas vai. Tome, isto é por ele também.", itens: { maca: 2 },
  }),
  "mesa-posta": caca(["vesper", "criado", 5], {
    nome: "Mesa posta", de: "livia", nivel: 11, depois: ["fornada"],
    pedido: "Recebi um pedido da Mansão Vesper: frutas para doze convidados. Levei. Doze pratos, nenhum convidado, e criados sem rosto servindo o ar. Eu quero meu pagamento e quero dormir. Ajude com os dois.",
    resumo: "Derrote os criados da Mansão Vesper, a leste", chegada: "Sonhei com a mansão, mas ninguém me servia. Deu certo?", espera: "Mandaram outro bilhete. A letra é linda. Isso é o pior.",
    obrigado: "Sabe o que eu contei, quando saí correndo? As janelas. São catorze por fora e treze por dentro. Quem dorme no quarto que falta?", itens: { maca: 2 },
  }),
  "caldo-grosso": caca(["pantano", "limo", 5], {
    nome: "Caldo grosso", de: "nilo", nivel: 11, depois: ["luzes"],
    pedido: "O rio desce até um pântano, lá no sul. A água de lá está subindo em bolha, e a bolha anda. Peixe nenhum merece isso. Estoure cinco.",
    resumo: "Derrote limos no Pântano da Bruxa, ao sul", chegada: "O rio veio mais claro hoje. Cinco bolhas mais claro.", espera: "Pesquei uma bota verde. Ela me mordeu.",
    obrigado: "Bom. Agora só falta descobrir quem cozinha aquilo. Porque aquilo, meu caro, é receita.", itens: { maca: 1 },
  }),
  "casa-que-anda": caca(["pantano", "bruxa", 1], {
    nome: "A casa que anda", de: "nilo", nivel: 14, depois: ["caldo-grosso"],
    pedido: "Vi a cozinheira. Baba Yaga. A casa dela tem pé de galinha e virou de costas para mim, por educação. Peça para apagar o fogo. Se ela não quiser, você sabe pedir de outro jeito.",
    resumo: "Derrube Baba Yaga, no pântano", chegada: "Uma casa passou correndo por aqui. Sem dona.", espera: "O caldeirão ainda ferve. Sinto daqui, e o peixe também.",
    obrigado: "Ela volta. Bruxa dessas sempre volta. Mas hoje o rio é nosso.", itens: { maca: 2 },
  }),
  "ponte-com-dono": caca(["jarl", "troll", 3], {
    nome: "Ponte com dono", de: "ingrid", nivel: 14, depois: ["ossos"],
    pedido: "No norte frio, depois da mansão, tem minério bom e troll em cima dele. Troll odeia fogo. Eu adoro fogo. Você entende onde isso vai dar. Três.",
    resumo: "Derrote trolls no Passo do Jarl, a nordeste", chegada: "Tem neve na sua bota. E troll na sua arma.", espera: "Minério não anda. Troll também não. Alguém tem que andar.",
    obrigado: "Esse minério canta. Escute. Não ouviu? Eu ouço por nós dois.", itens: { maca: 2 },
  }),
  "remador-sentado": caca(["jarl", "jarl", 1], {
    nome: "O remador sentado", de: "marta", nivel: 16, depois: ["vigilia", "ponte-com-dono"],
    pedido: "Os draugar da gruta usam a marca de um jarl do norte. Ele não morreu em batalha, então não o deixaram entrar no salão dos deuses. Está sentado no dele, esperando alguém que valha a luta. Vá valer.",
    resumo: "Derrube o Jarl Sem Sono, no salão do norte", chegada: "A gruta está em silêncio. Você deu a ele o que ele queria?", espera: "Ele espera há trezentos anos. Pode esperar você se preparar.",
    obrigado: "Então ele pôde entrar. Há guerras que só acabam assim. Descanse. Você também merece.", itens: { maca: 3 },
  }),
  "fio-comprido": caca(["labirinto", "minotauro", 1], {
    nome: "Fio comprido", de: "amina", nivel: 17, depois: ["nao-olhe"],
    pedido: "Meu fio se chama de Ariadne porque ela inventou o truque. Era para sair de um labirinto que fica no deserto, ao sul. O dono de lá ainda mora no meio, e ainda tem fome. Acabe com isso, e eu mudo o nome do fio para o seu.",
    resumo: "Derrube o Minotauro, no meio do labirinto", chegada: "Você saiu! Usou o fio ou a cabeça?", espera: "Mão direita na parede, sempre. Se a parede respirar, tire a mão.",
    obrigado: "Pensei melhor e o nome fica. Mas o desconto é seu. Astérion, ele se chamava. Quase ninguém sabe que ele tinha nome.", itens: { fio: 5 },
  }),
  "mil-e-um": caca(["bambuzal", "kitsune", 5], {
    nome: "Mil e um portais", de: "veska", nivel: 15, depois: ["ultima-cova"],
    pedido: "No bambuzal há mil portais, e cada um é uma promessa a um deus. As raposas aprenderam a abrir um a mais, e por ele entra coisa que não prometeu nada. Afaste cinco. Elas não morrem, só mudam de ideia.",
    resumo: "Afaste kitsunes no Bambuzal dos Mil Portais", chegada: "Contei os portais no sonho. Mil. Certinho.", espera: "Mil e um. Alguém está rindo atrás do último.",
    obrigado: "Uma delas deixou isto na minha tenda. Raposa paga o que deve. Fique, a dívida era com você.", itens: { maca: 2 },
  }),
  "ultimo-gole": caca(["bambuzal", "shuten", 1], {
    nome: "O último gole", de: "veska", nivel: 18, depois: ["mil-e-um"],
    pedido: "O que entrou pelo portal bebe. Shuten-dōji, rei dos oni. Na primeira vez, venceram-no com saquê envenenado. Ele não aceita mais bebida de estranhos. Terá de ser à moda antiga.",
    resumo: "Derrube Shuten-dōji, no pagode do bambuzal", chegada: "O bambu parou de tremer. E a ressaca dele acabou.", espera: "Quando ele ri, as folhas caem. Estão caindo.",
    obrigado: "A cabeça dele ainda ri, você viu? Vai rir por mais uns séculos. Mas sem as pernas.", itens: { maca: 3 },
  }),
  "farol-sozinho": caca(["costa", "pirata", 6], {
    nome: "O farol sozinho", de: "nilo", nivel: 16, depois: ["casa-que-anda"],
    pedido: "Já fui marinheiro. O farol da costa sul não tem faroleiro desde que eu era moço, e acende toda noite. Os afogados seguem a luz e saem andando da água. Devolva seis ao mar.",
    resumo: "Derrote piratas afogados na Costa dos Naufrágios", chegada: "Cheiro de sal. Faz tempo que eu não chorava disso.", espera: "Hoje o farol piscou três vezes. Não é bom sinal, três.",
    obrigado: "Obrigado. Um deles era do meu navio. Se um dia vir um capitão que o mar não quis, no casco mais longe da praia, diga que o Nilo pagou a dívida.", itens: { maca: 2 },
  }),
  "ouro-que-anda": caca(["deserto", "escaravelho", 5], {
    nome: "Ouro que anda", de: "amina", nivel: 18, depois: ["fio-comprido"],
    pedido: "No deserto, os besouros são do tamanho de um carneiro e têm lápis-lazúli na casca. Eu disse \"que lindo\" e um deles rolou por cima da minha tenda. Já não acho tão lindo. Cinco.",
    resumo: "Derrote escaravelhos gigantes no deserto", chegada: "Está brilhando! É pó de casca ou é suor?", espera: "Minha tenda ainda tem a marca. Redondinha.",
    obrigado: "Vou fazer brincos. Os maiores que já se viram. Vai ser preciso duas orelhas para cada um.", itens: { fio: 2 },
  }),
  "nome-raspado": caca(["deserto", "farao", 1], {
    nome: "O nome raspado", de: "amina", nivel: 21, depois: ["ouro-que-anda"],
    pedido: "Na pirâmide, alguém raspou o nome do rei de todas as paredes. Sem nome, a alma não acha o caminho. Ele acordou furioso, e com razão. Mas os meus carroceiros também têm nome, e quero todos de volta.",
    resumo: "Derrube o Faraó Sem Nome, na frente da pirâmide", chegada: "O deserto ficou quieto. Ele achou o caminho?", espera: "Ele pergunta o próprio nome ao vento. O vento responde com areia.",
    obrigado: "Olhe o que achei, na única parede que esqueceram de raspar. Um nome inteiro. Vou deixá-lo lá. Agora ele sabe para onde ir.", itens: { maca: 3 },
  }),
  "falta-uma": caca(["observatorio", "estrela", 6], {
    nome: "Falta uma", de: "livia", nivel: 19, depois: ["mesa-posta"],
    pedido: "Minha avó me ensinou a colher pela estrela certa. Faz um mês que falta uma no céu. Caíram várias, bem ao sul, onde havia um observatório. Elas estão bravas de terem caído. Ajude seis a apagar em paz.",
    resumo: "Derrote estrelas caídas no Observatório Partido", chegada: "Contei de novo. Ainda falta uma, mas as outras brilham mais.", espera: "Colhi os figos na noite errada. Estão com gosto de quarta-feira.",
    obrigado: "Tome uma fruta da noite certa. E olhe para cima de vez em quando. Alguém lá embaixo está puxando.", itens: { maca: 3 },
  }),
  "a-que-le-o-ceu": caca(["observatorio", "urania", 1], {
    nome: "A que lê o céu", de: "livia", nivel: 22, depois: ["falta-uma"],
    pedido: "Ela se chama Urânia, e era a musa das estrelas. Leu no céu a data em que o mundo esquece dela, e está arrancando a página. Só que a página é o céu. Alguém precisa pedir o livro de volta.",
    resumo: "Derrube Urânia, no observatório", chegada: "Está ali! A que faltava! Bem em cima da padaria!", espera: "Sumiu mais uma ontem. Era pequena, mas eu gostava dela.",
    obrigado: "Dei a ela um nome novo, o seu. À estrela, quero dizer. Agora ninguém esquece nem de uma nem de outra.", itens: { maca: 3 },
  }),
  "nada-de-comer": caca(["avalon", "driade", 5], {
    nome: "Nada de comer", de: "tobias", nivel: 21, depois: ["farinha-com-susto"],
    pedido: "Meu sobrinho entrou no bosque de Avalon e aceitou um bolinho. Um bolinho! Voltou ontem, dez anos mais velho, reclamando do meu pão. As donas do bosque precisam aprender a não dar comida a estranhos. Cinco delas.",
    resumo: "Derrote dríades no Bosque de Avalon", chegada: "O menino repetiu o pão hoje. Você conseguiu!", espera: "Ele disse que falta mel. No MEU pão.",
    obrigado: "Leve. É pão de verdade: enche, engorda e não rouba década nenhuma.", itens: { pao: 6 },
  }),
  "um-golpe-por-outro": caca(["avalon", "cavaleiro-verde", 1], {
    nome: "Um golpe por outro", de: "marta", nivel: 24, depois: ["remador-sentado", "nada-de-comer"],
    pedido: "Há um cavaleiro que propõe sempre a mesma aposta: você dá um golpe hoje, ele dá outro daqui a um ano. O ano do meu irmão acabou ontem. Ele está de cama, com medo do espelho. Vá cobrar a aposta antes.",
    resumo: "Derrube o Cavaleiro Verde, nas raízes de Avalon", chegada: "Meu irmão acordou e pediu sopa. Você ganhou a aposta.", espera: "Ele é cortês. Não confunda isso com bondade.",
    obrigado: "Ele se levantou e cumprimentou você, não foi? Eles sempre fazem isso. Fique com isto, e nunca aposte com ninguém que carregue a própria cabeça.", itens: { maca: 4 },
  }),
  "degraus-demais": caca(["selva", "serpente", 4], {
    nome: "Degraus demais", de: "veska", nivel: 22, depois: ["ultimo-gole"],
    pedido: "Na selva há um templo com um degrau para cada dia do ano. As serpentes de pena guardam a escada, e alguém começou a contar os dias ao contrário. Passe por quatro delas, e me diga o que há no alto.",
    resumo: "Derrote serpentes emplumadas na selva, a sudeste", chegada: "Tem uma pena no seu cabelo. É vermelha. Isso é bom.", espera: "Elas não são más. São porteiras.",
    obrigado: "Um morcego, no lugar do sol. Eu tinha esperança de ser qualquer outra coisa.", itens: { maca: 3 },
  }),
  "morcego-no-sol": caca(["selva", "camazotz", 1], {
    nome: "O morcego no lugar do sol", de: "veska", nivel: 24, depois: ["degraus-demais"],
    pedido: "Camazotz. O nome quer dizer morcego da morte, e quem lhe deu esse nome estava sendo gentil. Se ele terminar de descer os degraus, não amanhece mais. Eu gosto da noite, mas não de todas seguidas.",
    resumo: "Derrube Camazotz, aos pés do templo da selva", chegada: "Amanheceu. Eu nem dormi, fiquei só olhando.", espera: "Faltam poucos degraus. Eu estou contando daqui.",
    obrigado: "A corrente de Fenrir ficou mais firme esta noite. Você entende o que está fazendo? Elo por elo. Continue.", itens: { maca: 4 },
  }),
  "montanha-que-respira": caca(["gigantes", "yeti", 4], {
    nome: "A montanha que respira", de: "marta", nivel: 24, depois: ["remador-sentado"],
    pedido: "Meus batedores desenharam o mapa dos picos três vezes, e nas três uma montanha tinha mudado de lugar. Antes de descobrir por quê, preciso do caminho livre. Quatro yetis a menos bastam.",
    resumo: "Derrote yetis nos Picos do Gigante, a leste", chegada: "Os batedores voltaram com todos os dedos. Obrigada.", espera: "O frio de lá morde. Os bichos também.",
    obrigado: "O quarto mapa bateu com o terceiro. Só tem um problema: agora sabemos o que é a montanha.", itens: { maca: 3 },
  }),
  "rei-dos-gigantes": caca(["gigantes", "gigante", 1], {
    nome: "O martelo emprestado", de: "marta", nivel: 27, depois: ["montanha-que-respira", "um-golpe-por-outro"],
    pedido: "Thrymr, o rei dos gigantes. Um dia roubou o martelo de Thor e pediu uma deusa em troca. Mandaram o próprio Thor, de véu e vestido. Ele nunca perdoou a piada. Agora faz outro martelo, maior. Vá antes que fique pronto.",
    resumo: "Derrube Thrymr, no trono de gelo", chegada: "O chão da vila parou de tremer. As xícaras agradecem.", espera: "Cada batida dele é uma telha a menos aqui.",
    obrigado: "Você derrubou uma montanha. Vou mandar redesenhar o mapa. Pela última vez, espero.", itens: { maca: 5 },
  }),
  "fogo-que-serve": caca(["vulcao", "salamandra", 5], {
    nome: "Fogo que serve", de: "ingrid", nivel: 26, depois: ["ponte-com-dono"],
    pedido: "Meu fogo é bom. O fogo do vulcão é melhor, e eu não gosto de dizer isso. As salamandras dormem nele e não deixam ninguém chegar perto. Tire cinco da minha frente. Leve gelo.",
    resumo: "Derrote salamandras na Boca do Vulcão, no extremo sul", chegada: "Suas sobrancelhas! Onde estão suas sobrancelhas?", espera: "Quente demais? Esse é o ponto, criatura.",
    obrigado: "Com isto eu forjo qualquer coisa. Menos uma. Para essa, eu preciso que um dragão pare de sentar na fornalha.", itens: { maca: 4 },
  }),
  "ouro-maldito": caca(["vulcao", "fafnir", 1], {
    nome: "Ouro maldito", de: "ingrid", nivel: 29, depois: ["fogo-que-serve", "morcego-no-sol"],
    pedido: "Fafnir já foi gente. Já foi ferreiro, como eu. Matou o pai pelo ouro, deitou em cima e virou aquilo. Dizem que o ponto fraco fica embaixo. Todo ponto fraco fica embaixo, ele é que fica em cima. Volte viva, coisa teimosa. Ou vivo. Volte.",
    resumo: "Derrube Fafnir, no fundo do vulcão", chegada: "Você voltou.", espera: "Eu deixo o fogo aceso. Só isso. Não é preocupação.",
    obrigado: "Não toque no ouro dele. Não por ser maldito, mas porque eu quero ver a sua cara quando eu forjar o prêmio com o meu. Você matou um dragão. Um dragão! Marta, venha cá ouvir isto!", itens: { maca: 6 },
  }),
} as const satisfies Record<string, Objetivo>;

export type NomeDeObjetivo = keyof typeof OBJETIVOS;
export const NOMES_DE_OBJETIVO = Object.keys(OBJETIVOS) as NomeDeObjetivo[];
export const objetivo = (nome: NomeDeObjetivo): Objetivo => OBJETIVOS[nome];
