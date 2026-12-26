import { type Molde, TIPOS_DE_ARMA } from "@arrebol/shared";
import { forjar, type Por } from "./forja.ts";
import maos from "./gerado/maos.json" with { type: "json" };
import { Gravura, posta } from "./gravura.ts";

/**
 * Põe na mão do personagem, quadro a quadro, qualquer arma da forja. As poses (onde está a mão, para onde
 * a arma aponta e o que passa por trás do corpo) foram medidas nas folhas do acervo por `ferramentas/arte/armas.mjs`.
 */
export const LADO_DA_MAO = 128;
const DIRECOES = 4;
const [ANDAR, PARADO] = [9, 2];

/** 1: na frente do corpo; 0: atrás; ou pontos de amostra [x, y, frente], e vale o mais perto. */
type Lado = number | readonly (readonly number[])[];
type Quadro = { por: Por; lado: Lado; centro: readonly [number, number]; longe: number; haste?: number; puxada?: number };

const naFrente = (lado: Lado, x: number, y: number): boolean => {
  if (typeof lado === "number") return lado === 1;
  let [perto, frente] = [Infinity, 1];
  for (const [px = 0, py = 0, f = 1] of lado) {
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < perto) [perto, frente] = [d, f];
  }
  return frente === 1;
};

/** Quanto do cabo fica abaixo da mão e o tamanho, por jeito de segurar. */
const PEGA = {
  lamina: { punho: 11, vezes: 1.04, haste: 19 },
  haste: { punho: 6, vezes: 1.08, haste: 27 },
} as const;
const NO_COLO: readonly (readonly [x: number, y: number, graus: number, vezes: number, frente: number])[] = [[29, 38, -52, 0.8, 0], [26, 43, -66, 0.72, 1], [32, 43, 58, 0.8, 1], [38, 43, 66, 0.72, 1]];
const [SOBE, TREME] = [[0, 1, 2, 3, 3, 2, 1, 0], [0, -4, -8, 6, -6, 4, 0, 0]];

type DaMao = [number, number, number, Lado];
type DoArco = [number, number, number, number, number, number, Lado] | null;

function quadroDaMao(pose: "lamina" | "haste", [x, y, graus, lado]: DaMao): Quadro {
  const { punho, vezes, haste } = PEGA[pose];
  const a = (graus * Math.PI) / 180;
  const centro = [x + Math.sin(a) * punho * vezes, y - Math.cos(a) * punho * vezes] as const;
  return { por: (f) => posta(f, centro[0], centro[1], graus, vezes), lado, centro, longe: 34, haste };
}

/** O arco é preso pelas duas pontas; visto de frente, a barriga dele quase some. */
function quadroDoArco(medida: DoArco): Quadro | null {
  if (!medida) return null;
  let [ax, ay, bx, by, barriga, puxada, lado] = medida;
  let comprido = Math.hypot(bx - ax, by - ay);
  // De costas, no tiro, só uma pontinha aparece acima do ombro: o resto está atrás do corpo.
  if (comprido < 20) [bx, by, barriga, lado, comprido] = [ax - 2, ay + 44, 4.7, 0, 44];
  const [ux, uy] = [(bx - ax) / comprido, (by - ay) / comprido];
  const s = Math.sign(barriga) || 1;
  const vezes = comprido / 30;
  const achata = Math.max(0.42, Math.abs(barriga) / (11 * vezes));
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
  const por: Por = (f) => (x, y) => {
    const [dx, dy] = [x - mx, y - my];
    const fora = (dx * uy - dy * ux) * s;
    return f(6 - fora / (vezes * achata), (dx * ux + dy * uy) / vezes) * vezes * (0.5 + achata * 0.5);
  };
  return { por, lado, centro: [mx, my], longe: 34, puxada: puxada > 1.5 ? puxada / (vezes * achata) : 0 };
}

function quadroNoColo(linha: number, sobe: number, treme: number): Quadro {
  const [x, y, graus, vezes, frente] = NO_COLO[linha] ?? [32, 43, 0, 0.8, 1];
  const centro = [x + 32, y + 32 + sobe] as const;
  return { por: (f) => posta(f, centro[0], centro[1], graus + treme, vezes), lado: frente, centro, longe: 20 };
}

function quadro(pose: keyof typeof maos, batendo: boolean, linha: number, coluna: number): Quadro | null {
  // Parado é o primeiro quadro de andar.
  const c = !batendo && coluna >= ANDAR ? 0 : coluna;
  if (pose === "colo") return batendo ? quadroNoColo(linha, -(SOBE?.[c] ?? 0), TREME?.[c] ?? 0) : quadroNoColo(linha, maos.colo.balanco[linha]?.[c] ?? 0, 0);
  const medida = maos[pose][batendo ? "bater" : "andar"][linha]?.[c];
  if (!medida) return null;
  return pose === "arco" ? quadroDoArco(medida as unknown as DoArco) : quadroDaMao(pose, medida as unknown as DaMao);
}

export interface Folhas {
  frente: Uint8ClampedArray;
  tras: Uint8ClampedArray;
  largura: number;
  altura: number;
}

const QUADROS_DO_GOLPE = { lamina: 6, haste: 8, arco: 13, colo: 8 } as const;
const descanso = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** Pinta as folhas da arma num movimento. Com `jeito`, ela é segurada de outra forma: inimigos dão sempre o golpe da lâmina. De tempos em tempos devolve a vez à página, para o jogo não engasgar. */
export async function pintarNaMao({ tipo, desenho }: Pick<Molde, "tipo" | "desenho">, batendo: boolean, jeito?: "lamina"): Promise<Folhas | null> {
  if (!tipo) return null;
  const pose = jeito ?? TIPOS_DE_ARMA[tipo].pose;
  const colunas = batendo ? QUADROS_DO_GOLPE[pose] : ANDAR + PARADO;
  const largura = LADO_DA_MAO * colunas;
  const altura = LADO_DA_MAO * DIRECOES;
  const [frente, tras] = [new Uint8ClampedArray(largura * altura * 4), new Uint8ClampedArray(largura * altura * 4)];
  const prontos = new Map<string, Gravura>();
  let desde = performance.now();
  for (let linha = 0; linha < DIRECOES; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const q = quadro(pose, batendo, linha, coluna);
      if (!q) continue;
      const chave = JSON.stringify([q.centro.map((n) => Math.round(n * 4)), [0, 1].map((n) => Math.round(q.por((x, y) => (n ? x : y))(q.centro[0] + 10, q.centro[1]) * 4)), Math.round(q.puxada ?? 0)]);
      let g = prontos.get(chave);
      const [x0, y0, x1, y1] = [Math.max(0, Math.floor(q.centro[0] - q.longe)), Math.max(0, Math.floor(q.centro[1] - q.longe)), Math.min(LADO_DA_MAO, Math.ceil(q.centro[0] + q.longe)), Math.min(LADO_DA_MAO, Math.ceil(q.centro[1] + q.longe))] as const;
      if (!g) {
        g = new Gravura(LADO_DA_MAO);
        g.janela = [x0, y0, x1, y1];
        forjar(g, tipo, desenho, q.por, { ...(q.haste ? { haste: q.haste } : {}), ...(q.puxada ? { puxada: q.puxada } : {}) });
        prontos.set(chave, g);
        if (performance.now() - desde > 12) {
          await descanso();
          desde = performance.now();
        }
      }
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * LADO_DA_MAO + x) * 4;
          if ((g.pixels[i + 3] ?? 0) < 128) continue;
          const j = ((linha * LADO_DA_MAO + y) * largura + coluna * LADO_DA_MAO + x) * 4;
          const folha = naFrente(q.lado, x, y) ? frente : tras;
          for (let k = 0; k < 3; k++) folha[j + k] = g.pixels[i + k] ?? 0;
          folha[j + 3] = 255;
        }
      }
    }
  }
  return { frente, tras, largura, altura };
}

const guardadas = new Map<string, Promise<{ frente: HTMLCanvasElement; tras: HTMLCanvasElement } | null>>();
const GUARDAR = 24;

/** As duas folhas da arma, atrás e na frente do corpo. As últimas usadas ficam prontas. */
export function folhasNaMao(molde: Molde, movimento: string): Promise<{ frente: HTMLCanvasElement; tras: HTMLCanvasElement } | null> {
  if (movimento === "queda") return Promise.resolve(null);
  const chave = `${molde.id} ${movimento === "andar"}`;
  let pronta = guardadas.get(chave);
  guardadas.delete(chave);
  pronta ??= pintarNaMao(molde, movimento !== "andar").then((f) => {
    if (!f) return null;
    const tela = (pixels: Uint8ClampedArray) => {
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [f.largura, f.altura];
      canvas.getContext("2d")?.putImageData(new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, f.largura), 0, 0);
      return canvas;
    };
    return { frente: tela(f.frente), tras: tela(f.tras) };
  });
  guardadas.set(chave, pronta);
  for (const antiga of guardadas.keys()) {
    if (guardadas.size <= GUARDAR) break;
    guardadas.delete(antiga);
  }
  return pronta;
}
