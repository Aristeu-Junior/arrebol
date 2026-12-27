import type { Classe, Elemento, NomeDeBencao, TipoDeBicho } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

export interface AlvoNaTela {
  id: string;
  tipo: TipoDeBicho;
  nivel: number;
  vida: number;
}

/** O que a barra de luta mostra. Fica à parte porque muda muitas vezes por segundo. */
export interface EstadoDaLuta {
  vida: number;
  vidaMaxima: number;
  escudo: number;
  folego: number;
  /** Quanto falta para poder aparar de novo, de 0 a 1, em degraus. */
  esperaDaGuarda: number;
  classe: Classe;
  nivel: number;
  /** Espaços da barra que o nível já abriu. */
  abertos: number;
  /** Multiplica as recargas; menor é melhor. */
  presteza: number;
  /** Quanto falta de cada recarga, de 0 a 1, em degraus. */
  recargas: readonly number[];
  marcas: readonly Elemento[];
  bencaos: readonly NomeDeBencao[];
  alvo: AlvoNaTela | null;
  /** Instante, no relógio da página, em que a pessoa levanta; null se está de pé. */
  levantaEm: number | null;
  /** Por que a pessoa caiu, numa frase. */
  derrubadoPor: string;
  /** Qual fileira de habilidades responde às teclas de 1 a 5 e fica maior na tela. */
  pagina: 0 | 1;
  /** No meio de uma luta, os menus se apagam. */
  lutando: boolean;
}

export const luta = criarLoja<EstadoDaLuta>({
  vida: 100, vidaMaxima: 100, escudo: 0, folego: 100, esperaDaGuarda: 0, classe: "guardiao", nivel: 1, abertos: 3, presteza: 1, recargas: [0, 0, 0, 0, 0, 0], marcas: [], bencaos: [], alvo: null, levantaEm: null, derrubadoPor: "", pagina: 0, lutando: false,
});
