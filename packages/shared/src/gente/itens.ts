import type { NomeDeBencao } from "../combate/bencaos.ts";
import type { TipoDeBicho } from "../combate/bichos.ts";

export type UsoDoItem = { bencao: NomeDeBencao } | { cura: number } | { volta: true };

export interface FichaDoItem {
  nome: string;
  descricao: string;
  /** Quanto custa comprar, se alguém vende. */
  compra?: number;
  /** Quanto pagam por ele, se alguém compra. */
  venda?: number;
  uso?: UsoDoItem;
}

/** Poucas coisas, todas com serventia. O equipamento de verdade chega na fase 7. */
export const ITENS = {
  pao: { nome: "Pão de casca grossa", descricao: "Recupera vida aos poucos, por 8 segundos. Dá para comer lutando.", compra: 6, venda: 1, uso: { bencao: "alimentado" } },
  maca: { nome: "Maçã de Iduna", descricao: "Recupera 40% da vida na hora. Depois dela, meio minuto sem outra.", compra: 18, venda: 4, uso: { cura: 0.4 } },
  fio: { nome: "Fio de Ariadne", descricao: "Puxa você de volta à praça. Não funciona no meio da luta.", compra: 12, venda: 3, uso: { volta: true } },
  presa: { nome: "Presa de javali", descricao: "Curva e afiada. Amina paga por elas.", venda: 3 },
  brasa: { nome: "Brasa fria", descricao: "O que sobra de um fogo-fátuo. Não queima, mas brilha.", venda: 5 },
  osso: { nome: "Osso antigo", descricao: "De um draugr. Mais duro que ferro.", venda: 8 },
} as const satisfies Record<string, FichaDoItem>;

export type NomeDeItem = keyof typeof ITENS;
export const NOMES_DE_ITEM = Object.keys(ITENS) as NomeDeItem[];
export const item = (nome: NomeDeItem): FichaDoItem => ITENS[nome];
export const TAMANHO_DA_PILHA = 99;

/** O que cada bicho deixa, e com que chance. */
export const DESPOJO: Partial<Record<TipoDeBicho, readonly [item: NomeDeItem, chance: number]>> = {
  javali: ["presa", 0.5],
  "fogo-fatuo": ["brasa", 0.45],
  draugr: ["osso", 0.5],
};

export const PRECO_DE_AMOLAR = 25;
