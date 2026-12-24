import type { Ponto } from "@arrebol/shared";

/** Lado de um pedaço do mundo, em pixels. */
export const PEDACO = 512;
/** Um desenho alto, como uma pirâmide, aparece antes de o pé dele entrar na tela. */
const FOLGA = { lados: 180, cima: 60, baixo: 330 } as const;

export interface Tela {
  scrollX: number;
  scrollY: number;
  width: number;
  height: number;
}

/**
 * O mundo tem dezenas de milhares de coisas; só as que estão perto da câmera existem de verdade.
 * Guarda as fichas por pedaço e avisa quais pedaços chegaram e quais ficaram para trás.
 */
export class Perto<T extends Ponto> {
  private readonly pedacos = new Map<string, T[]>();
  private readonly acesos = new Set<string>();

  constructor(coisas: Iterable<T>, private readonly folga: { lados: number; cima: number; baixo: number } = FOLGA) {
    for (const coisa of coisas) {
      const chave = `${Math.floor(coisa.x / PEDACO)},${Math.floor(coisa.y / PEDACO)}`;
      const lista = this.pedacos.get(chave);
      if (lista) lista.push(coisa);
      else this.pedacos.set(chave, [coisa]);
    }
  }

  em(chave: string): readonly T[] {
    return this.pedacos.get(chave) ?? [];
  }

  atualizar({ scrollX, scrollY, width, height }: Tela, chegou: (chave: string, coisas: readonly T[]) => void, saiu: (chave: string) => void) {
    const { lados, cima, baixo } = this.folga;
    const [x0, x1] = [Math.floor((scrollX - lados) / PEDACO), Math.floor((scrollX + width + lados) / PEDACO)];
    const [y0, y1] = [Math.floor((scrollY - cima) / PEDACO), Math.floor((scrollY + height + baixo) / PEDACO)];
    const agora = new Set<string>();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) agora.add(`${x},${y}`);
    for (const chave of this.acesos) {
      if (agora.has(chave)) continue;
      this.acesos.delete(chave);
      saiu(chave);
    }
    for (const chave of agora) {
      if (this.acesos.has(chave)) continue;
      this.acesos.add(chave);
      chegou(chave, this.em(chave));
    }
  }
}
