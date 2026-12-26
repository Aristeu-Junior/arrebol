import type { Raca } from "../aparencia.ts";
import type { Elemento } from "./elementos.ts";
import type { NomeDeHabilidade } from "./habilidades.ts";

/**
 * O que cada raça tem de próprio: um dom, uma fraqueza e uma habilidade ativa.
 * Tudo o que falta na ficha vale 1 (multiplica) ou 0 (soma). O que não é número,
 * como a fúria do Orc, mora na `Luta`.
 */
export interface FichaDaRaca {
  dom: { nome: string; descricao: string };
  fraqueza: string;
  ativa: NomeDeHabilidade;
  vida?: number;
  dano?: number;
  passo?: number;
  sofre?: number;
  critico?: number;
  /** Somado em cada atributo. */
  atributos?: number;
  experiencia?: number;
  /** Multiplica a cura que recebe, venha de onde vier. */
  curado?: number;
  /** Multiplica o dano que causa e o que sofre de um elemento. */
  causa?: Partial<Record<Elemento, number>>;
  resiste?: Partial<Record<Elemento, number>>;
}

export const RACA: Readonly<Record<Raca, FichaDaRaca>> = {
  humano: {
    dom: { nome: "Versátil", descricao: "Ganha 10% mais experiência e tem 1 ponto a mais em cada atributo." },
    fraqueza: "Não se destaca em nada.",
    ativa: "segundo-folego", atributos: 1, experiencia: 1.1,
  },
  elfo: {
    dom: { nome: "Olhar aguçado", descricao: "7% mais chance de crítico e anda 5% mais rápido." },
    fraqueza: "Tem 10% menos vida.",
    ativa: "passo-leve", critico: 0.07, passo: 1.05, vida: 0.9,
  },
  anao: {
    dom: { nome: "Pedra viva", descricao: "15% mais vida, sofre 8% menos dano e nunca fica atordoado." },
    fraqueza: "Anda 6% mais devagar.",
    ativa: "pele-de-pedra", vida: 1.15, sofre: 0.92, passo: 0.94,
  },
  orc: {
    dom: { nome: "Fúria de sangue", descricao: "Com menos de 40% da vida, causa 25% mais dano e recupera 10% dele." },
    fraqueza: "Recebe 20% menos cura.",
    ativa: "urro", curado: 0.8,
  },
  draconico: {
    dom: { nome: "Sangue de brasa", descricao: "25% mais dano de fogo, resiste a fogo, e o quarto golpe comum seguido incendeia." },
    fraqueza: "Sofre 30% mais com gelo.",
    ativa: "sopro-de-fogo", causa: { fogo: 1.25 }, resiste: { fogo: 0.6, gelo: 1.3 },
  },
  goblin: {
    dom: { nome: "Faro de ouro", descricao: "Acha 25% mais ouro, e os inimigos deixam mais coisas para ele." },
    fraqueza: "Tem 8% menos vida e causa 4% menos dano.",
    ativa: "bomba", vida: 0.92, dano: 0.96,
  },
};

/** Nível em que a habilidade da raça se abre. */
export const NIVEL_DA_RACA = 3;
export const FURIA_ABAIXO_DE = 0.4;
export const GOLPES_ATE_A_BRASA = 4;

/** Raça muda o dano de um elemento. */
export const danoDaRaca = (raca: Raca, elemento: Elemento): number => RACA[raca].causa?.[elemento] ?? 1;
export const resisteDaRaca = (raca: Raca, elemento: Elemento): number => RACA[raca].resiste?.[elemento] ?? 1;
