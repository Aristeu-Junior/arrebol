import type { TipoDeBicho } from "../combate/bichos.ts";
import { BLOCO, CELULA, type Mapa, type Zona } from "./mapa.ts";
import { cabe, type Ponto } from "./movimento.ts";
import { REGIOES } from "./regioes.ts";

export interface Covil extends Ponto {
  tipo: TipoDeBicho;
  nivel: number;
}

const alcancados = new WeakMap<Mapa, Uint8Array>();
/** As células aonde se chega andando a partir da praça. */
export function alcance(mapa: Mapa): Uint8Array {
  let visto = alcancados.get(mapa);
  if (visto) return visto;
  const [colunas, linhas] = [mapa.largura * 2, mapa.altura * 2];
  visto = new Uint8Array(colunas * linhas);
  const inicio = Math.floor(mapa.nascer.y / CELULA) * colunas + Math.floor(mapa.nascer.x / CELULA);
  const fila = [inicio];
  visto[inicio] = 1;
  for (let i = fila.pop(); i !== undefined; i = fila.pop()) {
    const x = i % colunas;
    for (const j of [x > 0 ? i - 1 : -1, x < colunas - 1 ? i + 1 : -1, i - colunas, i + colunas]) {
      if (j < 0 || j >= visto.length || visto[j] || mapa.bloqueio[j]) continue;
      visto[j] = 1;
      fila.push(j);
    }
  }
  alcancados.set(mapa, visto);
  return visto;
}

/** Dá para sair andando daqui até a praça? */
export const alcancavel = (mapa: Mapa, x: number, y: number): boolean => alcance(mapa)[Math.floor(y / CELULA) * mapa.largura * 2 + Math.floor(x / CELULA)] === 1;

/** O livre e alcançável mais perto do ponto pedido, porque a mata é sorteada e pode ter crescido ali. */
export function pontoAlcancavel(mapa: Mapa, x: number, y: number): Ponto {
  const chega = alcance(mapa);
  const seChega = (p: Ponto) => chega[Math.floor(p.y / CELULA) * mapa.largura * 2 + Math.floor(p.x / CELULA)] === 1;
  for (let raio = 0; raio < 14 * BLOCO; raio += 8) {
    for (let i = 0; i < 16; i++) {
      const angulo = (i / 16) * Math.PI * 2;
      const ponto = { x: Math.round(x + Math.cos(angulo) * raio), y: Math.round(y + Math.sin(angulo) * raio) };
      if (seChega(ponto) && cabe(mapa, ponto.x, ponto.y) && cabe(mapa, ponto.x - 10, ponto.y) && cabe(mapa, ponto.x + 10, ponto.y)) return ponto;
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
    .map(([tipo, x, y, nivel]) => ({ tipo, nivel, ...pontoAlcancavel(mapa, x * BLOCO, y * BLOCO) }));

/** Lugar em que nenhum inimigo entra nem ataca. */
export const refugioDoPousoAlto = (mapa: Mapa): Zona | null => mapa.zonas.find((z) => z.nome.startsWith("Vila")) ?? null;
