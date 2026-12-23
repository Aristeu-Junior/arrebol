import type * as Phaser from "phaser";
import { type Elemento, habilidade, type NomeDeHabilidade, type Ponto, rumo, sorteio } from "@arrebol/shared";
import { carimbar, carimbarComBorda, type NomeDeCarimbo } from "../arte/carimbos.ts";
import { COR_DO_ELEMENTO } from "../arte/elementos.ts";

type G = Phaser.GameObjects.Graphics;

/** Onde um golpe desenha: no chão, embaixo de todo mundo, ou no ar, por cima. */
export interface Camadas {
  chao: G;
  ar: G;
}

/** Um desenho com começo e fim. `t` vai de 0 a 1. */
export interface Gesto {
  dura: number;
  desenhar: (p: Camadas, t: number) => void;
}

export interface Cena {
  /** Onde o golpe aconteceu. */
  aqui: Ponto;
  /** De onde a pessoa saiu, nas investidas. */
  de: Ponto;
  mira: Ponto;
  /** Acompanha quem usou, para o que gruda no corpo. */
  segue: () => Ponto;
  /** Conta os golpes: os cortes alternam o lado. */
  vez: number;
}

const TAU = Math.PI * 2;
/** Altura do peito: é por onde passam lâminas e tiros. */
const PEITO = 16;
const rapido = (t: number) => 1 - (1 - t) ** 3;
const some = (t: number, desde = 0.5) => (t < desde ? 1 : 1 - (t - desde) / (1 - desde));
const angulo = (mira: Ponto) => Math.atan2(mira.y, mira.x);

const AZUL = 0x8fb4ff;
const ACO = 0xdfe8ff;
const SANGUE = 0xff3b52;
const VENENO = 0x9be86a;
const OURO = 0xffd84a;
const ROSA = 0xf59ae0;
const VENTO = 0xc8f4ff;

// ------------------------------------------------------------------ formas

const pontos = (lista: number[][]) => lista.map(([x = 0, y = 0]) => ({ x: Math.round(x), y: Math.round(y) })) as unknown as Phaser.Math.Vector2[];

/** Lâmina de luz em meia-lua: fina na cauda, grossa perto da cabeça. */
function lua(g: G, { x, y }: Ponto, raio: number, desde: number, ate: number, grossura: number, cor: number, alfa: number) {
  if (Math.abs(ate - desde) < 0.05 || alfa <= 0.02) return;
  const n = 14;
  const fora: number[][] = [];
  const centro: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = desde + (ate - desde) * u;
    const corpo = grossura * u ** 0.8 * Math.min(1, (1 - u) * 5 + 0.15);
    fora.push([x + Math.cos(a) * raio, y + Math.sin(a) * raio]);
    centro.push([x + Math.cos(a) * (raio - corpo), y + Math.sin(a) * (raio - corpo)]);
  }
  g.fillStyle(cor, alfa).fillPoints(pontos([...fora, ...centro.reverse()]), true, true);
}

/** Corte completo: a meia-lua varre o arco e deixa um fio claro na borda. */
function corte(g: G, onde: Ponto, meio: number, abertura: number, raio: number, grossura: number, cor: number, t: number, lado = 1, claro = 0xffffff) {
  const [a0, a1] = [meio - (abertura / 2) * lado, meio + (abertura / 2) * lado];
  const cabeca = a0 + (a1 - a0) * rapido(Math.min(1, t * 1.7));
  const cauda = a0 + (a1 - a0) * Math.max(0, t * 1.5 - 0.5);
  const alfa = some(t, 0.45);
  lua(g, onde, raio, cauda, cabeca, grossura, cor, alfa * 0.9);
  lua(g, onde, raio, cauda + (cabeca - cauda) * 0.35, cabeca, grossura * 0.45, claro, alfa);
}

/** Risco reto que afina nas duas pontas. */
function risco(g: G, a: Ponto, b: Ponto, largura: number, cor: number, alfa: number) {
  if (alfa <= 0.02) return;
  const { x: dx, y: dy } = rumo({ x: b.x - a.x, y: b.y - a.y });
  const meio = { x: a.x + (b.x - a.x) * 0.6, y: a.y + (b.y - a.y) * 0.6 };
  g.fillStyle(cor, alfa).fillPoints(pontos([[a.x, a.y], [meio.x - dy * largura, meio.y + dx * largura], [b.x, b.y], [meio.x + dy * largura, meio.y - dx * largura]]), true, true);
}

/** Estilhaços em volta de um ponto. */
function raiosEmVolta(g: G, { x, y }: Ponto, dentro: number, fora: number, quantos: number, largura: number, cor: number, alfa: number, giro = 0) {
  for (let i = 0; i < quantos; i++) {
    const a = giro + (i / quantos) * TAU;
    const longe = i % 2 ? fora * 0.72 : fora;
    risco(g, { x: x + Math.cos(a) * dentro, y: y + Math.sin(a) * dentro }, { x: x + Math.cos(a) * longe, y: y + Math.sin(a) * longe }, largura, cor, alfa);
  }
}

/** Anel feito de blocos: diz até onde o golpe foi sem parecer um círculo de régua. */
function anel(g: G, { x, y }: Ponto, raio: number, cor: number, alfa: number, tamanho = 3, giro = 0) {
  if (alfa <= 0.02 || raio < 2) return;
  const quantos = Math.max(8, Math.round((raio * TAU) / (tamanho * 2.2)));
  g.fillStyle(cor, alfa);
  for (let i = 0; i < quantos; i++) {
    const a = giro + (i / quantos) * TAU;
    g.fillRect(Math.round(x + Math.cos(a) * raio - tamanho / 2), Math.round(y + Math.sin(a) * raio - tamanho / 2), tamanho, tamanho);
  }
}

/** Figurinhas saindo do centro, cada uma no seu rumo. */
function espalhar(g: G, nome: NomeDeCarimbo, { x, y }: Ponto, raio: number, quantas: number, cor: number, alfa: number, giro = 0, escala = 1, claro?: number) {
  for (let i = 0; i < quantas; i++) {
    const a = giro + (i / quantas) * TAU;
    carimbar(g, nome, x + Math.cos(a) * raio, y + Math.sin(a) * raio * 0.8, cor, alfa, escala, claro);
  }
}

/** Figurinhas subindo do chão, espalhadas numa área. */
function subir(g: G, nome: NomeDeCarimbo, { x, y }: Ponto, raio: number, quantas: number, cor: number, t: number, altura: number, claro?: number, escala = 1) {
  const acaso = sorteio(quantas * 7 + raio);
  for (let i = 0; i < quantas; i++) {
    const [a, longe, espera] = [acaso() * TAU, Math.sqrt(acaso()) * raio, acaso() * 0.35];
    const meu = (t - espera) / (1 - espera);
    if (meu <= 0) continue;
    carimbar(g, nome, x + Math.cos(a) * longe, y + Math.sin(a) * longe * 0.7 - rapido(meu) * altura, cor, some(meu, 0.6), escala, claro);
  }
}

/** Rachaduras no chão. */
function rachar(g: G, { x, y }: Ponto, raio: number, quantas: number, cor: number, alfa: number, semente: number) {
  const acaso = sorteio(semente);
  g.lineStyle(2, cor, alfa);
  for (let i = 0; i < quantas; i++) {
    let a = (i / quantas) * TAU + acaso() * 0.5;
    let [px, py] = [x, y];
    for (let passo = 0; passo < 3; passo++) {
      a += (acaso() - 0.5) * 0.9;
      const [nx, ny] = [px + (Math.cos(a) * raio) / 3, py + (Math.sin(a) * raio * 0.8) / 3];
      g.lineBetween(Math.round(px), Math.round(py), Math.round(nx), Math.round(ny));
      [px, py] = [nx, ny];
    }
  }
}

function poeira(g: G, onde: Ponto, raio: number, t: number, quantas = 6, cor = 0xd9b98a) {
  espalhar(g, "fumaca", onde, raio * rapido(t), quantas, cor, some(t, 0.2) * 0.7, 0.4);
}

const peito = ({ x, y }: Ponto): Ponto => ({ x, y: y - PEITO });
const adiante = ({ x, y }: Ponto, mira: Ponto, quanto: number): Ponto => {
  const { x: dx, y: dy } = rumo(mira);
  return { x: x + dx * quanto, y: y + dy * quanto };
};

// ------------------------------------------------------------------ um desenho por habilidade

type Desenhista = (cena: Cena) => Gesto;
const gesto = (dura: number, desenhar: Gesto["desenhar"]): Gesto => ({ dura, desenhar });

const GOLPES: Partial<Record<NomeDeHabilidade, Desenhista>> = {
  // ---- Guardião: aço, escudo e pedra
  "corte-de-espada": ({ aqui, mira, vez }) => {
    const [onde, meio, lado] = [peito(aqui), angulo(mira), vez % 2 ? -1 : 1];
    return gesto(190, ({ ar }, t) => corte(ar, onde, meio, 2.2, 48, 13, ACO, t, lado));
  },
  investida: ({ aqui, de, mira }) => {
    const { x: dx, y: dy } = rumo({ x: aqui.x - de.x || mira.x, y: aqui.y - de.y || mira.y });
    return gesto(300, ({ chao, ar }, t) => {
      const alfa = some(t, 0.3);
      for (const [lado, larga] of [[-11, 2], [0, 4], [11, 2]] as const) {
        const [ox, oy] = [-dy * lado, dx * lado - PEITO];
        risco(ar, { x: de.x + ox + (aqui.x - de.x) * t * 0.7, y: de.y + oy + (aqui.y - de.y) * t * 0.7 }, { x: aqui.x + ox, y: aqui.y + oy }, larga, lado ? ACO : 0xffffff, alfa * 0.85);
      }
      // A ponta do escudo abre o ar na frente.
      lua(ar, { x: aqui.x - dx * 14, y: aqui.y - PEITO - dy * 14 }, 34, Math.atan2(dy, dx) - 1, Math.atan2(dy, dx) + 1, 9, 0xffffff, alfa);
      for (let i = 1; i < 4; i++) poeira(chao, { x: de.x + ((aqui.x - de.x) * i) / 4, y: de.y + ((aqui.y - de.y) * i) / 4 }, 9, t, 3);
    });
  },
  "golpe-de-escudo": ({ aqui, mira }) => {
    const alvo = adiante(peito(aqui), mira, 30);
    const meio = angulo(mira);
    return gesto(300, ({ ar }, t) => {
      const alfa = some(t, 0.45);
      for (const raio of [40, 52]) lua(ar, peito(aqui), raio * (0.8 + 0.3 * rapido(t)), meio - 0.95, meio + 0.95, 4, OURO, alfa * 0.8);
      raiosEmVolta(ar, alvo, 14 + 8 * t, 26 + 20 * rapido(t), 8, 3, 0xffffff, some(t, 0.1));
      carimbarComBorda(ar, "escudo", alvo.x + Math.cos(meio) * rapido(t) * 10, alvo.y + Math.sin(meio) * rapido(t) * 10, 0xc23a3a, alfa, 4, 0xffd08a);
    });
  },
  muralha: ({ segue }) =>
    gesto(620, ({ chao, ar }, t) => {
      const eu = segue();
      // Chama os inimigos: o anel de fora fecha em cima de quem usou.
      anel(chao, eu, 170 * (1 - rapido(t)) + 24, AZUL, some(t, 0.6) * 0.8, 4);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const sobe = rapido(Math.min(1, Math.max(0, t * 3 - i * 0.12)));
        if (sobe <= 0) continue;
        const [x, y] = [eu.x + Math.cos(a) * 32, eu.y + Math.sin(a) * 15];
        for (let fila = 0; fila < 3; fila++) carimbarComBorda(Math.sin(a) < 0 ? chao : ar, "tijolo", x, y - 4 - fila * 8 * sobe, 0x5f7fc8, some(t, 0.7) * sobe, 2, 0xb9cdfc);
      }
    }),
  redemoinho: ({ aqui }) =>
    gesto(340, ({ chao, ar }, t) => {
      const giro = rapido(t) * TAU * 1.3;
      const alfa = some(t, 0.5);
      for (const [volta, cor] of [[0, ACO], [TAU / 3, 0xffffff], [(TAU * 2) / 3, 0xb9cdfc]] as const) lua(ar, peito(aqui), 60, volta + giro - 1.7, volta + giro, 15, cor, alfa * 0.85);
      anel(chao, aqui, 62 * rapido(t), 0xe6d2b0, alfa * 0.6, 3, giro);
      poeira(chao, aqui, 58, t, 9);
    }),
  "grito-de-guerra": ({ aqui, segue }) =>
    gesto(620, ({ chao, ar }, t) => {
      for (let i = 0; i < 3; i++) {
        const meu = t * 1.5 - i * 0.22;
        if (meu > 0 && meu < 1) for (const lado of [0, Math.PI]) lua(ar, peito(aqui), 30 + 105 * meu, lado - 0.75, lado + 0.75, 7 * (1 - meu) + 2, 0xffb347, 1 - meu);
      }
      anel(chao, aqui, 150 * rapido(t), 0xff8a3c, some(t, 0.3) * 0.7, 4);
      const eu = segue();
      for (const x of [-17, 0, 17]) carimbar(ar, "sobe", eu.x + x, eu.y - 34 - rapido(t) * 22 - (x ? 0 : 6), 0xffb347, some(t, 0.55), 1);
    }),

  // ---- Lâmina: cortes finos, sombra, veneno e sangue
  "corte-de-cimitarra": ({ aqui, mira, vez }) => {
    const [onde, meio, lado] = [peito(aqui), angulo(mira), vez % 2 ? -1 : 1];
    return gesto(160, ({ ar }, t) => {
      corte(ar, onde, meio + 0.25 * lado, 2.4, 47, 8, 0xc79aff, t, lado);
      if (t > 0.2) corte(ar, onde, meio - 0.3 * lado, 1.8, 36, 6, 0x9a6ad8, (t - 0.2) / 0.8, -lado);
    });
  },
  "passo-sombrio": ({ aqui, de }) => {
    const longe = { x: aqui.x - de.x, y: aqui.y - de.y };
    const [meio, acaso] = [{ x: (aqui.x + de.x) / 2, y: (aqui.y + de.y) / 2 - PEITO }, sorteio(5)];
    const nuvens = Array.from({ length: 9 }, (_, i) => ({ u: i / 8, x: (acaso() - 0.5) * 16, y: (acaso() - 0.5) * 12 }));
    return gesto(420, ({ chao, ar }, t) => {
      for (const { u, x, y } of nuvens) {
        carimbar(chao, "fumaca", de.x + longe.x * u + x, de.y + longe.y * u + y - PEITO * 0.6 - t * 12, u % 0.25 ? 0x4a2a7a : 0x7a4fc0, some(t, 0.25) * 0.85, 2);
      }
      const abre = rapido(Math.min(1, t * 2.4));
      const a = Math.atan2(longe.y, longe.x);
      for (const [volta, cor] of [[0.45, 0xe6d0ff], [-0.45, 0xffffff]] as const) {
        const [cx, cy] = [Math.cos(a + volta) * 38 * abre, Math.sin(a + volta) * 38 * abre];
        risco(ar, { x: meio.x - cx, y: meio.y - cy }, { x: meio.x + cx, y: meio.y + cy }, 3, cor, some(t, 0.35));
      }
    });
  },
  "leque-de-facas": ({ aqui, mira }) => {
    const meio = angulo(mira);
    return gesto(170, ({ ar }, t) => {
      for (let i = -2; i <= 2; i++) {
        const a = meio + i * 0.24;
        risco(ar, adiante(peito(aqui), { x: Math.cos(a), y: Math.sin(a) }, 10), adiante(peito(aqui), { x: Math.cos(a), y: Math.sin(a) }, 22 + 26 * rapido(t)), 2, 0xffffff, some(t, 0.2));
      }
    });
  },
  "lamina-envenenada": ({ segue }) =>
    gesto(560, ({ chao, ar }, t) => {
      const eu = segue();
      chao.fillStyle(0x4c8a2f, some(t, 0.5) * 0.4).fillEllipse(Math.round(eu.x), Math.round(eu.y), 50 * rapido(t), 22 * rapido(t));
      subir(ar, "gota", { x: eu.x, y: eu.y - 4 }, 22, 9, VENENO, t, 34, 0xe6ffd0);
      carimbarComBorda(ar, "caveira", eu.x, eu.y - 76 - rapido(t) * 6, VENENO, some(t, 0.6), 2);
    }),
  "sede-de-sangue": ({ segue }) =>
    gesto(560, ({ chao, ar }, t) => {
      const eu = segue();
      // O sangue vem de fora para dentro.
      const longe = 56 * (1 - rapido(t)) + 6;
      espalhar(ar, "gota", peito(eu), longe, 10, SANGUE, some(t, 0.7), t * 2, 1, 0xffc0c8);
      chao.fillStyle(0xb01030, some(t, 0.5) * 0.45).fillEllipse(Math.round(eu.x), Math.round(eu.y), 48, 21);
      lua(ar, peito(eu), 30, -Math.PI * 0.9, -Math.PI * 0.1, 7 * (1 - t), SANGUE, some(t, 0.4));
    }),
  execucao: ({ aqui, mira }) => {
    const alvo = adiante(aqui, mira, 38);
    return gesto(380, ({ chao, ar }, t) => {
      const desce = rapido(Math.min(1, t * 3));
      const alfa = some(t, 0.4);
      // Vem de cima e racha o chão.
      risco(ar, { x: alvo.x - 16, y: alvo.y - 78 + 20 * desce }, { x: alvo.x + 5, y: alvo.y + 6 * desce }, 9, SANGUE, alfa);
      risco(ar, { x: alvo.x - 13, y: alvo.y - 70 + 20 * desce }, { x: alvo.x + 4, y: alvo.y + 3 * desce }, 4, 0xffffff, alfa);
      if (t > 0.2) {
        rachar(chao, alvo, 38, 7, 0x2a1020, alfa, 11);
        espalhar(ar, "gota", { x: alvo.x, y: alvo.y - 12 }, 30 * rapido(t), 6, SANGUE, some(t, 0.3), 0.3);
      }
    });
  },

  // ---- Caçador
  flecha: ({ aqui, mira }) => gesto(110, ({ ar }, t) => risco(ar, adiante(peito(aqui), mira, 8), adiante(peito(aqui), mira, 26 + 8 * t), 2, 0xffeccf, some(t, 0.1) * 0.8)),
  "flecha-de-gelo": ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 18);
    return gesto(260, ({ ar }, t) => espalhar(ar, "floco", boca, 6 + 14 * rapido(t), 5, 0x7fd4ff, some(t, 0.3), t));
  },
  "salto-de-tres-flechas": ({ aqui, mira }) =>
    gesto(320, ({ chao, ar }, t) => {
      poeira(chao, aqui, 22, t, 7);
      for (const volta of [-0.32, 0, 0.32]) {
        const a = angulo(mira) + volta;
        risco(ar, adiante(peito(aqui), { x: Math.cos(a), y: Math.sin(a) }, 8), adiante(peito(aqui), { x: Math.cos(a), y: Math.sin(a) }, 36), 2, OURO, some(t, 0.05) * 0.8);
      }
    }),
  armadilha: ({ aqui }) => gesto(300, ({ chao, ar }, t) => {
    poeira(chao, aqui, 18, t, 5);
    for (const lado of [-1, 1]) risco(ar, { x: aqui.x + lado * 18, y: aqui.y - 10 * (1 - t) }, { x: aqui.x, y: aqui.y }, 2, ACO, some(t, 0.3));
  }),
  "olho-de-aguia": ({ segue }) =>
    gesto(620, ({ chao, ar }, t) => {
      const eu = segue();
      const abre = Math.min(1, t * 5);
      carimbarComBorda(ar, "olho", eu.x, eu.y - 74, OURO, some(t, 0.65) * abre, 2, 0x3a2413);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        const [dentro, fora] = [16 + 34 * (1 - rapido(t)), 28 + 40 * (1 - rapido(t))];
        risco(chao, { x: eu.x + Math.cos(a) * fora, y: eu.y + Math.sin(a) * fora * 0.7 }, { x: eu.x + Math.cos(a) * dentro, y: eu.y + Math.sin(a) * dentro * 0.7 }, 2, OURO, some(t, 0.6));
      }
    }),

  // ---- Mago
  faisca: ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 20);
    return gesto(130, ({ ar }, t) => raiosEmVolta(ar, boca, 2, 6 + 8 * t, 6, 1, 0xffe45e, some(t, 0.2), t));
  },
  "lanca-de-gelo": ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 22);
    return gesto(300, ({ chao, ar }, t) => {
      raiosEmVolta(ar, boca, 4, 12 + 18 * rapido(t), 8, 2, 0xbfeaff, some(t, 0.3), 0.2);
      for (let i = 0; i < 6; i++) carimbar(chao, "floco", aqui.x + Math.cos(angulo(mira)) * (30 + i * 34), aqui.y + Math.sin(angulo(mira)) * (30 + i * 34), 0x9fdcff, some(t, 0.4) * 0.8);
    });
  },
  clarao: ({ aqui }) =>
    gesto(360, ({ chao, ar }, t) => {
      const abre = rapido(t);
      const alfa = some(t, 0.3);
      chao.fillStyle(0xfffbe0, alfa * 0.45).fillCircle(Math.round(aqui.x), Math.round(aqui.y), Math.round(72 * abre));
      raiosEmVolta(ar, peito(aqui), 10 + 24 * abre, 26 + 52 * abre, 14, 3, 0xffffff, alfa);
      raiosEmVolta(ar, peito(aqui), 6 + 20 * abre, 20 + 34 * abre, 10, 3, OURO, alfa, 0.25);
      anel(chao, aqui, 72 * abre, OURO, alfa, 3);
    }),
  "corrente-de-raios": ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 18);
    return gesto(220, ({ ar }, t) => raiosEmVolta(ar, boca, 3, 14 + 12 * t, 9, 2, t < 0.4 ? 0xffffff : 0xffe45e, some(t, 0.2), t * 2));
  },
  "passo-do-vento": ({ aqui, segue }) =>
    gesto(480, ({ chao, ar }, t) => {
      const eu = segue();
      for (const [onde, sentido] of [[aqui, 1], [eu, -1]] as const) {
        for (let i = 0; i < 3; i++) {
          const a = t * 7 * sentido + (i / 3) * TAU;
          lua(ar, { x: onde.x, y: onde.y - 8 - i * 13 }, 20 - i * 3, a, a + 2.2, 4, VENTO, some(t, 0.35));
        }
      }
      risco(chao, aqui, eu, 7, VENTO, some(t, 0.1) * 0.6);
    }),

  // ---- Sacerdote
  "golpe-de-maca": ({ aqui, mira, vez }) => {
    const alvo = adiante(aqui, mira, 34);
    return gesto(280, ({ chao, ar }, t) => {
      corte(ar, peito(aqui), angulo(mira), 1.5, 44, 17, 0xe6b85c, Math.min(1, t * 1.6), vez % 2 ? -1 : 1, 0xfffbe0);
      if (t > 0.15) {
        rachar(chao, alvo, 22, 5, 0x3a2413, some(t, 0.4), 3 + (vez % 4));
        poeira(chao, alvo, 20, (t - 0.15) / 0.85, 5);
      }
    });
  },
  "lanca-de-luz": ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 20);
    return gesto(260, ({ ar }, t) => {
      raiosEmVolta(ar, boca, 3, 12 + 16 * rapido(t), 8, 2, 0xfff3a8, some(t, 0.2));
      carimbar(ar, "cruz", boca.x, boca.y, OURO, some(t, 0.3), 2);
    });
  },
  prece: ({ aqui }) =>
    gesto(900, ({ chao, ar }, t) => {
      anel(chao, aqui, 160 * rapido(Math.min(1, t * 1.6)), 0x8fe388, some(t, 0.35), 4);
      chao.fillStyle(0x8fe388, some(t, 0.2) * 0.16).fillCircle(Math.round(aqui.x), Math.round(aqui.y), Math.round(160 * rapido(Math.min(1, t * 1.6))));
      subir(ar, "cruz", aqui, 120, 16, 0x8fe388, t, 46, 0xf0ffe8, 2);
    }),
  "escudo-de-fe": ({ aqui, segue }) =>
    gesto(700, ({ chao, ar }, t) => {
      anel(chao, aqui, 160 * rapido(t), 0xbfe6ff, some(t, 0.35) * 0.9, 4);
      const eu = segue();
      const desce = rapido(Math.min(1, t * 2.5));
      carimbarComBorda(ar, "escudo", eu.x, eu.y - 84 + 30 * desce, 0x4f94e0, some(t, 0.55), 3, 0xdff3ff);
      if (t > 0.35) raiosEmVolta(ar, { x: eu.x, y: eu.y - 30 }, 22, 34 + 14 * t, 10, 2, 0xdff3ff, some(t, 0.4));
    }),
  "chao-sagrado": ({ aqui }) =>
    gesto(640, ({ chao, ar }, t) => {
      chao.fillStyle(0xfff3a8, some(t, 0.2) * 0.4).fillCircle(Math.round(aqui.x), Math.round(aqui.y), Math.round(78 * rapido(t)));
      subir(ar, "brilho", aqui, 72, 12, OURO, t, 44);
    }),

  // ---- Bardo
  nota: ({ aqui, mira }) => {
    const boca = adiante(peito(aqui), mira, 18);
    return gesto(150, ({ ar }, t) => lua(ar, boca, 8 + 8 * t, angulo(mira) - 0.9, angulo(mira) + 0.9, 3, ROSA, some(t, 0.2)));
  },
  "acorde-cortante": ({ aqui, mira }) => {
    const [onde, meio] = [peito(aqui), angulo(mira)];
    return gesto(420, ({ ar }, t) => {
      for (let i = 0; i < 4; i++) {
        const meu = t * 1.45 - i * 0.13;
        if (meu <= 0 || meu >= 1) continue;
        lua(ar, onde, 22 + 98 * rapido(meu), meio - 0.68, meio + 0.68, 6, i % 2 ? 0xffffff : ROSA, some(meu, 0.4) * 0.95);
      }
      for (const volta of [-0.45, 0, 0.45]) {
        const longe = 24 + 86 * rapido(t);
        carimbar(ar, volta ? "nota" : "notas", onde.x + Math.cos(meio + volta) * longe, onde.y + Math.sin(meio + volta) * longe, 0xffd8f6, some(t, 0.5));
      }
    });
  },
  marcha: ({ aqui, segue }) =>
    gesto(720, ({ chao, ar }, t) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const longe = 24 + 150 * rapido(t);
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const ponta = { x: aqui.x + c * longe, y: aqui.y + s * longe };
        for (const lado of [-1, 1]) risco(chao, { x: ponta.x - c * 10 - s * 8 * lado, y: ponta.y - s * 10 + c * 8 * lado }, ponta, 3.5, 0x9ff5e6, some(t, 0.45));
      }
      const eu = segue();
      for (const x of [-13, 0, 13]) carimbar(ar, "nota", eu.x + x, eu.y - 52 - rapido(t) * 14 - Math.abs(Math.sin(t * 9 + x)) * 5, 0x7fe0d0, some(t, 0.6));
    }),
  balada: ({ aqui, segue }) =>
    gesto(900, ({ chao, ar }, t) => {
      anel(chao, aqui, 180 * rapido(t), ROSA, some(t, 0.3) * 0.8, 4, t);
      const eu = segue();
      for (let i = 0; i < 6; i++) {
        const a = t * 5 + (i / 6) * TAU;
        const [x, y] = [eu.x + Math.cos(a) * 28, eu.y - 8 - t * 44 + Math.sin(a) * 11];
        carimbar(Math.sin(a) < 0 ? chao : ar, i % 2 ? "nota" : "notas", x, y, i % 2 ? ROSA : 0xffd8f6, some(t, 0.6), 2);
      }
    }),
  "grande-final": ({ aqui }) =>
    gesto(620, ({ chao, ar }, t) => {
      const abre = rapido(t);
      for (const [i, cor] of [ROSA, 0xffe45e, 0xffffff].entries()) {
        const meu = t * 1.4 - i * 0.12;
        if (meu > 0 && meu < 1) anel(ar, peito(aqui), 96 * rapido(meu), cor, some(meu, 0.35), 5 - i, i);
      }
      raiosEmVolta(ar, peito(aqui), 14 + 34 * abre, 36 + 62 * abre, 16, 3, 0xffe45e, some(t, 0.15));
      espalhar(ar, "notas", peito(aqui), 90 * abre, 8, ROSA, some(t, 0.5), 0.4, 2, 0xffffff);
      rachar(chao, aqui, 88, 10, 0x4a2a5a, some(t, 0.5) * 0.9, 21);
    }),
};

/** O desenho do instante em que a habilidade acontece. */
export const gestoDe = (nome: NomeDeHabilidade, cena: Cena): Gesto | null => GOLPES[nome]?.(cena) ?? null;

// ------------------------------------------------------------------ o que cai do céu

/** Enquanto a área ainda não valeu: o que vem caindo. `parte` vai de 0 a 1. */
export function desenharQueda({ chao, ar }: Camadas, nome: NomeDeHabilidade, { x, y }: Ponto, raio: number, parte: number) {
  if (nome === "meteoro") {
    chao.fillStyle(0x17112b, 0.15 + 0.3 * parte).fillEllipse(Math.round(x), Math.round(y), raio * (0.4 + parte), raio * 0.55 * (0.4 + parte));
    const [mx, my] = [x + 150 * (1 - parte), y - 230 * (1 - parte)];
    for (let i = 6; i > 0; i--) ar.fillStyle(i > 3 ? 0xd23a1e : i > 1 ? 0xff8a3c : OURO, 0.75).fillCircle(Math.round(mx + i * 9), Math.round(my - i * 14), 15 - i * 2);
    ar.fillStyle(0x3a1a1a, 1).fillCircle(Math.round(mx), Math.round(my), 15);
    ar.fillStyle(0xff8a3c, 1).fillCircle(Math.round(mx - 3), Math.round(my + 3), 10);
    ar.fillStyle(0xfff3a8, 1).fillCircle(Math.round(mx - 5), Math.round(my + 5), 5);
  } else if (nome === "chuva-de-espinhos") {
    const acaso = sorteio(31);
    for (let i = 0; i < 16; i++) {
      const [a, longe, atraso] = [acaso() * TAU, Math.sqrt(acaso()) * raio * 0.9, acaso() * 0.35];
      const [px, py] = [x + Math.cos(a) * longe, y + Math.sin(a) * longe];
      const cai = Math.min(1, Math.max(0, (parte - atraso) / (1 - atraso)));
      const alto = 190 * (1 - cai);
      if (cai > 0) risco(ar, { x: px + 6, y: py - alto - 24 }, { x: px, y: py - alto }, 2, i % 3 ? VENENO : 0xd6ffb8, 1);
    }
  } else if (nome === "julgamento") {
    const largura = 3 + 5 * parte;
    ar.fillStyle(0xfff3a8, 0.35 + 0.3 * parte).fillRect(Math.round(x - largura / 2), Math.round(y - 260), Math.round(largura), 260);
    anel(chao, { x, y }, raio * (1.5 - 0.5 * parte), OURO, 0.9, 3, parte * 2);
    carimbar(ar, "cruz", x, y - 60 - 40 * (1 - parte), OURO, 0.9, 3);
  } else if (nome === "acalanto") {
    for (let i = 0; i < 5; i++) {
      const a = parte * 2.4 + (i / 5) * TAU;
      const longe = raio * (0.9 - 0.4 * parte);
      carimbar(ar, i % 2 ? "sono" : "lua", x + Math.cos(a) * longe, y + Math.sin(a) * longe * 0.8 - 14 - 10 * parte, i % 2 ? 0xd9c6ff : 0xfff3a8, 0.5 + 0.5 * parte, 2);
    }
  }
}

/** Quando a área enfim vale. */
export function impactoDaQueda(nome: NomeDeHabilidade, onde: Ponto, raio: number): Gesto | null {
  if (nome === "meteoro") {
    return gesto(620, ({ chao, ar }, t) => {
      const abre = rapido(t);
      chao.fillStyle(0x2a1218, some(t, 0.6) * 0.7).fillEllipse(Math.round(onde.x), Math.round(onde.y), 74, 46);
      rachar(chao, onde, raio * 1.1, 9, 0x2a1218, some(t, 0.6), 8);
      for (const [r, cor, ate] of [[1, 0xd23a1e, 0.55], [0.78, 0xff8a3c, 0.45], [0.5, 0xfff3a8, 0.3]] as const) {
        if (t < ate) ar.fillStyle(cor, 0.85 * (1 - t / ate) + 0.1).fillCircle(Math.round(onde.x), Math.round(onde.y - 8), Math.round(raio * r * (0.45 + 0.6 * abre)));
      }
      espalhar(ar, "chama", { x: onde.x, y: onde.y - 8 - 16 * t }, raio * abre, 10, 0xff8a3c, some(t, 0.35), 0.2, 2, 0xfff3a8);
      espalhar(ar, "fumaca", { x: onde.x, y: onde.y - 20 - 40 * t }, raio * 0.7 * abre, 7, 0x4a3a44, some(t, 0.3) * 0.7, 0.6, 2);
    });
  }
  if (nome === "chuva-de-espinhos") {
    return gesto(900, ({ chao, ar }, t) => {
      const acaso = sorteio(31);
      chao.fillStyle(0x4c8a2f, some(t, 0.4) * 0.35).fillCircle(Math.round(onde.x), Math.round(onde.y), raio);
      for (let i = 0; i < 16; i++) {
        const [a, longe] = [acaso() * TAU, Math.sqrt(acaso()) * raio * 0.9];
        acaso();
        // Fincados no chão, somem devagar.
        const [px, py] = [Math.round(onde.x + Math.cos(a) * longe), Math.round(onde.y + Math.sin(a) * longe)];
        ar.fillStyle(0x3f7a2a, some(t, 0.6)).fillTriangle(px - 4, py, px + 4, py, px + 2, py - 20);
        ar.fillStyle(0xd6ffb8, some(t, 0.6)).fillTriangle(px - 1, py - 3, px + 2, py - 3, px + 2, py - 20);
      }
      subir(ar, "gota", onde, raio * 0.8, 8, VENENO, t, 28);
    });
  }
  if (nome === "julgamento") {
    return gesto(560, ({ chao, ar }, t) => {
      const alfa = some(t, 0.35);
      const largura = raio * 1.3 * (1 - t * 0.75);
      ar.fillStyle(OURO, alfa * 0.45).fillRect(Math.round(onde.x - largura / 2), Math.round(onde.y - 300), Math.round(largura), 300);
      ar.fillStyle(0xfffbe0, alfa * 0.85).fillRect(Math.round(onde.x - largura / 4), Math.round(onde.y - 300), Math.round(largura / 2), 300);
      chao.fillStyle(0xfff3a8, alfa * 0.6).fillCircle(Math.round(onde.x), Math.round(onde.y), Math.round(raio * rapido(t)));
      raiosEmVolta(ar, onde, raio * 0.4, raio * (0.7 + 0.8 * rapido(t)), 12, 3, OURO, alfa);
      subir(ar, "brilho", onde, raio, 8, OURO, t, 60);
    });
  }
  if (nome === "acalanto") {
    return gesto(800, ({ chao, ar }, t) => {
      chao.fillStyle(0x8a6ad0, some(t, 0.3) * 0.4).fillCircle(Math.round(onde.x), Math.round(onde.y), Math.round(raio * rapido(Math.min(1, t * 2))));
      anel(chao, onde, raio * rapido(Math.min(1, t * 2)), 0xd9c6ff, some(t, 0.4), 4, t);
      subir(ar, "sono", onde, raio * 0.8, 9, 0xe6d8ff, t, 50);
    });
  }
  return null;
}

// ------------------------------------------------------------------ o que acontece com quem apanha

const NO_CORPO: Readonly<Record<Elemento, NomeDeCarimbo>> = {
  fisico: "brilho", fogo: "chama", gelo: "floco", raio: "estrela", natureza: "gota", sombra: "fumaca", luz: "brilho",
};

/** O estalo do golpe no corpo de quem apanhou, com o jeito do elemento. */
export function impacto(onde: Ponto, elemento: Elemento, forte: boolean, para: Ponto): Gesto {
  const [cor, alvo, a] = [COR_DO_ELEMENTO[elemento], { x: onde.x, y: onde.y - 20 }, angulo(para)];
  return gesto(forte ? 300 : 190, ({ ar }, t) => {
    const abre = rapido(t);
    const alfa = some(t, 0.3);
    // Um corte claro atravessado e os estilhaços indo para onde o golpe empurrou.
    const longo = (forte ? 30 : 18) * (0.5 + 0.5 * abre);
    risco(ar, { x: alvo.x - Math.cos(a + 1.1) * longo, y: alvo.y - Math.sin(a + 1.1) * longo }, { x: alvo.x + Math.cos(a + 1.1) * longo, y: alvo.y + Math.sin(a + 1.1) * longo }, forte ? 5 : 3, 0xffffff, alfa);
    if (forte) raiosEmVolta(ar, alvo, 8 + 6 * abre, 18 + 22 * abre, 10, 3, OURO, alfa, 0.3);
    for (let i = 0; i < (forte ? 6 : 3); i++) {
      const volta = a + (i - (forte ? 2.5 : 1)) * 0.45;
      carimbar(ar, NO_CORPO[elemento], alvo.x + Math.cos(volta) * (10 + 22 * abre), alvo.y + Math.sin(volta) * (10 + 22 * abre), cor, alfa);
    }
  });
}

/** Quando alguém cai: o corpo se desfaz em fumaça e faíscas. */
export const derrota = (onde: Ponto): Gesto =>
  gesto(620, ({ chao, ar }, t) => {
    anel(chao, onde, 44 * rapido(t), 0xffd08a, some(t, 0.2), 3);
    raiosEmVolta(ar, { x: onde.x, y: onde.y - 18 }, 8 + 18 * rapido(t), 20 + 36 * rapido(t), 12, 3, 0xffeccf, some(t, 0.05));
    espalhar(ar, "fumaca", { x: onde.x, y: onde.y - 14 - 22 * t }, 28 * rapido(t), 7, 0x6a5570, some(t, 0.3) * 0.85, 0.5, 2);
  });

/** A experiência sai do inimigo e entra em quem venceu. */
export function almas(de: Ponto, segue: () => Ponto): Gesto {
  const acaso = sorteio(Math.round(de.x + de.y));
  const curvas = Array.from({ length: 6 }, () => ({ x: (acaso() - 0.5) * 90, y: -30 - acaso() * 50, espera: acaso() * 0.25 }));
  return gesto(720, ({ ar }, t) => {
    const eu = segue();
    for (const { x, y, espera } of curvas) {
      const u = Math.min(1, Math.max(0, (t - espera) / 0.72)) ** 1.7;
      if (u >= 1) continue;
      const [px, py] = [de.x + (eu.x - de.x) * u + x * Math.sin(Math.PI * u), de.y - 18 + (eu.y - de.y) * u + y * Math.sin(Math.PI * u)];
      ar.fillStyle(0xb98aff, 0.4).fillRect(Math.round(px) - 3, Math.round(py) - 3, 6, 6);
      ar.fillStyle(0xf0e0ff, 1).fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
    }
  });
}

/** Clarão de quem escapou por pouco. */
export const escapou = (segue: () => Ponto): Gesto =>
  gesto(320, ({ ar }, t) => {
    const eu = segue();
    for (const lado of [-1, 1]) lua(ar, { x: eu.x, y: eu.y - 22 }, 24 + 12 * rapido(t), lado * 0.6 + (lado < 0 ? Math.PI : 0), lado * 0.6 + (lado < 0 ? Math.PI : 0) + 1.4, 4, 0xa9f0ff, some(t, 0.2));
  });

/** Bênção que chega em alguém: sobe pelo corpo na cor dela. */
export const abencoado = (segue: () => Ponto, cor: number): Gesto =>
  gesto(420, ({ chao, ar }, t) => {
    const eu = segue();
    anel(chao, eu, 14 + 18 * rapido(t), cor, some(t, 0.3), 3);
    for (const x of [-12, -4, 4, 12]) risco(ar, { x: eu.x + x, y: eu.y + 2 - 34 * rapido(t) }, { x: eu.x + x, y: eu.y - 16 - 40 * rapido(t) }, 1.5, cor, some(t, 0.3));
  });

/** Subir de nível merece um pilar. */
export const novoNivel = (segue: () => Ponto): Gesto =>
  gesto(1100, ({ chao, ar }, t) => {
    const eu = segue();
    const largura = 44 * (1 - rapido(t)) + 4;
    ar.fillStyle(OURO, some(t, 0.3) * 0.35).fillRect(Math.round(eu.x - largura / 2), Math.round(eu.y - 220), Math.round(largura), 222);
    ar.fillStyle(0xfffbe0, some(t, 0.3) * 0.6).fillRect(Math.round(eu.x - largura / 5), Math.round(eu.y - 220), Math.round(largura / 2.5), 222);
    for (let i = 0; i < 3; i++) {
      const meu = t * 1.5 - i * 0.2;
      if (meu > 0 && meu < 1) anel(chao, eu, 90 * rapido(meu), OURO, 1 - meu, 4);
    }
    subir(ar, "estrela", eu, 40, 14, OURO, t, 80);
  });

/** Marcas em cima de quem as sofre. Cada uma se reconhece pela forma, e não só pela cor. */
export function desenharMarcas({ chao, ar }: Camadas, marcas: readonly Elemento[], { x, y }: Ponto, alto: number, agora: number) {
  const passo = Math.floor(agora / 110);
  for (const marca of marcas) {
    if (marca === "raio") {
      // Atordoado: estrelas rodando na cabeça.
      for (let i = 0; i < 3; i++) {
        const a = agora / 170 + (i / 3) * TAU;
        carimbar(Math.sin(a) < 0 ? chao : ar, "estrela", x + Math.cos(a) * 15, y - alto + 6 + Math.sin(a) * 5, 0xffe45e);
      }
    } else if (marca === "fogo") {
      for (let i = 0; i < 3; i++) carimbar(ar, "chama", x + (i - 1) * 10, y - 8 - ((passo + i * 3) % 6) * 4, 0xff8a3c, 1 - ((passo + i * 3) % 6) / 8, 1, 0xfff3a8);
    } else if (marca === "gelo") {
      for (const [dx, h] of [[-12, 9], [-5, 13], [4, 11], [11, 8]] as const) {
        const [px, py] = [Math.round(x + dx), Math.round(y + 3)];
        ar.fillStyle(0x4fa8e0, 0.9).fillTriangle(px - 4, py, px + 4, py, px, py - h);
        ar.fillStyle(0xe8f8ff, 0.95).fillTriangle(px - 1, py - 1, px + 2, py - 1, px, py - h);
      }
    } else if (marca === "natureza") {
      for (let i = 0; i < 3; i++) carimbar(ar, "gota", x + (i - 1) * 9, y - 14 - ((passo + i * 4) % 9) * 4, VENENO, 1 - ((passo + i * 4) % 9) / 11, 1, 0xe6ffd0);
    } else if (marca === "sombra") {
      for (const lado of [-14, 14]) carimbar(ar, "desce", x + lado, y - 34 + (passo % 6) * 2, 0xb98aff, 1 - (passo % 6) / 9);
    } else if (marca === "luz") carimbar(ar, "mira", x, y - 22, passo % 4 < 2 ? 0xffffff : OURO, 0.95, 2);
  }
}

/** Habilidades que têm desenho no próprio lugar em que caem. */
export const caiDoCeu = (nome: NomeDeHabilidade) => habilidade(nome).alcance.tipo === "alvo";
export const TEM_DESENHO = Object.keys(GOLPES) as NomeDeHabilidade[];
export { anel, risco, lua };
