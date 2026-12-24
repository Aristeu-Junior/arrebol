import { CELULA, celulaBloqueada, type Mapa, Terreno, terrenoEm } from "../mundo/mapa.ts";
import type { Ponto } from "../mundo/movimento.ts";
import { rumo } from "./formas.ts";

/** Paredes, árvores e pedras param um tiro; água não. */
function barraTiro(mapa: Mapa, x: number, y: number): boolean {
  const [cx, cy] = [Math.floor(x / CELULA), Math.floor(y / CELULA)];
  return celulaBloqueada(mapa, cx, cy) && terrenoEm(mapa, (cx + 1) >> 1, (cy + 1) >> 1) !== Terreno.Agua;
}

/** Quantos pixels um tiro anda até bater em algo do cenário. */
export function voo(mapa: Mapa, origem: Ponto, { x, y }: Ponto, maximo: number): number {
  for (let d = 10; d < maximo; d += 6) if (barraTiro(mapa, origem.x + x * d, origem.y - 4 + y * d)) return d;
  return maximo;
}

/** Para onde vai cada tiro de um golpe. Com mais de um, abrem em leque; `leque` é o ângulo total, em graus. */
export function rumosDoTiro(mira: Ponto, quantos = 1, leque = 0): Ponto[] {
  const { x, y } = rumo(mira);
  return Array.from({ length: quantos }, (_, i) => {
    const angulo = quantos > 1 ? ((i / (quantos - 1) - 0.5) * leque * Math.PI) / 180 : 0;
    const [cos, sen] = [Math.cos(angulo), Math.sin(angulo)];
    return { x: x * cos - y * sen, y: x * sen + y * cos };
  });
}
