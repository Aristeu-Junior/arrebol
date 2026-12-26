// Dá corpo ao que foi desenhado de frente: a parede de trás que se vê de lado, a luz que vem da esquerda,
// o escuro onde a pedra encosta no chão e um pouco de entulho e mato no pé. Vale para tudo de `lugares.ts` e `proprias.ts`.
import { limiar } from "../../apps/client/src/arte/pincel.ts";

export interface Imagem {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}
export interface Volume {
  /** Quantos pixels a coisa tem de fundura. */
  fundo: number;
  /** Quantas fileiras de baixo não ganham fundura: degraus e montes de terra que já são o chão. */
  pe?: number;
  /** O que for mais fino que o dobro disto, como bandeira, asa e pá de moinho, quase não ganha fundura. */
  fino?: number;
  /** O que cresce ou se junta em volta do pé. */
  volta?: Volta;
}
export type Volta = "mato" | "neve" | "areia" | "pedra" | "cinza" | "nada";

type Rgb = readonly [number, number, number];
const NOITE: Rgb = [24, 14, 50];
const SOL: Rgb = [255, 236, 190];
const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const cheio = ({ width, height, data }: Imagem, x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && (data[(y * width + x) * 4 + 3] ?? 0) > 0;

/** Em poucos degraus, pontilhados, como o resto da arte: um degradê liso pareceria de outro jogo. */
const emDegraus = (forca: number, x: number, y: number, degraus = 5) => Math.floor(forca * degraus + limiar(x, y) * 0.9) / degraus;
function puxar(data: Imagem["data"], i: number, para: Rgb, quanto: number) {
  for (let k = 0; k < 3; k++) data[i + k] = Math.round((data[i + k] ?? 0) + ((para[k] ?? 0) - (data[i + k] ?? 0)) * quanto);
}
/** Luz acesa, como janela e chama, não escurece. */
const aceso = (data: Imagem["data"], i: number) => {
  const [r, g, b] = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
  return Math.max(r, g, b) > 225 && Math.max(r, g, b) - Math.min(r, g, b) > 70;
};

/** Os pontos que cabem num quadrado cheio de lado 2r+1: sobra o corpo, somem as pontas. */
function corpoDe(img: Imagem, r: number): Uint8Array {
  const { width: L, height: A } = img;
  const passar = (de: (x: number, y: number) => boolean, todos: boolean, dx: number, dy: number) => {
    const para = new Uint8Array(L * A);
    for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
      let ok = todos;
      for (let d = -r; d <= r; d++) {
        const [px, py] = [x + d * dx, y + d * dy];
        // Para baixo do desenho vem o chão: o pé conta como cheio.
        const v = py >= A ? todos : px >= 0 && py >= 0 && px < L && de(px, py);
        if (v !== todos) { ok = !todos; break; }
      }
      para[y * L + x] = ok ? 1 : 0;
    }
    return para;
  };
  const lendo = (m: Uint8Array) => (x: number, y: number) => m[y * L + x] === 1;
  let mapa = passar(lendo(passar((x, y) => cheio(img, x, y), true, 1, 0)), true, 0, 1);
  // Duas vezes: a segunda devolve as quinas, como a ponta do beiral, que o quadrado não alcança.
  for (let vez = 0; vez < 2; vez++) mapa = passar(lendo(passar(lendo(mapa), false, 1, 0)), false, 0, 1);
  return mapa.map((v, i) => (v && (img.data[i * 4 + 3] ?? 0) > 0 ? 1 : 0));
}

const VOLTAS: Readonly<Record<Exclude<Volta, "nada">, { tufo: readonly string[]; pedra: string }>> = {
  mato: { tufo: ["#3f6a34", "#5b8a3f", "#86a94c"], pedra: "#8a8598" },
  neve: { tufo: ["#b9d3e6", "#dcebf4", "#ffffff"], pedra: "#8ea2ba" },
  areia: { tufo: ["#a97f48", "#cfa565", "#ecca8c"], pedra: "#b98f5c" },
  pedra: { tufo: ["#4c475f", "#6d6780", "#918ba2"], pedra: "#7d778e" },
  cinza: { tufo: ["#2c2430", "#463a44", "#6d5a5c"], pedra: "#57494f" },
};
const rgb = (cor: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16)) as unknown as Rgb;

export function darVolume(original: Imagem, { fundo, pe = 0, fino = 6, volta = "nada" }: Volume, nova: (largura: number, altura: number) => Imagem): Imagem {
  const { width: L, height: A } = original;
  const subida = Math.ceil(fundo * 0.5);
  // Sobra igual dos dois lados: o meio do desenho continua sendo o meio da coisa, que é onde ela fica no mapa.
  const margem = fundo + (volta === "nada" ? 0 : 6);
  const pronta = nova(L + margem * 2, A + subida);
  const { data } = pronta;
  const em = (x: number, y: number) => (y * pronta.width + x) * 4;

  const corpo = corpoDe(original, fino);
  const RASO = Math.min(3, fundo);

  // A parede de trás: a beirada da direita e a de cima se repetem para o fundo, na sombra.
  for (let k = fundo; k >= 1; k--) {
    const sobe = Math.round(k * 0.5);
    for (let y = 0; y < A - pe; y++) for (let x = 0; x < L; x++) {
      if (!cheio(original, x, y) || (k > RASO && corpo[y * L + x] !== 1)) continue;
      // Só a beirada: o miolo fica coberto pela frente.
      if (cheio(original, x + 1, y) && cheio(original, x, y - 1) && cheio(original, x + 1, y - 1)) continue;
      const [de, para] = [(y * L + x) * 4, em(x + margem + k, y + subida - sobe)];
      // O contorno é quase preto: a cor da parede está dois ou três pixels para dentro.
      const dentro = [4, 3, 2].map((d) => (y * L + x - d) * 4 + (cheio(original, x, y - 1) ? 0 : L * 4 * 3)).find((i) => i >= 0 && (original.data[i + 3] ?? 0) > 0 && !aceso(original.data, i)) ?? de;
      const deCima = !cheio(original, x, y - 1);
      for (let c = 0; c < 3; c++) data[para + c] = original.data[dentro + c] ?? 0;
      data[para + 3] = 255;
      // O lado fica na sombra; o alto ainda pega um pouco de céu.
      puxar(data, para, NOITE, k === fundo ? 0.86 : deCima ? 0.3 + emDegraus(k / fundo, x, y) * 0.16 : 0.5 + emDegraus(k / fundo, k, y) * 0.2);
      // Fiadas na parede, para ela não virar um borrão.
      if (!deCima && k !== fundo && (y + sobe) % 9 === 0) puxar(data, para, NOITE, 0.34);
    }
  }

  for (let y = 0; y < A; y++) {
    let [ini, fim] = [L, -1];
    for (let x = 0; x < L; x++) if (cheio(original, x, y)) [ini, fim] = [Math.min(ini, x), Math.max(fim, x)];
    for (let x = ini; x <= fim; x++) {
      const de = (y * L + x) * 4;
      if ((original.data[de + 3] ?? 0) === 0) continue;
      const i = em(x + margem, y + subida);
      for (let c = 0; c < 4; c++) data[i + c] = original.data[de + c] ?? 0;
      if (aceso(data, i)) continue;
      // A luz vem baixa, da esquerda: a frente escurece para a direita e para o chão.
      const lado = entre((x - ini) / Math.max(1, fim - ini) - 0.55, 0, 0.45) / 0.45;
      const chao = entre(1 - (A - 1 - y) / Math.min(26, A * 0.22), 0, 1);
      puxar(data, i, NOITE, emDegraus(lado * 0.8 + chao * 0.7, x, y, 6) * 0.3);
      // Um fio de sol nas quinas de cima e da esquerda.
      if (!cheio(original, x - 2, y) || !cheio(original, x, y - 2)) puxar(data, i, SOL, y < A * 0.8 ? 0.2 : 0.08);
    }
  }

  if (volta !== "nada") {
    const { tufo, pedra } = VOLTAS[volta];
    const por = (x: number, y: number, cor: Rgb) => { if (x >= 0 && y >= 0 && x < pronta.width && y < pronta.height) { data.set([...cor, 255], em(x, y)); } };
    let acaso = L * 31 + A * 17;
    const sorte = (n: number) => { acaso = (acaso * 1103515245 + 12345) & 0x7fffffff; return (acaso >> 8) % n; };
    // Onde cada coluna toca o chão. O que está alto demais, como a beirada do telhado, não conta.
    const toca = (x: number) => { for (let y = A - 1; y > A - Math.min(30, A * 0.2); y--) if (cheio(original, x, y)) return y; return -1; };
    let [ini, fim] = [L, 0];
    for (let x = 0; x < L; x++) if (toca(x) >= 0) [ini, fim] = [Math.min(ini, x), Math.max(fim, x)];
    for (let x = ini - 4; x < fim + 5; x += 2 + sorte(4)) {
      const noMeio = Math.abs((x - ini) / Math.max(1, fim - ini) - 0.5);
      // No meio fica a porta: o mato se junta nos cantos.
      if (noMeio < 0.22 && sorte(5)) continue;
      const chao = Math.max(toca(x), toca(x - 3), toca(x + 3)) + subida;
      if (chao < subida) continue;
      const alto = 2 + sorte(noMeio > 0.42 ? 7 : 4);
      if (sorte(6) === 0) {
        const r = 2 + sorte(3);
        for (let dy = -r; dy <= 0; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) if (Math.hypot(dx / (r + 1), dy / r) <= 1) {
          const c = [...rgb(pedra)] as [number, number, number];
          const f = dx < 0 && dy < -r / 2 ? 1.2 : dx > r / 2 || dy > -1 ? 0.6 : 0.9;
          por(x + margem + dx, chao + dy, c.map((v) => Math.min(255, Math.round(v * f))) as unknown as Rgb);
        }
        continue;
      }
      for (let h = 0; h < alto; h++) por(x + margem + (h > alto / 2 ? sorte(3) - 1 : 0), chao - h, rgb(tufo[Math.min(2, Math.floor((h / alto) * 3))] ?? "#5b8a3f"));
    }
  }
  return pronta;
}

const v = (fundo: number, volta: Volta = "mato", extra: Partial<Volume> = {}): Volume => ({ fundo, volta, ...extra });
/** A fundura de cada coisa. O que não está aqui fica como foi desenhado: é miúdo, redondo ou deitado no chão. */
export const VOLUMES: Readonly<Record<string, Volume>> = {
  "cruz-de-pedra": v(5, "mato", { fino: 2 }), "lapide-alta": v(6), anjo: v(8), mausoleu: v(20, "pedra", { pe: 8 }), "portao-de-ferro": v(8, "pedra", { fino: 7 }),
  coluna: v(5), "coluna-quebrada": v(5), "templo-grego": v(28, "mato", { pe: 22 }), "arco-grego": v(12), petrificado: v(4),
  mansao: v(26, "mato", { pe: 10 }), "gargula-de-pedra": v(8), sebe: v(7, "nada"),
  moinho: v(18, "mato", { fino: 11 }), celeiro: v(24, "mato"), "torre-de-vigia": v(12, "mato", { fino: 8 }), jaula: v(12), bau: v(7, "nada"), "totem-de-ossos": v(3),
  menir: v(9, "neve"), "pedra-runica": v(8, "neve"), "salao-nordico": v(24, "neve"), "cranio-gigante": v(8, "neve"),
  "cabana-da-bruxa": v(16, "nada"), "tronco-oco": v(6), muro: v(6, "nada"), "altar-do-touro": v(12, "pedra"),
  torii: v(6, "mato", { fino: 3 }), "lanterna-de-pedra": v(5), pagode: v(20, "mato"), "estatua-raposa": v(6), sino: v(8),
  piramide: v(18, "areia"), obelisco: v(10, "areia"), esfinge: v(16, "areia"), sarcofago: v(8, "areia"),
  "arvore-do-mundo": v(10, "mato", { fino: 12 }), "espada-na-pedra": v(6, "mato", { fino: 7 }), "casa-cogumelo": v(8),
  "templo-asteca": v(24, "mato"), "cabeca-olmeca": v(12), "disco-solar": v(6), "totem-serpente": v(6),
  "trono-de-gelo": v(16, "neve", { fino: 9 }), "portal-de-gelo": v(10, "neve"), "portao-negro": v(18, "cinza"), obsidiana: v(5, "cinza"),
  farol: v(12, "areia"), canhao: v(4, "nada"), observatorio: v(18, "pedra"), "quadro-de-avisos": v(5, "nada"), poco: v(0, "mato"),
};
