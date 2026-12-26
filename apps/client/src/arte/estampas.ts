import { CORES } from "./forja.ts";
import { tonsDe } from "./gravura.ts";

/**
 * Desenhos no próprio tecido, couro ou metal: pintas, escamas, listras, estrelas, bainhas. A estampa diz só
 * onde pintar; o tom de cada ponto continua o da roupa, então as dobras e o volume não se perdem.
 */
interface Lugar {
  /** Em pixels, a partir da base do pescoço. */
  x: number;
  y: number;
  /** O mesmo sorteio para o mesmo ponto da roupa, em qualquer quadro. */
  acaso: number;
  /** De 0 a 1 conforme o passo. */
  passo: number;
  /** Se embaixo já não há roupa. */
  bainha: boolean;
}
/** Devolve falso para deixar como está, ou quantos tons clarear (0 pinta no mesmo tom). */
type Estampa = (onde: Lugar) => number | false;

/** Distância até o ponto mais perto de uma malha desencontrada: serve para pintas, escamas e estrelas. */
const naMalha = (x: number, y: number, larga: number, alta: number): readonly [dx: number, dy: number, qual: number] => {
  const fila = Math.floor(y / alta);
  const px = x + (Math.abs(fila) % 2) * (larga / 2);
  const coluna = Math.floor(px / larga);
  return [px - (coluna + 0.5) * larga, y - (fila + 0.5) * alta, Math.abs(coluna * 7 + fila * 13)];
};

const ESTAMPAS = {
  onca: ({ x, y }) => { const [dx, dy, n] = naMalha(x, y, 5, 4); const d = Math.hypot(dx + (n % 3) - 1, dy); return d < 1.9 && d > 0.5 ? 0 : false; },
  escamado: ({ x, y }) => { const [dx, dy] = naMalha(x, y, 4, 3); return Math.abs(dx) > 1.4 || dy < -0.9 ? -1 : dy > 0.4 && Math.abs(dx) < 1 ? 1 : false; },
  faixas: ({ x, y }) => (((y + Math.round(x * 0.34)) % 4) + 4) % 4 === 0 ? -1 : false,
  listras: ({ x }) => ((x % 4) + 4) % 4 < 2 ? 0 : false,
  remendos: ({ x, y }) => (x > 0 && x < 6 && y > 4 && y < 10) || (x > -7 && x < -2 && y > 17 && y < 22) ? 0 : false,
  estrelado: ({ x, y, passo }) => { const [dx, dy, n] = naMalha(x, y, 7, 6); return Math.abs(dx + (n % 3) - 1) + Math.abs(dy) < (n % 4 === Math.floor(passo * 4) ? 1.6 : 1) ? 2 : false; },
  ondas: ({ x, y }) => { const t = y - Math.sin(x * 0.7) * 1.4; return y > 16 && ((t % 6) + 6) % 6 < 1.6 ? 1 : false; },
  barra: ({ y, bainha }) => (bainha || (y > 9 && y < 11) ? 1 : false),
  penugem: ({ x, y }) => { const [dx, dy] = naMalha(x, y, 5, 5); return Math.abs(dx) < 2.2 - (dy + 2.5) * 0.4 && dy > -2 ? (Math.abs(dx) < 0.7 ? 1 : 0) : false; },
  brasas: ({ x, y, acaso, passo }) => { const [dx, , n] = naMalha(x, y, 6, 5); return Math.abs(dx - Math.sin(y * 0.9 + n) * 1.6) < 0.6 ? (Math.sin((passo + acaso) * 6.3) > 0 ? 3 : 1) : false; },
  aurora: ({ x, y, passo }) => { const t = Math.sin(x * 0.34 + y * 0.12 + passo * 6.3); return t > 0.55 ? 2 : t > 0.2 ? 0 : false; },
  "folhas-no-pano": ({ x, y }) => { const [dx, dy, n] = naMalha(x, y, 7, 6); const s = n % 2 ? 1 : -1; return Math.abs(dx + dy * s) < 1.2 && Math.abs(dx - dy * s) < 3.4 ? 0 : false; },
  "caveira-no-pano": ({ x, y }) => { const [dx, dy] = [Math.abs(x + 0.5), y - 16]; if (dx < 1.2 && dy > 1 && dy < 2.6) return false; if (dx > 1.2 && dx < 3.4 && Math.abs(dy) < 1.4) return false; return Math.hypot(dx, dy) < 5.4 || (dx < 3 && dy > 0 && dy < 7.4) || (Math.abs(Math.abs(dy - 11) - dx * 0.5) < 0.9 && dx < 7) ? 1 : false; },
} as const satisfies Readonly<Record<string, Estampa>>;
export type NomeDeEstampa = keyof typeof ESTAMPAS;
export const ehEstampa = (nome: string): nome is NomeDeEstampa => nome in ESTAMPAS;

/** Materiais que recebem estampa: pele, cabelo e o que não muda de cor ficam como estão. */
const RECEBE: ReadonlySet<string> = new Set(["tecido", "tecido-escuro", "metal", "couro"]);
export const recebeEstampa = (material: string | null | undefined): boolean => RECEBE.has(material ?? "");

export interface PedidoDeEstampa {
  nome: NomeDeEstampa;
  /** Sem cor, a estampa só clareia ou escurece a própria roupa. */
  cor: string | null;
}
export function lerEstampa(pedido: string): PedidoDeEstampa | null {
  const [nome = "", cor] = pedido.split(":");
  return ehEstampa(nome) ? { nome, cor: CORES[cor ?? ""] ?? null } : null;
}

/** Pinta a estampa numa folha já colorida. `rampa` são as cores da roupa, da mais escura à mais clara. */
export function estampar(
  dados: Uint8ClampedArray,
  { largura, celula, cabecas, rampa, pedido, pescoco }: { largura: number; celula: number; cabecas: readonly (readonly (readonly [number, number] | null)[])[]; rampa: readonly string[]; pedido: PedidoDeEstampa; pescoco: number },
) {
  const numero = (cor: string) => Number.parseInt(cor.slice(1), 16);
  const tom = new Map(rampa.map((cor, i) => [numero(cor), i]));
  const cores = (pedido.cor ? tonsDe(pedido.cor, rampa.length) : rampa).map(numero);
  const desenho: Estampa = ESTAMPAS[pedido.nome];
  const margem = (celula - 64) / 2;
  cabecas.forEach((linha, l) => linha.forEach((cabeca, c) => {
    if (!cabeca) return;
    for (let y = 0; y < celula; y++) for (let x = 0; x < celula; x++) {
      const i = ((l * celula + y) * largura + c * celula + x) * 4;
      if ((dados[i + 3] ?? 0) === 0) continue;
      const qual = tom.get(((dados[i] ?? 0) << 16) | ((dados[i + 1] ?? 0) << 8) | (dados[i + 2] ?? 0));
      if (qual === undefined) continue;
      const [rx, ry] = [Math.round(x - margem - cabeca[0]) * (l === 3 ? -1 : 1), y - margem - cabeca[1] - pescoco];
      const abaixo = y + 3 >= celula || (dados[i + 3 * largura * 4 + 3] ?? 0) === 0;
      const muda = desenho({ x: rx, y: ry, acaso: ((rx * 7 + ry * 13) & 15) / 16, passo: (c % 8) / 8, bainha: abaixo && ry > 12 });
      if (muda === false) continue;
      const nova = cores[Math.max(0, Math.min(cores.length - 1, qual + muda))] ?? 0;
      dados[i] = nova >> 16;
      dados[i + 1] = (nova >> 8) & 255;
      dados[i + 2] = nova & 255;
    }
  }));
}

/** A mesma estampa num desenho pequeno e solto, como o ícone da peça. `vezes` é quanto ele é maior que o boneco. */
export function estamparIcone(dados: Uint8ClampedArray, lado: number, { nome, cor }: PedidoDeEstampa, [cx, cy]: readonly [number, number], vezes: number) {
  const desenho: Estampa = ESTAMPAS[nome];
  const tinta = cor ? tonsDe(cor, 7).map((c) => Number.parseInt(c.slice(1), 16)) : null;
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const i = (y * lado + x) * 4;
    const [r = 0, g = 0, b = 0, a = 0] = dados.subarray(i, i + 4);
    const luz = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    // O contorno, quase preto, fica.
    if (a < 200 || luz < 0.1) continue;
    const [rx, ry] = [Math.round((x - cx) / vezes), Math.round((y - cy) / vezes)];
    const muda = desenho({ x: rx, y: ry, acaso: ((rx * 7 + ry * 13) & 15) / 16, passo: 0, bainha: ry > 12 && (dados[i + 4 * lado * 4 + 3] ?? 0) === 0 });
    if (muda === false) continue;
    const nova = tinta?.[Math.max(1, Math.min(6, Math.round(2 + luz * 3) + muda))];
    const forca = 1 + muda * 0.22;
    dados.set(nova === undefined ? [r * forca, g * forca, b * forca] : [nova >> 16, (nova >> 8) & 255, nova & 255], i);
  }
}
