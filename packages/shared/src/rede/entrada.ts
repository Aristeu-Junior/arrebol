import type { Ponto } from "../mundo/movimento.ts";

/**
 * O navegador nunca diz onde está: ele manda, passo a passo, para que lado quer ir.
 * Cada passo vale sempre o mesmo tempo, e os dois lados fazem a mesma conta.
 */
export const PASSO = 1 / 60;
/** Quantos passos vão em cada mensagem. */
export const PASSOS_POR_LOTE = 3;
/** Um lote maior que isto não sai de um navegador normal. */
const MAXIMO_POR_LOTE = 30;
/** A direção viaja em dois números inteiros de -127 a 127. */
const FORCA = 127;

export interface Entrada {
  /** Número do passo, sempre crescente. */
  seq: number;
  x: number;
  y: number;
}

/** Arredonda a direção antes de usar, para o navegador prever com o mesmo número que o servidor vai receber. */
export function arredondar(intencao: Ponto): Ponto {
  const tamanho = Math.max(1, Math.sqrt(intencao.x * intencao.x + intencao.y * intencao.y));
  return { x: Math.round((intencao.x / tamanho) * FORCA), y: Math.round((intencao.y / tamanho) * FORCA) };
}

/** Intenção com força de 0 a 1 a partir dos inteiros da rede. */
export const intencaoDe = ({ x, y }: Ponto): Ponto => ({ x: x / FORCA, y: y / FORCA });

/** Lote na rede: o número do primeiro passo, seguido dos pares x, y. */
export function codificarEntradas(entradas: readonly Entrada[]): number[] {
  return [entradas[0]?.seq ?? 0, ...entradas.flatMap(({ x, y }) => [x, y])];
}

/** Devolve null para qualquer coisa que não seja um lote bem formado. */
export function lerEntradas(bruto: unknown): Entrada[] | null {
  if (!Array.isArray(bruto) || bruto.length < 3 || bruto.length % 2 === 0 || bruto.length > 1 + MAXIMO_POR_LOTE * 2) return null;
  const [primeiro, ...pares] = bruto as unknown[];
  if (!Number.isInteger(primeiro) || (primeiro as number) < 1 || (primeiro as number) > 0xffff_0000) return null;
  if (!pares.every((n) => Number.isInteger(n) && Math.abs(n as number) <= FORCA)) return null;
  const numeros = pares as number[];
  const entradas: Entrada[] = [];
  for (let i = 0; i < numeros.length; i += 2) {
    entradas.push({ seq: (primeiro as number) + i / 2, x: numeros[i] ?? 0, y: numeros[i + 1] ?? 0 });
  }
  return entradas;
}
