import { describe, expect, it } from "vitest";
import { codificarCorpo, Construtor, type Corpo, corpoNovo, decodificarCorpo, type Entrada, type Lote, PASSO, Previsao, VELOCIDADE } from "@arrebol/shared";
import { Andarilho } from "../src/mundo/Andarilho.ts";

const mapa = new Construtor(60, 20).terminar("teste", { x: 100, y: 300 });
const inicio = { x: 100, y: 300 };
const BATIDA = 0.05;
const passos = (de: number, quantos: number): Lote => ({ tempo: 0, entradas: Array.from({ length: quantos }, (_, i) => ({ seq: de + i, x: 127, y: 0 })) });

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

  it("esvaziar a fila sem perder nenhuma batida não é recomeçar: ninguém para no meio do caminho", () => {
    const a = new Andarilho(mapa, inicio);
    let seq = 1;
    const andado = [1, 1, 0, 1, 1, 2, 1].map((lotes) => {
      a.receber(passos(seq, lotes * 3));
      seq += lotes * 3;
      const antes = a.posicao.x;
      a.avancar(BATIDA);
      return a.posicao.x - antes;
    });
    expect(Math.min(...andado.slice(1))).toBeCloseTo(VELOCIDADE * PASSO * 3);
  });

  it("andando, batendo, investindo e esquivando, navegador e servidor nunca discordam, com 150 ms de atraso", () => {
    for (const arma of ["espada", "arco", "cajado", "maca"] as const) {
      const servidor = new Andarilho(mapa, { x: 900, y: 300 }, arma);
      const previsao = new Previsao(mapa, corpoNovo({ x: 900, y: 300 }, arma));
      const golpes = { la: 0, ca: 0 };
      previsao.aoAgir = () => (golpes.ca += 1);
      const ida: { em: number; lote: Lote }[] = [];
      const volta: { em: number; ultimo: number; corpo: Corpo }[] = [];
      let lote: Entrada[] = [];
      for (let ms = 0; ms < 20_000; ms += 10) {
        const angulo = Math.floor(ms / 700) * 1.9;
        const parado = ms > 14_000 || Math.floor(ms / 1000) % 4 === 3;
        if (ms % 230 === 0 && ms < 13_000) previsao.pedirAcao({ qual: (ms / 230) % 5, mx: Math.cos(ms) * 90, my: Math.sin(ms) * 90, visto: ms });
        lote.push(...previsao.avancar(0.01, () => (parado ? { x: 0, y: 0 } : { x: Math.cos(angulo), y: Math.sin(angulo) })));
        if (ms % 50 === 0 && lote.length) {
          ida.push({ em: ms + 60 + ((ms * 7) % 30), lote: { entradas: lote, tempo: ms } });
          lote = [];
        }
        while (ida[0] && ida[0].em <= ms) servidor.receber(ida.shift()?.lote ?? { entradas: [], tempo: 0 });
        if (ms % 50 === 0) {
          servidor.avancar(BATIDA, (acertos) => (golpes.la += acertos.length));
          volta.push({ em: ms + 75, ultimo: servidor.ultimo, corpo: decodificarCorpo(codificarCorpo(servidor.corpo)) });
        }
        while (volta[0] && volta[0].em <= ms) {
          const r = volta.shift();
          if (r) previsao.confirmar(r.ultimo, r.corpo);
        }
      }
      expect(previsao.correcoes, arma).toBe(0);
      expect(golpes.la, arma).toBe(golpes.ca);
      expect(golpes.la, arma).toBeGreaterThan(30);
      expect({ x: previsao.corpo.x, y: previsao.corpo.y }, arma).toEqual({ x: servidor.corpo.x, y: servidor.corpo.y });
    }
  });
});
