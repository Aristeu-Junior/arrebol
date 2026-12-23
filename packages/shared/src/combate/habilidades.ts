import type { Aparencia } from "../aparencia.ts";
import type { Elemento } from "./elementos.ts";
import type { Forma } from "./formas.ts";

export type Animacao = "corte" | "estocada" | "disparo";

export type Alcance =
  /** Sai de quem bate, na hora. */
  | { tipo: "area"; forma: Forma }
  /** Tudo o que estiver no caminho da investida. */
  | { tipo: "rastro"; largura: number }
  | { tipo: "projetil"; velocidade: number; distancia: number; raio: number; atravessa?: true; quantos?: number; leque?: number }
  /** Cai no lugar da mira, um pouco depois. */
  | { tipo: "alvo"; raio: number; distancia: number; demora: number };

/** Tempos em passos de 1/60 de segundo. */
export interface Habilidade {
  nome: string;
  descricao: string;
  elemento: Elemento;
  dano: number;
  animacao: Animacao;
  duracao: number;
  /** Passo em que o golpe acontece. */
  acerto: number;
  recarga: number;
  /** Quanto dá para andar durante o golpe: 1 é normal, 0 é parado. */
  andando: number;
  /** Pixels que empurra quem é atingido. */
  empurrao: number;
  alcance: Alcance;
  /** Impulso no começo do golpe. Velocidade negativa vai para trás. */
  avanco?: { passos: number; velocidade: number };
  /** Golpe comum: não deixa a marca do elemento. */
  semMarca?: true;
}

const corte = (dano: number, duracao: number, acerto: number, recarga: number, empurrao: number, nome = "Corte"): Habilidade => ({
  nome, descricao: "Golpe rápido em arco.", elemento: "fisico", dano, animacao: "corte", duracao, acerto, recarga, andando: 0.45, empurrao,
  alcance: { tipo: "area", forma: { tipo: "cone", alcance: 50, abertura: 120 } }, avanco: { passos: 5, velocidade: 130 },
});

export const HABILIDADES = {
  soco: corte(8, 20, 8, 21, 6, "Soco"),
  "corte-de-espada": corte(14, 24, 10, 25, 9),
  "corte-de-cimitarra": corte(11, 19, 8, 19, 6),
  "golpe-de-maca": corte(21, 33, 16, 35, 18, "Pancada"),
  investida: {
    nome: "Investida", descricao: "Atravessa o inimigo e corta tudo no caminho.", elemento: "fisico", dano: 24, animacao: "corte",
    duracao: 20, acerto: 15, recarga: 5 * 60, andando: 0, empurrao: 8, alcance: { tipo: "rastro", largura: 34 },
    avanco: { passos: 14, velocidade: 480 },
  },
  redemoinho: {
    nome: "Redemoinho", descricao: "Gira a arma e afasta quem está em volta.", elemento: "fisico", dano: 20, animacao: "corte",
    duracao: 26, acerto: 10, recarga: 7 * 60, andando: 0.5, empurrao: 34, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 62 } },
  },
  "golpe-de-brasa": {
    nome: "Golpe de brasa", descricao: "Um corte pesado que põe fogo.", elemento: "fogo", dano: 38, animacao: "corte",
    duracao: 38, acerto: 20, recarga: 10 * 60, andando: 0.2, empurrao: 16,
    alcance: { tipo: "area", forma: { tipo: "cone", alcance: 72, abertura: 90 } }, avanco: { passos: 8, velocidade: 150 },
  },
  flecha: {
    nome: "Flecha", descricao: "Tiro reto e rápido.", elemento: "fisico", dano: 13, animacao: "disparo", duracao: 28, acerto: 15, recarga: 30,
    andando: 0.5, empurrao: 5, alcance: { tipo: "projetil", velocidade: 430, distancia: 300, raio: 5 },
  },
  "flecha-de-gelo": {
    nome: "Flecha de gelo", descricao: "Deixa o inimigo lento.", elemento: "gelo", dano: 22, animacao: "disparo", duracao: 30, acerto: 16,
    recarga: 5 * 60, andando: 0.4, empurrao: 5, alcance: { tipo: "projetil", velocidade: 390, distancia: 320, raio: 7 },
  },
  "salto-de-tres-flechas": {
    nome: "Salto e leque", descricao: "Salta para trás soltando três flechas.", elemento: "fisico", dano: 12, animacao: "disparo", duracao: 22,
    acerto: 4, recarga: 7 * 60, andando: 0, empurrao: 12,
    alcance: { tipo: "projetil", velocidade: 430, distancia: 220, raio: 5, quantos: 3, leque: 36 }, avanco: { passos: 12, velocidade: -420 },
  },
  "chuva-de-espinhos": {
    nome: "Chuva de espinhos", descricao: "Cai onde você mira e envenena.", elemento: "natureza", dano: 34, animacao: "disparo", duracao: 34,
    acerto: 16, recarga: 10 * 60, andando: 0.2, empurrao: 0, alcance: { tipo: "alvo", raio: 60, distancia: 260, demora: 0.55 },
  },
  faisca: {
    nome: "Faísca", descricao: "Um raio pequeno e ligeiro.", elemento: "raio", dano: 12, animacao: "estocada", duracao: 26, acerto: 12, recarga: 29,
    andando: 0.5, empurrao: 3, alcance: { tipo: "projetil", velocidade: 350, distancia: 260, raio: 7 }, semMarca: true,
  },
  "lanca-de-gelo": {
    nome: "Lança de gelo", descricao: "Atravessa todos em linha e deixa lento.", elemento: "gelo", dano: 24, animacao: "estocada", duracao: 30,
    acerto: 14, recarga: 6 * 60, andando: 0.3, empurrao: 6, alcance: { tipo: "projetil", velocidade: 370, distancia: 300, raio: 10, atravessa: true },
  },
  clarao: {
    nome: "Clarão", descricao: "Afasta quem chegou perto e o deixa exposto.", elemento: "luz", dano: 18, animacao: "estocada", duracao: 26,
    acerto: 9, recarga: 8 * 60, andando: 0.3, empurrao: 46, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 72 } },
  },
  meteoro: {
    nome: "Meteoro", descricao: "Cai onde você mira e queima.", elemento: "fogo", dano: 44, animacao: "estocada", duracao: 36, acerto: 18,
    recarga: 11 * 60, andando: 0.15, empurrao: 14, alcance: { tipo: "alvo", raio: 64, distancia: 260, demora: 0.7 },
  },
} as const satisfies Record<string, Habilidade>;

export type NomeDeHabilidade = keyof typeof HABILIDADES;
export const habilidade = (nome: NomeDeHabilidade): Habilidade => HABILIDADES[nome];

export type Arma = Aparencia["arma"];

const LAMINA = ["investida", "redemoinho", "golpe-de-brasa"] as const;

/** Golpe comum e três habilidades. Até as classes chegarem, na fase 6, quem decide é a arma. */
const KITS: Readonly<Record<Arma, readonly NomeDeHabilidade[]>> = {
  nada: ["soco", ...LAMINA],
  espada: ["corte-de-espada", ...LAMINA],
  cimitarra: ["corte-de-cimitarra", ...LAMINA],
  maca: ["golpe-de-maca", ...LAMINA],
  arco: ["flecha", "flecha-de-gelo", "salto-de-tres-flechas", "chuva-de-espinhos"],
  cajado: ["faisca", "lanca-de-gelo", "clarao", "meteoro"],
};
export const kitDaArma = (arma: Arma): readonly NomeDeHabilidade[] => KITS[arma];
export const ARMAS = Object.keys(KITS) as Arma[];

/** Até onde o golpe comum da arma alcança, para saber quando parar de correr atrás. */
export function alcanceDaArma(arma: Arma): number {
  const { alcance } = habilidade(KITS[arma][0] ?? "soco");
  if (alcance.tipo === "projetil") return alcance.distancia * 0.8;
  return alcance.tipo === "area" && alcance.forma.tipo === "cone" ? alcance.forma.alcance : 40;
}
