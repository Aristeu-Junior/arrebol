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

/** Onde cai cada parte de uma chuva: a primeira na mira, as outras em volta, cobrindo a área toda. Todo mundo chega às mesmas. */
export function pontosDaChuva({ x, y }: Ponto, quantas: number, espalha: number): Ponto[] {
  return Array.from({ length: quantas }, (_, i) => {
    const [longe, volta] = [i === 0 ? 0 : espalha * Math.sqrt((i + 0.3) / quantas), i * 2.4];
    return { x: Math.round(x + Math.cos(volta) * longe), y: Math.round(y + Math.sin(volta) * longe * 0.8) };
  });
}

/** Para onde vai cada tiro de um golpe. Com mais de um, abrem em leque; `leque` é o ângulo total, em graus. */
export function rumosDoTiro(mira: Ponto, quantos = 1, leque = 0): Ponto[] {
  const { x, y } = rumo(mira);
  // Uma volta inteira começa pela mira: alguém sempre vai para onde a pessoa apontou.
  const volta = quantos > 2 && leque >= 359 - 360 / quantos;
  return Array.from({ length: quantos }, (_, i) => {
    const angulo = volta ? (i / quantos) * Math.PI * 2 : quantos > 1 ? ((i / (quantos - 1) - 0.5) * leque * Math.PI) / 180 : 0;
    const [cos, sen] = [Math.cos(angulo), Math.sin(angulo)];
    return { x: x * cos - y * sen, y: x * sen + y * cos };
  });
}
