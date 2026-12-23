import { Pincel } from "./pincel.ts";

export const QUADROS_DO_FATUO = 8;
export const FATUO = { largura: 32, altura: 44 } as const;

/** Uma chama que flutua, com olhos. Cada quadro balança a ponta para um lado. */
export function desenharFogoFatuo(): HTMLCanvasElement {
  const folha = new Pincel(FATUO.largura * QUADROS_DO_FATUO, FATUO.altura);
  const cores = ["#c8401f", "#ff7a2e", "#ffb545", "#ffe28a", "#fffbe0"];
  for (let q = 0; q < QUADROS_DO_FATUO; q++) {
    const fase = (q / QUADROS_DO_FATUO) * Math.PI * 2;
    const x0 = q * FATUO.largura + FATUO.largura / 2;
    cores.forEach((cor, camada) => {
      const encolhe = 1 - camada * 0.19;
      const [raio, base] = [9.5 * encolhe, 26 + camada * 0.8];
      folha.disco(x0, base, raio, cor, raio * 0.95);
      // A labareda sobe afinando e ondula.
      const altura = 21 * encolhe;
      for (let i = 0; i < altura; i++) {
        const t = i / altura;
        const onda = Math.sin(fase + t * 3.4) * 3.6 * t;
        const meia = raio * (1 - t) ** 0.75;
        folha.ret(x0 - meia + onda, base - 3 - i, Math.max(1, meia * 2), 1, cor);
      }
    });
    for (const lado of [-1, 1]) folha.ret(x0 + lado * 3 - 1, 24, 2, 4, "#5a1f12");
  }
  return folha.canvas;
}

/** Poste com corpo de saco, braços de pau e um alvo pintado. */
export function desenharBoneco(): HTMLCanvasElement {
  const p = new Pincel(44, 58);
  p.ret(20, 30, 4, 25, "#6b4423");
  p.ret(20, 30, 1, 25, "#8d5f33");
  p.ret(4, 24, 36, 4, "#7d5229");
  p.ret(4, 24, 36, 1, "#a5743f");
  p.ret(13, 19, 18, 22, "#c79a5b");
  p.ret(13, 19, 18, 2, "#e0b878");
  p.ret(28, 21, 3, 20, "#9c7440");
  p.disco(22, 11, 8.5, "#d3a868");
  p.disco(20.5, 9.5, 5, "#e8c288");
  p.ret(14, 17, 16, 2, "#8a3b2a");
  for (const x of [18, 24]) {
    p.ponto(x, 10, "#3a2413");
    p.ponto(x + 1, 11, "#3a2413");
    p.ponto(x + 1, 9, "#3a2413");
    p.ponto(x - 1, 11, "#3a2413");
    p.ponto(x - 1, 9, "#3a2413");
  }
  p.disco(22, 30, 7, "#a83a2c");
  p.disco(22, 30, 4.6, "#f0dfc0");
  p.disco(22, 30, 2.3, "#a83a2c");
  // Palha saindo das pontas.
  for (const [x, y, d] of [[3, 23, -1], [3, 27, -1], [40, 23, 1], [40, 27, 1]] as const) p.ret(x + (d < 0 ? -2 : 0), y, 3, 1, "#e6c565");
  for (const x of [14, 17, 21, 25, 28]) p.ret(x, 41, 1, 3, "#e6c565");
  p.contorno("#2a1a12");
  return p.canvas;
}
