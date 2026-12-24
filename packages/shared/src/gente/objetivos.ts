import type { TipoDeBicho } from "../combate/bichos.ts";
import { BLOCO } from "../mundo/mapa.ts";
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
} as const satisfies Record<string, Objetivo>;

export type NomeDeObjetivo = keyof typeof OBJETIVOS;
export const NOMES_DE_OBJETIVO = Object.keys(OBJETIVOS) as NomeDeObjetivo[];
export const objetivo = (nome: NomeDeObjetivo): Objetivo => OBJETIVOS[nome];
