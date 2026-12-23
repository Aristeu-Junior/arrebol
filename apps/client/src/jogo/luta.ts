import type { Arma, Elemento, TipoDeBicho } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

export interface AlvoNaTela {
  id: string;
  tipo: TipoDeBicho;
  vida: number;
}

/** O que a barra de luta mostra. Fica à parte porque muda muitas vezes por segundo. */
export interface EstadoDaLuta {
  vida: number;
  folego: number;
  arma: Arma;
  /** Quanto falta de cada recarga, de 0 a 1, em degraus. */
  recargas: readonly number[];
  marcas: readonly Elemento[];
  alvo: AlvoNaTela | null;
  /** Instante, no relógio da página, em que a pessoa levanta; null se está de pé. */
  levantaEm: number | null;
}

export const luta = criarLoja<EstadoDaLuta>({ vida: 100, folego: 100, arma: "nada", recargas: [0, 0, 0, 0], marcas: [], alvo: null, levantaEm: null });
