import { beforeAll, describe, expect, it } from "vitest";
import {
  acharCaminho, alcance, andar, BICHOS, covisDoPousoAlto, REGIOES, BLOCO, cabe, CELULA, celulaBloqueada, Construtor, construirPousoAlto, criarPousoAlto, type Mapa, olhar, type Ponto,
  sorteio, Terreno, terrenoEm, VELOCIDADE,
} from "../index.ts";

const vazio = (largura = 10, altura = 10) => new Construtor(largura, altura);

describe("andar", () => {
  const mapa = vazio().terminar("teste", { x: 0, y: 0 });
  const meio = { x: 160, y: 160 };

  it("anda na velocidade certa, também na diagonal", () => {
    const reto = andar(mapa, meio, { x: 1, y: 0 }, 0.05);
    const diagonal = andar(mapa, meio, { x: 1, y: 1 }, 0.05);
    expect(reto.x - meio.x).toBeCloseTo(VELOCIDADE * 0.05);
    expect(Math.hypot(diagonal.x - meio.x, diagonal.y - meio.y)).toBeCloseTo(VELOCIDADE * 0.05);
  });

  it("não deixa trapacear com direção gigante, tempo longo ou número inválido", () => {
    const passo = VELOCIDADE * 0.05;
    expect(andar(mapa, meio, { x: 9999, y: 0 }, 0.05).x - meio.x).toBeCloseTo(passo);
    expect(andar(mapa, meio, { x: 1, y: 0 }, 60).x - meio.x).toBeCloseTo(passo);
    expect(andar(mapa, meio, { x: Number.NaN, y: 0 }, 0.05)).toEqual(meio);
    expect(andar(mapa, meio, { x: Infinity, y: 0 }, 0.05)).toEqual(meio);
    expect(andar(mapa, meio, { x: 1, y: 0 }, -1)).toEqual(meio);
  });

  it("para na parede e desliza por ela na diagonal", () => {
    const c = vazio();
    c.por("casa-de-tijolo", 160, 128);
    const comCasa = c.terminar("teste", meio);
    let p: Ponto = { x: 160, y: 150 };
    for (let i = 0; i < 40; i++) p = andar(comCasa, p, { x: 1, y: -1 }, 0.05);
    expect(p.x).toBeGreaterThan(200);
    let q: Ponto = { x: 160, y: 150 };
    for (let i = 0; i < 40; i++) q = andar(comCasa, q, { x: 0, y: -1 }, 0.05);
    expect(q.y).toBeGreaterThan(128);
  });

  it("contorna um poste sozinho, mas para diante de uma casa", () => {
    const c = vazio(20, 20);
    c.por("poste", 320, 320);
    const comPoste = c.terminar("teste", meio);
    let p: Ponto = { x: 260, y: 318 };
    for (let i = 0; i < 60; i++) p = andar(comPoste, p, { x: 1, y: 0 }, 0.02);
    expect(p.x).toBeGreaterThan(340);
  });

  it("não sai do mapa", () => {
    let p: Ponto = meio;
    for (let i = 0; i < 200; i++) p = andar(mapa, p, { x: -1, y: -1 }, 0.05);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.y).toBeGreaterThanOrEqual(0);
  });
});

describe("olhar", () => {
  it("segue o eixo mais forte e não fica trocando de lado na diagonal", () => {
    expect(olhar({ x: 1, y: 0 }, "cima")).toBe("direita");
    expect(olhar({ x: 0, y: 1 }, "direita")).toBe("baixo");
    expect(olhar({ x: 1, y: 1 }, "baixo")).toBe("baixo");
    expect(olhar({ x: 1, y: 1 }, "direita")).toBe("direita");
    expect(olhar({ x: 0, y: 0 }, "esquerda")).toBe("esquerda");
  });
});

describe("Pouso Alto", () => {
  let mapa: Mapa;
  beforeAll(() => {
    mapa = criarPousoAlto();
  });

  it("é igual toda vez que é criado", () => {
    const outro = construirPousoAlto();
    expect(outro.objetos).toEqual(mapa.objetos);
    expect(outro.bloqueio).toEqual(mapa.bloqueio);
  });

  it("só tem bordas de terreno que sabemos desenhar", () => {
    for (let y = 0; y < mapa.altura; y++) {
      for (let x = 0; x < mapa.largura; x++) {
        const cantos = [terrenoEm(mapa, x, y), terrenoEm(mapa, x + 1, y), terrenoEm(mapa, x, y + 1), terrenoEm(mapa, x + 1, y + 1)];
        const [a, b, c, d] = cantos;
        expect(a === d && b === c && a !== b, `diagonal em ${x},${y}`).toBe(false);
        expect(cantos.includes(Terreno.Agua) && cantos.includes(Terreno.Terra), `terra na água em ${x},${y}`).toBe(false);
      }
    }
  });

  it("o ponto de partida é livre e dá para chegar a todos os lugares com nome", () => {
    expect(cabe(mapa, mapa.nascer.x, mapa.nascer.y)).toBe(true);
    for (const zona of mapa.zonas) {
      const alvo = { x: zona.x + zona.largura / 2, y: zona.y + zona.altura / 2 };
      const caminho = acharCaminho(mapa, mapa.nascer, alvo, 400_000);
      expect(caminho, zona.nome).not.toBeNull();
      const fim = caminho?.at(-1) ?? mapa.nascer;
      expect(Math.hypot(fim.x - alvo.x, fim.y - alvo.y), zona.nome).toBeLessThan(CELULA * 9);
    }
  });

  it("todo inimigo nasce onde se chega andando, longe da vila e no nível da região", () => {
    const chega = alcance(mapa);
    const covis = covisDoPousoAlto(mapa);
    expect(covis.length).toBeGreaterThan(200);
    for (const { tipo, x, y } of covis) expect(chega[Math.floor(y / CELULA) * mapa.largura * 2 + Math.floor(x / CELULA)], `${tipo} em ${x},${y}`).toBe(1);
    for (const r of REGIOES) {
      expect(r.bichos.length, r.nome).toBeGreaterThan(7);
      for (const [tipo, x, y, nivel] of r.bichos) {
        expect(x >= 0 && y >= 0 && x <= r.largura && y <= r.altura, `${tipo} fora de ${r.nome}`).toBe(true);
        expect(nivel >= r.niveis[0] && nivel <= r.niveis[1] + 3, `${tipo} nível ${nivel} em ${r.nome}`).toBe(true);
      }
    }
  });

  it("cada região é um lugar diferente: tem inimigos e construções que não se repetem em todas", () => {
    const usos = new Map<string, number>();
    for (const r of REGIOES) for (const t of new Set(r.bichos.map(([tipo]) => tipo))) usos.set(t, (usos.get(t) ?? 0) + 1);
    for (const r of REGIOES) {
      expect(r.bichos.some(([t]) => usos.get(t) === 1), r.nome).toBe(true);
      expect(new Set(r.coisas.map(([t]) => t)).size, r.nome).toBeGreaterThan(5);
    }
    // Ninguém que existe fica sem lugar no mundo.
    const noMundo = new Set(covisDoPousoAlto(mapa).map((c) => c.tipo));
    for (const tipo of Object.keys(BICHOS)) expect(noMundo.has(tipo as never), tipo).toBe(true);
  });

  it("dá para passar por baixo dos arcos e andar no trapiche", () => {
    for (const { tipo, x, y } of mapa.objetos) {
      if (tipo === "arco-da-vila") for (const dy of [-20, 0, 20]) expect(cabe(mapa, x, y + dy), `arco em ${x},${y}`).toBe(true);
      if (tipo === "trapiche") {
        const caminho = acharCaminho(mapa, mapa.nascer, { x, y: y - 28 });
        expect(caminho?.at(-1)?.x ?? 0).toBeCloseTo(x, -1.2);
      }
    }
  });

  it("dá para chegar na frente de cada barraca, do quadro de avisos e da ferraria", () => {
    const visitados = mapa.objetos.filter(({ tipo }) => /^barraca|^quadro|^forja|^poco|^tenda/.test(tipo));
    expect(visitados.length).toBeGreaterThan(7);
    for (const { tipo, x, y } of visitados) {
      const fim = acharCaminho(mapa, mapa.nascer, { x, y: y + 20 })?.at(-1);
      expect(fim && Math.hypot(fim.x - x, fim.y - y - 20), tipo).toBeLessThan(CELULA * 2);
    }
  });

  it("o rio só se atravessa pela ponte", () => {
    const leste = { x: 62 * BLOCO, y: 32.5 * BLOCO };
    const caminho = acharCaminho(mapa, mapa.nascer, leste);
    expect(caminho).not.toBeNull();
    const travessia = [mapa.nascer, ...(caminho ?? [])];
    const cruza = travessia.findIndex((p) => p.x > 53.5 * BLOCO);
    const [antes, depois] = [travessia[cruza - 1], travessia[cruza]];
    expect(antes && depois && Math.abs((antes.y + depois.y) / 2 - 32 * BLOCO)).toBeLessThan(BLOCO * 1.5);
  });

  it("caminhos achados podem ser andados até o fim", () => {
    const acaso = sorteio(5);
    let testados = 0;
    while (testados < 25) {
      const alvo = { x: acaso() * mapa.largura * BLOCO, y: acaso() * mapa.altura * BLOCO };
      const caminho = acharCaminho(mapa, mapa.nascer, alvo);
      if (!caminho?.length) continue;
      testados++;
      let p: Ponto = mapa.nascer;
      for (const ponto of caminho) {
        for (let i = 0; i < 2000 && Math.hypot(ponto.x - p.x, ponto.y - p.y) > 0.5; i++) {
          const falta = Math.hypot(ponto.x - p.x, ponto.y - p.y);
          p = andar(mapa, p, { x: ponto.x - p.x, y: ponto.y - p.y }, Math.min(1 / 60, falta / VELOCIDADE));
        }
      }
      const fim = caminho.at(-1) ?? p;
      expect(Math.hypot(fim.x - p.x, fim.y - p.y)).toBeLessThan(2);
    }
  });

  it("nunca deixa alguém dentro de uma parede, por mais que force", () => {
    const acaso = sorteio(11);
    let p: Ponto = mapa.nascer;
    for (let i = 0; i < 20_000; i++) {
      const angulo = Math.floor(i / 60) * 2.399 + acaso() * 0.2;
      p = andar(mapa, p, { x: Math.cos(angulo), y: Math.sin(angulo) }, acaso() * 0.05);
      expect(cabe(mapa, p.x, p.y)).toBe(true);
    }
  });

  it("clicar num lugar sem saída devolve nulo em vez de travar", () => {
    expect(celulaBloqueada(mapa, -1, 0)).toBe(true);
    expect(acharCaminho(mapa, mapa.nascer, { x: 40 * BLOCO, y: 0 })).toBeNull();
    expect(acharCaminho(mapa, mapa.nascer, { x: 60 * BLOCO, y: 50 * BLOCO }, 50)).toBeNull();
  });
});
