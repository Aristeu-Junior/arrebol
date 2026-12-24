import type { Aparencia } from "../aparencia.ts";
import { APARENCIA_PADRAO } from "../aparencia.ts";
import { BLOCO } from "../mundo/mapa.ts";
import type { Direcao, Ponto } from "../mundo/movimento.ts";
import type { NomeDeItem } from "./itens.ts";

export interface Morador {
  nome: string;
  oficio: string;
  onde: Ponto;
  direcao: Direcao;
  aparencia: Aparencia;
  /** O que diz quando não há mais nada a tratar. Uma por vez, na ordem. */
  falas: readonly string[];
  vende?: readonly NomeDeItem[];
  compra?: readonly NomeDeItem[];
  amola?: true;
  /** Vende armas e roupas simples e compra as que os outros acham. */
  arma?: true;
}

const em = (x: number, y: number): Ponto => ({ x: Math.round(x * BLOCO), y: Math.round(y * BLOCO) });
const veste = (roupa: Partial<Aparencia>): Aparencia => ({ ...APARENCIA_PADRAO, arma: "nada", capa: "nada", ...roupa });

export const MORADORES = {
  marta: {
    nome: "Marta", oficio: "Capitã da guarda", onde: em(32.4, 28.9), direcao: "baixo",
    aparencia: veste({ corpo: "f", pele: "bronze", cabelo: "tranca", corDoCabelo: "black", tronco: "placas", pernas: "grevas", pes: "placas", capa: "lisa", arma: "lanca", ombros: "placas", corDoTecido: "blue" }),
    falas: [
      "Do arco para fora, cada um responde pela própria pele.",
      "A gruta ao norte abriu no inverno passado. Desde então os mortos não ficam deitados.",
      "Se o chão ficar vermelho, saia dele. Já enterrei gente que parou para pensar.",
    ],
  },
  tobias: {
    nome: "Tobias", oficio: "Padeiro", onde: em(39.8, 29.66), direcao: "baixo",
    aparencia: veste({ raca: "anao", pele: "amber", cabelo: "raspado", barba: "longa", corDoCabelo: "ginger", tronco: "camisa", corDoTecido: "white" }),
    falas: ["Pão de ontem é metade do preço. Mentira, é o mesmo preço.", "Acendo o forno antes do sol. O sol é que devia me agradecer.", "Quem luta de barriga vazia volta carregado."],
    vende: ["pao"],
  },
  livia: {
    nome: "Lívia", oficio: "Fruteira", onde: em(25, 29.46), direcao: "baixo",
    aparencia: veste({ raca: "elfo", corpo: "f", pele: "light", cabelo: "princesa", corDoCabelo: "redhead", tronco: "camisa", pernas: "saia", corDoTecido: "forest" }),
    falas: ["As maçãs vêm de uma muda antiga. Minha avó dizia que os deuses do norte brigavam por elas.", "Não aperte as mangas.", "Troco receita por história. Dinheiro também serve."],
    vende: ["maca"],
  },
  amina: {
    nome: "Amina", oficio: "Panos e trocas", onde: em(20.6, 29.66), direcao: "baixo",
    aparencia: veste({ corpo: "f", pele: "brown", cabelo: "longo", corDoCabelo: "black", cabeca: "bandana", tronco: "camisa", pernas: "saia", ombros: "manto", corDoTecido: "purple" }),
    falas: ["Presa, osso, brasa fria: compro tudo o que a mata devolver.", "Este fio saiu de um labirinto. Quem o segura sempre acha a saída.", "Vim de três desertos daqui. Fiquei pela luz do fim da tarde."],
    vende: ["fio"], compra: ["presa", "brasa", "osso"],
  },
  ingrid: {
    nome: "Ingrid", oficio: "Ferreira", onde: em(45.7, 38.5), direcao: "esquerda",
    aparencia: veste({ raca: "orc", corpo: "f", pele: "green", cabelo: "pajem", corDoCabelo: "white", tronco: "couro", arma: "martelo", corDoTecido: "brown" }),
    falas: ["Aço bom canta. O seu está resmungando.", "Traga a arma, traga o ouro, não traga pressa.", "Meu mestre era cego. Martelava melhor que eu."],
    amola: true, arma: true,
  },
  nilo: {
    nome: "Nilo", oficio: "Pescador", onde: em(12.9, 47.1), direcao: "direita",
    aparencia: veste({ pele: "black", cabelo: "cacheado", barba: "aparada", corDoCabelo: "gray", cabeca: "chapeu-emplumado", tronco: "camisa", corDoTecido: "sky" }),
    falas: ["Fale baixo. O peixe não liga, mas as luzes ouvem.", "O açude é fundo como poço. Já perdi quatro anzóis e um cunhado lá dentro. O cunhado voltou.", "De tarde a água fica da cor do céu. Aí não sei para onde jogar a linha."],
  },
  anselmo: {
    nome: "Anselmo", oficio: "Lavrador", onde: em(10.7, 26.3), direcao: "baixo",
    aparencia: veste({ raca: "goblin", pele: "olive", cabelo: "nada", barba: "bigode", corDoCabelo: "dark_brown", tronco: "couro", corDoTecido: "yellow" }),
    falas: ["O espantalho espanta corvo. Javali acha graça.", "Couve não pergunta de que raça você é.", "Se ouvir um uivo ao entardecer, entre em casa. Se não tiver casa, corra."],
  },
  veska: {
    nome: "Veska", oficio: "Pactária", onde: em(68.8, 21.2), direcao: "baixo",
    aparencia: veste({ raca: "draconico", corpo: "f", pele: "lavender", cabelo: "nada", cabeca: "capuz", tronco: "camisa", pernas: "saia", capa: "rasgada", arma: "lua", ombros: "manto", corDoTecido: "purple" }),
    falas: ["Dizem que vendemos a alma aos dragões. Foi um empréstimo.", "O sol se põe devagar aqui. Já reparou? Alguém está segurando.", "Seu fogo é pequeno. Fogo pequeno é o que se espalha."],
  },
} as const satisfies Record<string, Morador>;

export type NomeDeMorador = keyof typeof MORADORES;
export const NOMES_DE_MORADOR = Object.keys(MORADORES) as NomeDeMorador[];
export const morador = (nome: NomeDeMorador): Morador => MORADORES[nome];
/** De quão longe dá para conversar, em pixels. */
export const ALCANCE_DA_PROSA = 96;
