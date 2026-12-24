// Desenha as armas do jogo na mão do personagem, quadro a quadro.
// O acervo já tem uma lâmina e um cajado animados: deles saem só o ângulo e o lugar da mão.
import { PNG } from "pngjs";
import { desenharArma } from "../../apps/client/src/arte/armas.ts";
import { Gravura } from "../../apps/client/src/arte/gravura.ts";
import { lerImagem } from "./fontes.mjs";

const LADO = 128;
const DIRECOES = 4;
const COLUNAS_ANDAR = 9;
const COLUNAS_PARADO = 2;

/** De onde vem o movimento de cada jeito de segurar. */
export const POSES = {
  lamina: {
    golpe: "corte", quadros: 6,
    andar: ["weapon/sword/katana/walk/behind/katana.png", "weapon/sword/katana/walk/katana.png"],
    bater: ["weapon/sword/katana/slash/behind/katana.png", "weapon/sword/katana/slash/katana.png"],
    creditos: ["weapon/sword/katana/walk/walk.png", "weapon/sword/katana/slash/walk.png"],
  },
  haste: {
    golpe: "estocada", quadros: 8,
    andar: ["weapon/magic/s/universal/walk/background.png", "weapon/magic/s/universal/walk/foreground.png"],
    bater: ["weapon/magic/s/thrust/background.png", "weapon/magic/s/thrust/foreground.png"],
    creditos: ["weapon/magic/s/universal/background/walk.png", "weapon/magic/s/thrust/background/walk.png"],
  },
};

const lidas = new Map();
const ler = (arquivo) => {
  if (!lidas.has(arquivo)) lidas.set(arquivo, lerImagem("gente", `spritesheets/${arquivo}`));
  return lidas.get(arquivo);
};

/** Eixo da arma num quadro: onde está a mão, para onde ela aponta e que pontos passam por trás do corpo. */
function medir([tras, frente], pose, linha, coluna) {
  const [T, F] = [ler(tras), ler(frente)];
  const celula = F.height / DIRECOES;
  const margem = (LADO - celula) / 2;
  const pontos = [];
  for (let y = 0; y < celula; y++) {
    for (let x = 0; x < celula; x++) {
      const i = ((linha * celula + y) * F.width + coluna * celula + x) * 4;
      const naFrente = F.data[i + 3] > 100;
      if (!naFrente && T.data[i + 3] <= 100) continue;
      const [r, g, b] = (naFrente ? F : T).data.subarray(i, i + 3);
      pontos.push({ x: x + margem, y: y + margem, naFrente, escuro: r + g + b < 160 });
    }
  }
  const soma = (f) => pontos.reduce((total, p) => total + f(p), 0) / pontos.length;
  const [mx, my] = [soma((p) => p.x), soma((p) => p.y)];
  const [xx, yy, xy] = [soma((p) => (p.x - mx) ** 2), soma((p) => (p.y - my) ** 2), soma((p) => (p.x - mx) * (p.y - my))];
  const eixo = 0.5 * Math.atan2(2 * xy, xx - yy);
  let [dx, dy] = [Math.cos(eixo), Math.sin(eixo)];
  const ao = (p) => (p.x - mx) * dx + (p.y - my) * dy;
  const largo = (lado) => {
    const perto = pontos.filter((p) => ao(p) * lado > 12);
    return perto.reduce((total, p) => total + Math.abs(-(p.x - mx) * dy + (p.y - my) * dx), 0) / (perto.length || 1);
  };
  // O cabo da lâmina é preto; a cabeça do cajado é a ponta mais larga.
  const invertido = pose === "lamina" ? pontos.filter((p) => p.escuro).reduce((total, p) => total + ao(p), 0) > 0 : largo(-1) > largo(1);
  if (invertido) [dx, dy] = [-dx, -dy];
  const pe = Math.min(...pontos.map(ao));
  const recuo = pose === "lamina" ? 5 : 24;
  return { mao: [mx + dx * (pe + recuo), my + dy * (pe + recuo)], graus: (Math.atan2(dx, -dy) * 180) / Math.PI, pontos };
}

/** Altura do ombro em cada quadro de andar, para o instrumento balançar com o corpo. */
function balanco(linha, coluna) {
  const corpo = ler("body/bodies/male/walk.png");
  const topo = (c) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (corpo.data[((linha * 64 + y) * corpo.width + c * 64 + x) * 4 + 3] > 100) return y;
    return 0;
  };
  return topo(coluna) - topo(0);
}

const NO_COLO = {
  // Direção: [x, y, giro, tamanho, na frente do corpo]
  alaude: [[29, 37, -52, 0.8, false], [26, 43, -66, 0.72, true], [32, 43, 58, 0.8, true], [38, 43, 66, 0.72, true]],
  harpa: [[24, 38, 0, 0.8, false], [22, 39, 4, 0.74, true], [41, 39, 8, 0.82, true], [42, 39, -4, 0.74, true]],
};

/** Cada arma: como se segura, quanto do cabo fica abaixo da mão e o tamanho. */
export const ARMAS = {
  espada: { pose: "lamina", punho: 11, vezes: 1 },
  machado: { pose: "lamina", punho: 11, vezes: 1.02 },
  lanca: { pose: "haste", punho: 6, vezes: 1.05, haste: 27 },
  cimitarra: { pose: "lamina", punho: 11, vezes: 1.06 },
  katana: { pose: "lamina", punho: 11, vezes: 1.1 },
  foice: { pose: "lamina", punho: 10, vezes: 1.12, haste: 21 },
  besta: { pose: "haste", punho: 8, vezes: 1 },
  estilingue: { pose: "haste", punho: 9, vezes: 1.08 },
  cajado: { pose: "haste", punho: 8, vezes: 1.1, haste: 26 },
  cristal: { pose: "haste", punho: 6, vezes: 1.05, haste: 26 },
  lua: { pose: "haste", punho: 6, vezes: 1.08, haste: 26 },
  maca: { pose: "lamina", punho: 11, vezes: 0.95 },
  martelo: { pose: "lamina", punho: 11, vezes: 0.95 },
  baculo: { pose: "haste", punho: 6, vezes: 1.05, haste: 26 },
  alaude: { colo: NO_COLO.alaude },
  harpa: { colo: NO_COLO.harpa },
  rapieira: { pose: "lamina", punho: 11, vezes: 1.05 },
};

const prontos = new Map();
function gravada(nome, x, y, graus, vezes, haste) {
  const chave = [nome, x.toFixed(1), y.toFixed(1), graus.toFixed(1)].join();
  if (!prontos.has(chave)) {
    const g = new Gravura(LADO);
    desenharArma(g, nome, x, y, graus, vezes, haste ? { haste } : {});
    prontos.set(chave, g);
  }
  return prontos.get(chave);
}

function por(folhas, g, linha, coluna, naFrente) {
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      const i = (y * LADO + x) * 4;
      if (g.pixels[i + 3] < 128) continue;
      const folha = naFrente(x, y) ? folhas.frente : folhas.tras;
      const j = ((linha * LADO + y) * folha.width + coluna * LADO + x) * 4;
      for (let k = 0; k < 3; k++) folha.data[j + k] = g.pixels[i + k];
      folha.data[j + 3] = 255;
    }
  }
}

/** As folhas da arma: `andar` já com o descanso no fim, e o golpe que ela sabe fazer. */
export function folhasDaArma(nome) {
  const { pose, punho, vezes, haste, colo } = ARMAS[nome];
  const nova = (colunas) => ({
    frente: new PNG({ width: LADO * colunas, height: LADO * DIRECOES }),
    tras: new PNG({ width: LADO * colunas, height: LADO * DIRECOES }),
  });
  const { golpe, quadros } = colo ? { golpe: "estocada", quadros: 8 } : POSES[pose];
  const [andar, bater] = [nova(COLUNAS_ANDAR + COLUNAS_PARADO), nova(quadros)];
  for (let linha = 0; linha < DIRECOES; linha++) {
    for (const [folhas, colunas, qual] of [[andar, COLUNAS_ANDAR + COLUNAS_PARADO, "andar"], [bater, quadros, "bater"]]) {
      for (let coluna = 0; coluna < colunas; coluna++) {
        const origem = qual === "andar" && coluna >= COLUNAS_ANDAR ? 0 : coluna;
        if (colo) {
          const [x, y, graus, tamanho, naFrente] = colo[linha];
          // Tocando, o instrumento sobe um pouco e treme com a batida.
          const sobe = qual === "andar" ? balanco(linha, origem) : -[0, 1, 2, 3, 3, 2, 1, 0][coluna];
          const treme = qual === "andar" ? 0 : [0, -4, -8, 6, -6, 4, 0, 0][coluna];
          por(folhas, gravada(nome, x + 32, y + 32 + sobe, graus + treme, tamanho), linha, coluna, () => naFrente);
          continue;
        }
        const { mao, graus, pontos } = medir(POSES[pose][qual], pose, linha, origem);
        const a = (graus * Math.PI) / 180;
        const [x, y] = [mao[0] + 0.5 + Math.sin(a) * punho * vezes, mao[1] + 0.5 - Math.cos(a) * punho * vezes];
        const misturado = pontos.some((p) => p.naFrente) && pontos.some((p) => !p.naFrente);
        const naFrente = misturado
          ? (px, py) => pontos.reduce((perto, p) => ((p.x - px) ** 2 + (p.y - py) ** 2 < (perto.x - px) ** 2 + (perto.y - py) ** 2 ? p : perto)).naFrente
          : () => pontos[0].naFrente;
        por(folhas, gravada(nome, x, y, graus, vezes, haste), linha, coluna, naFrente);
      }
    }
  }
  return { celula: LADO, golpe, andar, bater };
}
