import { describe, expect, it } from "vitest";
import { Construtor, type Entrada, PASSO, Previsao, VELOCIDADE } from "@arrebol/shared";
import { Andarilho } from "../src/mundo/Andarilho.ts";

const mapa = new Construtor(60, 20).terminar("teste", { x: 100, y: 300 });
const inicio = { x: 100, y: 300 };
const BATIDA = 0.05;
const passos = (de: number, quantos: number): Entrada[] => Array.from({ length: quantos }, (_, i) => ({ seq: de + i, x: 127, y: 0 }));

describe("Andarilho", () => {
  it("quem manda passos dez vezes mais rápido não anda mais rápido", () => {
    const honesto = new Andarilho(mapa, inicio);
    const trapaceiro = new Andarilho(mapa, inicio);
    for (let i = 0; i < 100; i++) {
      honesto.receber(passos(1 + i * 3, 3));
      trapaceiro.receber(passos(1 + i * 30, 30));
      honesto.avancar(BATIDA);
      trapaceiro.avancar(BATIDA);
    }
    const [certo, forcado] = [honesto.posicao.x - inicio.x, trapaceiro.posicao.x - inicio.x];
    expect(certo).toBeGreaterThan(VELOCIDADE * 4.8);
    // Sobra só o crédito de rajada (0,6 s) e a folga de relógio.
    expect(forcado).toBeLessThan(VELOCIDADE * (5 * 1.04 + 0.7));
  });

  it("ignora passos repetidos ou antigos", () => {
    const a = new Andarilho(mapa, inicio);
    for (let i = 0; i < 20; i++) {
      a.receber(passos(1, 3));
      a.avancar(BATIDA);
    }
    expect(a.ultimo).toBe(3);
    expect(a.posicao.x - inicio.x).toBeCloseTo(VELOCIDADE * PASSO * 3);
  });

  it("anda parelho mesmo quando os lotes chegam em solavancos", () => {
    const a = new Andarilho(mapa, inicio);
    const andado: number[] = [];
    for (let i = 0; i < 60; i++) {
      // Dois lotes juntos numa batida, nenhum na outra.
      if (i % 2 === 0) a.receber(passos(1 + i * 3, 6));
      const antes = a.posicao.x;
      a.avancar(BATIDA);
      andado.push(a.posicao.x - antes);
    }
    const emRitmo = andado.slice(6);
    expect(Math.max(...emRitmo) - Math.min(...emRitmo)).toBeLessThan(VELOCIDADE * PASSO * 1.1);
  });

  it("depois que começa a andar, um lote atrasado não vira um tranco", () => {
    const a = new Andarilho(mapa, inicio);
    let seq = 1;
    const andado = [1, 0, 2, 1, 0, 2, 1, 1, 0, 2].map((lotes) => {
      a.receber(passos(seq, lotes * 3));
      seq += lotes * 3;
      const antes = a.posicao.x;
      a.avancar(BATIDA);
      return a.posicao.x - antes;
    });
    const comeco = andado.findIndex((d) => d > 0);
    expect(comeco).toBeLessThanOrEqual(2);
    expect(Math.min(...andado.slice(comeco))).toBeGreaterThan(VELOCIDADE * PASSO * 2);
  });

  it("navegador e servidor chegam ao mesmo lugar sem nenhuma correção, com 150 ms de atraso", () => {
    const servidor = new Andarilho(mapa, inicio);
    const previsao = new Previsao(mapa, inicio);
    const ida: { em: number; lote: Entrada[] }[] = [];
    const volta: { em: number; ultimo: number; x: number; y: number }[] = [];
    let lote: Entrada[] = [];
    for (let ms = 0; ms < 12_000; ms += 10) {
      const angulo = Math.floor(ms / 700) * 1.9;
      const parado = ms > 11_000 || Math.floor(ms / 1000) % 4 === 3;
      lote.push(...previsao.avancar(0.01, () => (parado ? { x: 0, y: 0 } : { x: Math.cos(angulo), y: Math.sin(angulo) })));
      if (ms % 50 === 0 && lote.length) {
        ida.push({ em: ms + 60 + ((ms * 7) % 30), lote });
        lote = [];
      }
      while (ida[0] && ida[0].em <= ms) servidor.receber(ida.shift()?.lote ?? []);
      if (ms % 50 === 0) {
        servidor.avancar(BATIDA);
        volta.push({ em: ms + 75, ultimo: servidor.ultimo, ...servidor.posicao });
      }
      while (volta[0] && volta[0].em <= ms) {
        const r = volta.shift();
        if (r) previsao.confirmar(r.ultimo, { x: r.x, y: r.y });
      }
    }
    expect(previsao.correcoes).toBe(0);
    expect(previsao.aguardando).toBe(0);
    expect(previsao.posicao.x).toBeCloseTo(servidor.posicao.x, 6);
    expect(previsao.posicao.y).toBeCloseTo(servidor.posicao.y, 6);
  });
});
