import type * as Phaser from "phaser";
import { type Ponto, rumo, sorteio } from "@arrebol/shared";

/** Peças grandes com que os feitiços se montam: cristais, espadas, ondas, raios, bichos de luz. */
export type G = Phaser.GameObjects.Graphics;
export const TAU = Math.PI * 2;
export const PEITO = 16;
export const rapido = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
export const some = (t: number, desde = 0.5) => (t < desde ? 1 : Math.max(0, 1 - (t - desde) / (1 - desde)));
export const angulo = (mira: Ponto) => Math.atan2(mira.y, mira.x);
export const peito = ({ x, y }: Ponto): Ponto => ({ x, y: y - PEITO });
export const polar = ({ x, y }: Ponto, a: number, longe: number, achata = 1): Ponto => ({ x: x + Math.cos(a) * longe, y: y + Math.sin(a) * longe * achata });
/** A fatia de tempo de `de` a `ate`, de 0 a 1. */
export const fatia = (t: number, de: number, ate: number) => Math.min(1, Math.max(0, (t - de) / (ate - de)));
export const pontos = (lista: readonly (readonly [number, number])[]) => lista.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })) as unknown as Phaser.Math.Vector2[];
export const poligono = (g: G, cor: number, alfa: number, lista: readonly (readonly [number, number])[]) => {
  if (alfa > 0.02) g.fillStyle(cor, Math.min(1, alfa)).fillPoints(pontos(lista), true, true);
};

/** Onda de choque: um anel cheio que afina ao abrir. */
export function onda(g: G, { x, y }: Ponto, raio: number, grossura: number, cor: number, alfa: number, achata = 1, lados = 28) {
  if (alfa <= 0.02 || raio < 1) return;
  // A frente da onda é viva; o que vem atrás se desfaz.
  for (const [ini, fim, forca] of [[0, 0.3, 1], [0.3, 0.62, 0.5], [0.62, 1, 0.22]] as const) faixa(g, { x, y }, raio - grossura * ini, raio - grossura * fim, cor, alfa * forca, achata, lados);
}

function faixa(g: G, { x, y }: Ponto, raio: number, ate: number, cor: number, alfa: number, achata: number, lados: number) {
  const dentro = Math.max(0, ate);
  if (raio <= 0) return;
  g.fillStyle(cor, Math.min(1, alfa));
  for (let i = 0; i < lados; i++) {
    const [a, b] = [(i / lados) * TAU, ((i + 1) / lados) * TAU];
    g.fillPoints(pontos([
      [x + Math.cos(a) * raio, y + Math.sin(a) * raio * achata], [x + Math.cos(b) * raio, y + Math.sin(b) * raio * achata],
      [x + Math.cos(b) * dentro, y + Math.sin(b) * dentro * achata], [x + Math.cos(a) * dentro, y + Math.sin(a) * dentro * achata],
    ]), true, true);
  }
}

/** Meia-lua grossa no meio e fina nas duas pontas. */
export function foice(g: G, { x, y }: Ponto, raio: number, meio: number, abertura: number, grossura: number, cor: number, alfa: number) {
  if (alfa <= 0.02 || abertura < 0.05) return;
  const n = 16;
  const fora: [number, number][] = [];
  const centro: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = meio - abertura / 2 + abertura * u;
    const r = raio - grossura * Math.sin(u * Math.PI);
    fora.push([x + Math.cos(a) * raio, y + Math.sin(a) * raio]);
    centro.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  poligono(g, cor, alfa, [...fora, ...centro.reverse()]);
}

/** Risco que afina nas pontas. */
export function fio(g: G, a: Ponto, b: Ponto, largura: number, cor: number, alfa: number) {
  if (alfa <= 0.02) return;
  const { x: dx, y: dy } = rumo({ x: b.x - a.x, y: b.y - a.y });
  const m = { x: a.x + (b.x - a.x) * 0.6, y: a.y + (b.y - a.y) * 0.6 };
  poligono(g, cor, alfa, [[a.x, a.y], [m.x - dy * largura, m.y + dx * largura], [b.x, b.y], [m.x + dy * largura, m.y - dx * largura]]);
}

/** Relâmpago: brilho largo por fora, fio branco por dentro, e galhos. */
export function relampago(g: G, a: Ponto, b: Ponto, cor: number, alfa: number, semente: number, largura = 6, torto = 14) {
  if (alfa <= 0.02) return;
  const acaso = sorteio(semente);
  const n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 18));
  const linha = Array.from({ length: n + 1 }, (_, i) => {
    const solta = i === 0 || i === n ? 0 : torto;
    return { x: Math.round(a.x + ((b.x - a.x) * i) / n + (acaso() - 0.5) * solta * 2), y: Math.round(a.y + ((b.y - a.y) * i) / n + (acaso() - 0.5) * solta) };
  });
  for (const [l, c, f] of [[largura, cor, 0.35], [largura * 0.5, cor, 0.8], [Math.max(1, largura * 0.25), 0xffffff, 1]] as const) {
    g.lineStyle(l, c, alfa * f);
    for (let i = 1; i <= n; i++) {
      const [p, q] = [linha[i - 1], linha[i]];
      if (p && q) g.lineBetween(p.x, p.y, q.x, q.y);
    }
  }
  for (const i of [Math.floor(n * 0.35), Math.floor(n * 0.65)]) {
    const p = linha[i];
    if (p) fio(g, p, { x: p.x + (acaso() - 0.5) * 44, y: p.y + acaso() * 26 }, 2, cor, alfa * 0.8);
  }
}

/** Cristal que cresce do chão: três faces, da sombra à luz. */
export function cristal(g: G, x: number, y: number, alto: number, largo: number, tombo: number, cores: readonly [number, number, number], alfa = 1) {
  if (alto < 2) return;
  const [px, py] = [x + tombo, y - alto];
  const ombro = alto * 0.7;
  poligono(g, cores[0], alfa, [[x - largo / 2, y], [x + tombo * 0.7 - largo / 2, y - ombro], [px, py], [x + tombo * 0.7 + largo / 2, y - ombro], [x + largo / 2, y]]);
  poligono(g, cores[1], alfa, [[x - largo / 2, y], [x + tombo * 0.7 - largo / 2, y - ombro], [px, py], [x + tombo * 0.5, y - ombro * 0.9], [x, y]]);
  poligono(g, cores[2], alfa, [[x - largo / 2 + 2, y - 2], [x + tombo * 0.7 - largo / 2 + 2, y - ombro], [px, py + 2], [x + tombo * 0.6 - largo / 5, y - ombro * 0.8], [x - largo / 5, y - 3]]);
}

/** Espada de ponta para baixo, com a ponta em (x, y). */
export function espadaDeLuz(g: G, x: number, y: number, tamanho: number, cor: number, claro: number, alfa: number, cabo = 0xb8862e) {
  const l = tamanho * 0.13;
  poligono(g, cor, alfa, [[x, y], [x + l, y - l * 2], [x + l, y - tamanho * 0.7], [x - l, y - tamanho * 0.7], [x - l, y - l * 2]]);
  poligono(g, claro, alfa, [[x, y - 2], [x + l * 0.3, y - l * 2], [x + l * 0.3, y - tamanho * 0.7], [x - l * 0.7, y - tamanho * 0.7], [x - l * 0.7, y - l * 2]]);
  g.fillStyle(cabo, alfa).fillRect(Math.round(x - l * 2.6), Math.round(y - tamanho * 0.76), Math.round(l * 5.2), Math.max(2, Math.round(l)));
  g.fillStyle(0x4a2a1a, alfa).fillRect(Math.round(x - l * 0.5), Math.round(y - tamanho * 0.96), Math.max(2, Math.round(l)), Math.round(tamanho * 0.2));
  g.fillStyle(cabo, alfa).fillRect(Math.round(x - l * 0.8), Math.round(y - tamanho), Math.max(3, Math.round(l * 1.6)), Math.max(2, Math.round(l * 1.2)));
}

/** Corpo que ondula de um ponto a outro, grosso na cabeça. Serve de cobra, de dragão e de cauda. */
export function serpente(g: G, de: Ponto, ate: Ponto, grossura: number, fase: number, cores: readonly [number, number], alfa: number, onda2 = 14) {
  const n = Math.max(6, Math.round(Math.hypot(ate.x - de.x, ate.y - de.y) / 7));
  const { x: dx, y: dy } = rumo({ x: ate.x - de.x, y: ate.y - de.y });
  for (const [cor, parte] of [[cores[0], 1], [cores[1], 0.55]] as const) {
    g.fillStyle(cor, alfa);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const lado = Math.sin(u * 9 - fase) * onda2 * Math.min(1, (1 - u) * 3 + 0.15);
      g.fillCircle(Math.round(de.x + (ate.x - de.x) * u - dy * lado), Math.round(de.y + (ate.y - de.y) * u + dx * lado - (parte < 1 ? grossura * 0.25 : 0)), Math.max(1, Math.round(grossura * parte * (0.3 + 0.7 * u))));
    }
  }
}

/** Asa aberta feita de penas. `lado` é 1 ou -1. */
export function asa(g: G, { x, y }: Ponto, lado: number, abre: number, tamanho: number, cor: number, claro: number, alfa: number) {
  for (let i = 0; i < 7; i++) {
    const a = -1.25 + i * 0.27 * abre;
    const longe = tamanho * (1 - i * 0.085) * (0.4 + 0.6 * abre);
    const ponta = { x: x + Math.cos(a) * longe * lado, y: y + Math.sin(a) * longe + i * 3 };
    fio(g, { x, y }, ponta, tamanho * 0.1, i % 2 ? cor : claro, alfa);
  }
}

/** Corrente de elos entre dois pontos. */
export function elos(g: G, a: Ponto, b: Ponto, cor: number, claro: number, alfa: number, tamanho = 5) {
  const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (tamanho * 1.7)));
  for (let i = 0; i <= n; i++) {
    const [x, y] = [Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n)];
    const deitado = i % 2 === 0;
    g.fillStyle(0x17112b, alfa).fillRect(x - tamanho / 2 - 1, y - (deitado ? 2 : tamanho / 2) - 1, tamanho + 2, deitado ? 6 : tamanho + 2);
    g.fillStyle(deitado ? claro : cor, alfa).fillRect(x - tamanho / 2, y - (deitado ? 2 : tamanho / 2), tamanho, deitado ? 4 : tamanho);
    g.fillStyle(0x17112b, alfa).fillRect(x - 1, y - 1, 2, 2);
  }
}

/** Olho aberto, com pupila que segue `olha`. */
export function olhao(g: G, { x, y }: Ponto, tamanho: number, abre: number, olha: Ponto, cor: number, alfa: number) {
  const [l, a] = [tamanho, tamanho * 0.55 * abre];
  if (a < 1) return;
  const borda = (e: number): [number, number][] => [[x - l - e, y], [x - l * 0.5, y - a * 0.85 - e], [x, y - a - e], [x + l * 0.5, y - a * 0.85 - e], [x + l + e, y], [x + l * 0.5, y + a * 0.85 + e], [x, y + a + e], [x - l * 0.5, y + a * 0.85 + e]];
  poligono(g, 0x17112b, alfa, borda(3));
  poligono(g, 0xf4e8ff, alfa, borda(0));
  const { x: dx, y: dy } = rumo(olha);
  const [px, py] = [Math.round(x + dx * l * 0.3), Math.round(y + dy * a * 0.3)];
  g.fillStyle(cor, alfa).fillCircle(px, py, Math.round(Math.min(l * 0.42, a * 0.95)));
  g.fillStyle(0x17112b, alfa).fillEllipse(px, py, Math.max(2, Math.round(l * 0.2)), Math.round(a * 1.5));
  g.fillStyle(0xffffff, alfa).fillRect(px - Math.round(l * 0.25), py - Math.round(a * 0.5), 3, 3);
}

/** Coluna de luz que desce do céu. */
export function coluna(g: G, { x, y }: Ponto, largura: number, cor: number, claro: number, alfa: number, alto = 320) {
  if (alfa <= 0.02) return;
  for (const [parte, c, f] of [[1, cor, 0.28], [0.66, cor, 0.5], [0.32, claro, 0.95]] as const) g.fillStyle(c, alfa * f).fillRect(Math.round(x - (largura * parte) / 2), Math.round(y - alto), Math.max(1, Math.round(largura * parte)), alto);
}

/** Rachadura que corre reta, com brilho no fundo. */
export function rachadura(g: G, de: Ponto, a: number, longe: number, largura: number, fundo: number, brilho: number, alfa: number, semente: number) {
  if (alfa <= 0.02 || longe < 4) return;
  const acaso = sorteio(semente);
  const n = Math.max(3, Math.round(longe / 18));
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const meio = Array.from({ length: n + 1 }, (_, i) => {
    const [d, lado] = [(longe * i) / n, i === 0 || i === n ? 0 : (acaso() - 0.5) * 16];
    return { x: de.x + c * d - s * lado, y: de.y + s * d + c * lado, l: i === n ? 0.5 : largura * (0.6 + acaso() * 0.6) * (1 - (i / n) * 0.45) };
  });
  for (const [cor, parte] of [[fundo, 1], [brilho, 0.42]] as const) {
    const esquerda = meio.map(({ x, y, l }): [number, number] => [x - s * l * parte, y + c * l * parte]);
    const direita = meio.map(({ x, y, l }): [number, number] => [x + s * l * parte, y - c * l * parte]);
    poligono(g, cor, alfa, [...esquerda, ...direita.reverse()]);
  }
}
