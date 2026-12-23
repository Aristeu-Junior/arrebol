export const ELEMENTOS = ["fisico", "fogo", "gelo", "raio", "natureza", "sombra", "luz"] as const;
export type Elemento = (typeof ELEMENTOS)[number];

/** O que cada elemento deixa em quem acerta. */
export interface Marca {
  nome: string;
  segundos: number;
  /** Parte do dano do golpe que continua doendo, espalhada pela duração. */
  continua?: number;
  /** Quanto a pessoa ou o bicho anda. */
  passo?: number;
  prende?: true;
  /** Quanto o dano que ele causa muda. */
  causa?: number;
  /** Quanto o dano que ele sofre muda. */
  sofre?: number;
}

export const MARCAS: Readonly<Partial<Record<Elemento, Marca>>> = {
  fogo: { nome: "Queimando", segundos: 3, continua: 0.35 },
  gelo: { nome: "Lento", segundos: 2.4, passo: 0.55 },
  raio: { nome: "Atordoado", segundos: 0.6, prende: true },
  natureza: { nome: "Envenenado", segundos: 5, continua: 0.45 },
  sombra: { nome: "Enfraquecido", segundos: 4, causa: 0.7 },
  luz: { nome: "Exposto", segundos: 4, sofre: 1.2 },
};

const FRACO = 1.5;
const RESISTE = 0.4;
const CRITICO = 1.6;
export const CHANCE_DE_CRITICO = 0.08;

export interface Relacoes {
  fraquezas: readonly Elemento[];
  resistencias: readonly Elemento[];
}

/** `sorte` vai de 0 a 1 e varia o dano em 10% para cada lado. `relacao`: 1 é fraqueza, -1 é resistência. */
export function medirDano({ dano, elemento, fraquezas, resistencias, sorte, critico }: Relacoes & {
  dano: number;
  elemento: Elemento;
  sorte: number;
  critico: boolean;
}): { quanto: number; relacao: -1 | 0 | 1 } {
  const relacao = fraquezas.includes(elemento) ? 1 : resistencias.includes(elemento) ? -1 : 0;
  const fator = relacao === 1 ? FRACO : relacao === -1 ? RESISTE : 1;
  const quanto = Math.max(1, Math.round(dano * fator * (0.9 + sorte * 0.2) * (critico ? CRITICO : 1)));
  return { quanto, relacao };
}
