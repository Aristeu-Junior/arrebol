import type { TipoDeBicho } from "../combate/bichos.ts";
import { BLOCO, type Mapa, type Zona } from "./mapa.ts";
import { cabe, type Ponto } from "./movimento.ts";
import { REGIOES } from "./regioes.ts";

export interface Covil extends Ponto {
  tipo: TipoDeBicho;
  nivel: number;
}

/** O livre mais perto do ponto pedido, porque a mata é sorteada e pode ter crescido ali. */
function perto(mapa: Mapa, x: number, y: number): Ponto {
  for (let raio = 0; raio < 12 * BLOCO; raio += 8) {
    for (let i = 0; i < 16; i++) {
      const angulo = (i / 16) * Math.PI * 2;
      const ponto = { x: Math.round(x + Math.cos(angulo) * raio), y: Math.round(y + Math.sin(angulo) * raio) };
      if (cabe(mapa, ponto.x, ponto.y) && cabe(mapa, ponto.x - 10, ponto.y) && cabe(mapa, ponto.x + 10, ponto.y)) return ponto;
    }
  }
  throw new Error("Não há lugar livre para um covil.");
}

/** Tipo, bloco e nível. Quanto mais longe da vila, mais forte. */
const COVIS_DO_POUSO_ALTO: readonly (readonly [TipoDeBicho, number, number, number])[] = [
  ["boneco", 35.6, 31.6, 1],
  ["boneco", 37.4, 31.6, 1],
  ["javali", 63, 32.5, 1],
  ["javali", 68, 36, 1],
  ["javali", 72, 30, 2],
  ["javali", 65, 44, 2],
  ["javali", 71, 48, 3],
  ["draugr", 27.5, 11, 6],
  ["draugr", 32.5, 11.5, 6],
  ["draugr", 30.5, 9, 8],
  ["fogo-fatuo", 15.5, 55, 5],
  ["fogo-fatuo", 26.5, 47.5, 3],
  ["fogo-fatuo", 20, 53, 5],
  ["fogo-fatuo", 27, 50, 4],
];

export const covisDoPousoAlto = (mapa: Mapa): Covil[] =>
  [...COVIS_DO_POUSO_ALTO, ...REGIOES.flatMap((r) => r.bichos.map(([tipo, x, y, nivel]) => [tipo, r.x + x, r.y + y, nivel] as const))]
    .map(([tipo, x, y, nivel]) => ({ tipo, nivel, ...perto(mapa, x * BLOCO, y * BLOCO) }));

/** Lugar em que nenhum inimigo entra nem ataca. */
export const refugioDoPousoAlto = (mapa: Mapa): Zona | null => mapa.zonas.find((z) => z.nome.startsWith("Vila")) ?? null;
