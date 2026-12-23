import { CEU, CHAO, JANELA, MATA, NUVEM, SERRA_LONGE, SERRA_PERTO, SOL } from "./paleta.ts";
import { limiar, Pincel, type Ponto, relevo, sorteio } from "./pincel.ts";

/** Distância entre o chão do acampamento e a linha do horizonte. */
export const VALE = 50;

export function ceu(largura: number, altura: number, horizonte: number, sol: Ponto) {
  const p = new Pincel(largura, altura);
  const fim = horizonte + 8;
  const [sx, sy] = sol;
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      // O céu clareia perto do horizonte e também em volta do sol.
      const base = Math.min(1, y / fim) ** 1.5;
      const halo = Math.max(0, 1 - Math.hypot(x - sx, (y - sy) * 1.3) / 130) * 0.3;
      const nivel = Math.min(CEU.length - 1.001, (base * 0.86 + halo) * (CEU.length - 1));
      const faixa = Math.floor(nivel);
      const cor = CEU[nivel - faixa > limiar(x, y) ? faixa + 1 : faixa];
      if (cor) p.ponto(x, y, cor);
    }
  }
  p.disco(sx, sy, 27, SOL.borda);
  p.disco(sx, sy, 24, SOL.miolo);
  return p.canvas;
}

export function estrelas(largura: number, altura: number, semente: number) {
  const p = new Pincel(largura, altura);
  const acaso = sorteio(semente);
  const total = Math.round((largura * altura) / 1500);
  for (let i = 0; i < total; i++) {
    const x = Math.floor(acaso() * largura);
    const y = Math.floor(acaso() ** 1.6 * altura);
    p.ponto(x, y, acaso() > 0.6 ? "#fff3c4" : "#b48ac0");
    if (acaso() > 0.93) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.ponto(x + dx, y + dy, "#7a5a9a");
    }
  }
  return p.canvas;
}

export function nuvens(largura: number, altura: number, semente: number, quantas: number) {
  const p = new Pincel(largura, altura);
  const acaso = sorteio(semente);
  for (let i = 0; i < quantas; i++) {
    const cx = ((i + 0.2 + acaso() * 0.6) / quantas) * largura;
    const cy = 10 + acaso() * (altura - 20);
    const comprimento = 26 + acaso() * 44;
    const camadas = 3 + Math.floor(acaso() * 3);
    for (let c = 0; c < camadas; c++) {
      const meia = (comprimento / 2) * (1 - Math.abs(c - camadas * 0.6) / camadas) * (0.7 + acaso() * 0.4);
      const desvio = (acaso() - 0.5) * 14;
      const cor = c === camadas - 1 ? NUVEM.luz : c === 0 ? NUVEM.sombra : NUVEM.corpo;
      // Cada faixa é desenhada três vezes para a nuvem atravessar a emenda da imagem.
      for (const volta of [-largura, 0, largura]) p.ret(cx + desvio - meia + volta, cy + c * 2, meia * 2, 2, cor);
    }
  }
  return p.canvas;
}

/** Cadeia de montanhas com a face virada para o sol mais clara. */
export function serra(
  largura: number,
  altura: number,
  opcoes: { semente: number; picos: number; base: number; amplitude: number; cores: { corpo: string; luz: string } },
) {
  const p = new Pincel(largura, altura);
  const acaso = sorteio(opcoes.semente);
  const picos = Array.from({ length: opcoes.picos }, (_, i) => ({
    x: ((i + 0.15 + acaso() * 0.7) / opcoes.picos) * largura,
    y: opcoes.base - opcoes.amplitude * (0.35 + acaso() * 0.65),
    queda: 0.75 + acaso() * 0.5,
  }));
  const rugas = relevo(largura, opcoes.semente + 9, [[23, 1.1], [41, 0.9], [67, 0.6]]);
  for (let x = 0; x < largura; x++) {
    let topo = opcoes.base;
    let dono = { distancia: 0 };
    for (const pico of picos) {
      let d = x - pico.x;
      if (d > largura / 2) d -= largura;
      if (d < -largura / 2) d += largura;
      const y = pico.y + Math.abs(d) * pico.queda;
      if (y < topo) {
        topo = y;
        dono = { distancia: d };
      }
    }
    const inicio = Math.round(topo + rugas(x));
    p.ret(x, inicio, 1, altura - inicio, opcoes.cores.corpo);
    for (let y = inicio; y < altura; y++) {
      const fundo = y - inicio;
      // A luz escorre pela encosta do lado do sol e se desfaz em pontilhado.
      const claridade = dono.distancia > 0 ? 1 - fundo / 26 : 0.35 - fundo / 5;
      if (claridade > limiar(x, y)) p.ponto(x, y, opcoes.cores.luz);
    }
  }
  return p.canvas;
}

/** Faixa de pinheiros em silhueta. */
export function mata(largura: number, altura: number, semente: number, cor: string, porte: number) {
  const p = new Pincel(largura, altura);
  const acaso = sorteio(semente);
  const chao = relevo(largura, semente, [[1, 4], [3, 3], [7, 1.5]]);
  const topoDoChao = (x: number) => Math.round(porte + 8 + chao(x));
  for (let x = 0; x < largura; x++) p.ret(x, topoDoChao(x), 1, altura, cor);
  for (let x = 0; x < largura; x += 3 + Math.floor(acaso() * 5)) {
    const altura = Math.round(porte * (0.45 + acaso() * 0.55));
    const pe = topoDoChao(x) + 2;
    for (let i = 0; i < altura; i++) {
      const meia = Math.floor(((i % 5) + i * 0.75) / 3.4);
      for (const volta of [-largura, 0, largura]) p.ret(x - meia + volta, pe - altura + i, meia * 2 + 1, 1, cor);
    }
  }
  return p.canvas;
}

/** Castelo sobre o penhasco. A luz do sol bate pela direita. */
export function castelo() {
  const p = new Pincel(96, 96);
  const corpo = "#33204c";
  const luz = "#8d3a62";
  const torre = (x: number, y: number, largura: number, telhado: number) => {
    p.ret(x, y, largura, 70 - y, corpo);
    p.ret(x + largura - 1, y, 1, 66 - y, luz);
    p.poligono([[x - 2, y], [x + largura / 2, y - telhado], [x + largura + 2, y]], corpo);
    p.traco([[x + largura / 2 + 1, y - telhado + 2], [x + largura + 1, y - 1]], 0.5, 0.5, luz);
  };
  p.poligono([[0, 96], [10, 74], [20, 64], [74, 62], [84, 72], [92, 96]], corpo);
  p.poligono([[78, 66], [84, 72], [92, 96], [88, 96], [80, 76]], luz);
  p.ret(26, 50, 44, 20, corpo);
  for (let x = 26; x < 70; x += 4) p.ret(x, 48, 2, 2, corpo);
  torre(22, 38, 9, 16);
  torre(41, 22, 12, 22);
  torre(64, 34, 8, 14);
  torre(56, 44, 6, 10);
  p.ret(47, -1, 1, 6, corpo);
  for (const [x, y] of [[45, 30], [48, 30], [46, 40], [26, 45], [67, 41], [35, 56], [52, 57], [60, 56]] as const) {
    p.ret(x, y, 1, 2, JANELA);
  }
  return p.canvas;
}

/** O barranco onde o grupo acampou. */
export function barranco(largura: number, altura: number, fogueira: number) {
  const p = new Pincel(largura, altura);
  const acaso = sorteio(41);
  const linha = relevo(largura, 12, [[2, 1.6], [5, 1.1], [11, 0.6]]);
  const topo = (x: number) => Math.round(8 + linha(x) + Math.max(0, Math.abs(x - fogueira) - 90) * 0.05);
  for (let x = 0; x < largura; x++) {
    p.ret(x, topo(x), 1, altura, CHAO.corpo);
    p.ret(x, topo(x), 1, 2, CHAO.grama);
  }
  for (let y = 0; y < 26; y++) {
    for (let x = 0; x < largura; x++) {
      const longe = Math.hypot((x - fogueira) / 62, (y - 10) / 16);
      if (y >= topo(x) && 0.95 - longe > limiar(x, y)) p.ponto(x, y, 0.55 - longe > limiar(x, y) ? "#8a4a45" : CHAO.brilho);
    }
  }
  for (let x = 0; x < largura; x += 2 + Math.floor(acaso() * 5)) {
    const altura = 1 + Math.floor(acaso() * 4);
    const perto = Math.abs(x - fogueira) < 50;
    p.ret(x, topo(x) - altura, 1, altura, perto ? CHAO.brilho : CHAO.grama);
  }
  return { canvas: p.canvas, topo };
}

/** Luz da fogueira, desfeita em pontilhado para não virar uma mancha lisa. */
export function clarao() {
  const p = new Pincel(180, 96);
  for (let y = 0; y < p.altura; y++) {
    for (let x = 0; x < p.largura; x++) {
      const longe = Math.hypot((x + 0.5 - 90) / 90, (y + 0.5 - 48) / 48);
      const forca = Math.max(0, 1 - longe) ** 1.4;
      if (forca > limiar(x, y)) p.ponto(x, y, "#ff9a4a");
    }
  }
  return p.canvas;
}

export { MATA, SERRA_LONGE, SERRA_PERTO };
