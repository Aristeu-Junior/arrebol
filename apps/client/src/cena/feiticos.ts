import { type Elemento, habilidade, type NomeDeHabilidade, type NOVAS, type Ponto, rumo, sorteio } from "@arrebol/shared";
import { carimbar, carimbarComBorda } from "../arte/carimbos.ts";
import {
  angulo, asa, coluna, cristal, elos, espadaDeLuz, fatia, fio, foice, type G, olhao, onda, peito, PEITO, polar, poligono, rachadura, rapido, relampago, serpente, some, TAU,
} from "./formasDeLuz.ts";
import type { Cena, Gesto, Palco } from "./golpes.ts";
import { FUMO, type Jorro, MUSICA, POEIRA, RAMPA, type Rampa, SANGUE } from "./Particulas.ts";

/**
 * O desenho das sessenta habilidades do floco. Cada uma tem o instante do golpe e, conforme o tipo,
 * o que cai, o que voa ou o que fica no chão. Tudo aqui é só aparência.
 */
type Nova = keyof typeof NOVAS;
interface Feitico {
  gesto: (cena: Cena) => Gesto;
  /** Enquanto cai, de 0 a 1. */
  queda?: (p: Palco, onde: Ponto, raio: number, parte: number) => void;
  impacto?: (onde: Ponto, raio: number) => Gesto;
  tiro?: (p: Palco, onde: Ponto, para: Ponto, agora: number, andado: number) => void;
  /** `falta` vai de 1 a 0. */
  campo?: (p: Palco, onde: Ponto, raio: number, falta: number, agora: number) => void;
}

const gesto = (dura: number, desenhar: Gesto["desenhar"]): Gesto => ({ dura, desenhar });
const BRANCO = 0xffffff;
const NOITE = 0x17112b;

/** Faz uma coisa só na primeira vez que a hora dela passa. */
function agenda() {
  const feitas = new Set<number>();
  return (t: number, quando: number, fazer: () => void) => {
    if (t < quando || feitas.has(quando)) return;
    feitas.add(quando);
    fazer();
  };
}
const linhaReta = (de: Ponto, a: number, longe: number, n: number) => Array.from({ length: n }, (_, i) => polar(de, a, (longe * (i + 0.5)) / n));
const explosao = (p: Palco, onde: Ponto, raio: number, cores: Rampa, quantas = 34, mais: Partial<Jorro> = {}) => {
  p.p.clarao(onde, raio * 1.3, cores[2] ?? BRANCO, 260);
  p.p.soltar({ ...onde, quantas, cores, vel: [raio * 1.2, raio * 4.2], freio: 4.5, vida: [260, 720], tamanho: [5, 1], luz: true, ...mais });
};
const poeira = (p: Palco, onde: Ponto, raio: number, quantas = 14) =>
  p.p.soltar({ ...onde, quantas, cores: POEIRA, vel: [30, raio * 1.6], freio: 4, gravidade: -20, vida: [380, 900], tamanho: [6, 2], raio: raio * 0.3, chao: true, alfa: 0.8 });
const destrocos = (p: Palco, onde: Ponto, cores: Rampa, quantas = 14, forca = 190) =>
  p.p.soltar({ ...onde, quantas, cores, vel: [forca * 0.4, forca], rumo: -Math.PI / 2, abre: 2.4, gravidade: 520, freio: 0.4, vida: [420, 860], tamanho: [5, 3], raio: 12 });
/** Junta energia antes do golpe. */
const juntar = (p: Palco, onde: () => Ponto, cores: Rampa, quantas = 2, raio = 60) =>
  p.p.soltar({ ...onde(), quantas, cores, raio, borda: true, achata: 1, vel: [0, 0], para: onde, vida: [220, 420], tamanho: [2, 4], luz: true });
const mancha = (g: G, { x, y }: Ponto, raio: number, cor: number, alfa: number) => {
  if (alfa > 0.02) g.fillStyle(cor, alfa).fillEllipse(Math.round(x), Math.round(y), raio * 2, raio * 1.5);
};
const roda = (g: G, onde: Ponto, raio: number, cor: number, alfa: number, giro: number, n = 12, tamanho = 4) => {
  for (let i = 0; i < n; i++) {
    const { x, y } = polar(onde, giro + (i / n) * TAU, raio);
    if (alfa > 0.02) g.fillStyle(cor, alfa).fillRect(Math.round(x - tamanho / 2), Math.round(y - tamanho / 2), tamanho, tamanho);
  }
};
/** Círculo de magia: dois anéis, uma estrela dentro e letras rodando. */
const selo = (g: G, onde: Ponto, raio: number, cor: number, alfa: number, giro: number, pontas = 6) => {
  if (alfa <= 0.02) return;
  g.lineStyle(2, cor, alfa).strokeCircle(Math.round(onde.x), Math.round(onde.y), Math.round(raio));
  g.lineStyle(1, cor, alfa * 0.8).strokeCircle(Math.round(onde.x), Math.round(onde.y), Math.round(raio * 0.82));
  const passo = pontas % 2 ? Math.floor(pontas / 2) : 2;
  for (let i = 0; i < pontas; i++) {
    const [a, b] = [polar(onde, giro + (i / pontas) * TAU, raio * 0.8), polar(onde, giro + ((i + passo) / pontas) * TAU, raio * 0.8)];
    g.lineBetween(Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y));
  }
  roda(g, onde, raio * 0.91, cor, alfa, -giro, pontas * 3, 2);
};
const chuvisco = (p: Palco, onde: Ponto, raio: number, cores: Rampa, figura: Jorro["figura"] = "ponto", sobe = 40) =>
  p.p.soltar({ ...onde, quantas: 1, figura, cores, raio, vel: [sobe * 0.5, sobe], rumo: -Math.PI / 2, abre: 0.6, vida: [500, 1000], freio: 0.6, tamanho: [3, 1], luz: figura === "ponto" });
const rastroDe = (p: Palco, onde: Ponto, cores: Rampa, figura: Jorro["figura"] = "ponto", quantas = 2, tamanho: readonly [number, number] = [5, 1]) =>
  p.p.soltar({ ...onde, quantas, figura, cores, raio: 5, vel: [4, 34], vida: [220, 520], tamanho, luz: true });
const disparo = (cores: Rampa, extra?: (p: Palco, boca: Ponto, a: number, t: number) => void) => ({ aqui, mira }: Cena): Gesto => {
  const [a, uma] = [angulo(mira), agenda()];
  const boca = polar(peito(aqui), a, 20);
  return gesto(300, (p, t) => {
    uma(t, 0, () => explosao(p, boca, 26, cores, 14, { rumo: a, abre: 1.6 }));
    onda(p.luz, boca, 8 + 22 * rapido(t), 5 * (1 - t) + 1, cores[2] ?? BRANCO, some(t, 0.2));
    extra?.(p, boca, a, t);
  });
};
/** O gesto de quem chama algo do céu: um selo nos pés e luz subindo pelas mãos. */
const invocar = (cores: Rampa, pontas: number) => ({ segue }: Cena): Gesto => {
  const uma = agenda();
  return gesto(520, (p, t) => {
    const eu = segue();
    selo(p.chao, eu, 34 * rapido(t * 2), cores[2] ?? BRANCO, some(t, 0.5), t * 2, pontas);
    uma(t, 0, () => p.p.soltar({ x: eu.x, y: eu.y - 30, quantas: 18, cores, vel: [60, 220], rumo: -Math.PI / 2, abre: 0.7, vida: [300, 700], tamanho: [4, 1], luz: true, raio: 10 }));
    uma(t, 0.05, () => p.p.clarao({ x: eu.x, y: eu.y - 30 }, 34, cores[2] ?? BRANCO, 300));
  });
};

const F = RAMPA.fogo;
const N = RAMPA.natureza;
const O = RAMPA.sombra;
const L = RAMPA.luz;
const E = RAMPA.gelo;
const R = RAMPA.raio;
const A = RAMPA.fisico;

export const FEITICOS: Readonly<Record<Nova, Feitico>> = {
  // ================================================================ Guardião
  bastiao: {
    gesto: ({ segue }) => {
      const uma = agenda();
      return gesto(900, (p, t) => {
        const eu = segue();
        uma(t, 0, () => explosao(p, peito(eu), 60, [BRANCO, 0xdfe8ff, 0x8fb4ff, 0x3a54a8], 26));
        onda(p.luz, eu, 170 * rapido(t * 1.4), 16 * (1 - t), 0x8fb4ff, some(t, 0.3) * 0.7, 0.8);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + t * 3.4;
          const { x, y } = polar({ x: eu.x, y: eu.y - 22 }, a, 20 + 34 * rapido(t * 2), 0.5);
          carimbarComBorda(Math.sin(a) < 0 ? p.chao : p.ar, "escudo", x, y, 0x3a62c8, some(t, 0.75), 3, 0xdff0ff);
        }
      });
    },
  },
  "corrente-de-ferro": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(460, (p, t) => {
        const vai = t < 0.4 ? rapido(t / 0.4) : 1 - rapido((t - 0.4) / 0.6) * 0.8;
        for (const volta of [-0.3, 0, 0.3]) {
          const [de, ate] = [polar(peito(aqui), a, 12), polar(peito(aqui), a + volta, 14 + 156 * vai)];
          elos(p.ar, de, ate, 0x6a7088, 0xc8cee0, some(t, 0.8), 6);
          // O gancho na ponta.
          fio(p.ar, ate, polar(ate, a + volta + 2.5, 14), 4, 0xe8edff, some(t, 0.8));
          fio(p.ar, ate, polar(ate, a + volta - 2.5, 14), 4, 0xe8edff, some(t, 0.8));
        }
        uma(t, 0.4, () => {
          for (const volta of [-0.3, 0, 0.3]) p.p.soltar({ ...polar(peito(aqui), a + volta, 160), quantas: 8, cores: F, vel: [40, 200], vida: [180, 420], gravidade: 300, luz: true, tamanho: [3, 1] });
        });
      });
    },
  },
  cidadela: {
    gesto: invocar([BRANCO, 0xdfe8ff, 0x8fb4ff, 0x3a54a8], 4),
    campo: (p, onde, raio, falta, agora) => {
      const [sobe, cai] = [rapido((1 - falta) * 14), Math.min(1, falta * 12)];
      const alto = 74 * sobe * cai;
      mancha(p.chao, onde, raio, 0x5a78c8, 0.16 * cai);
      selo(p.chao, onde, raio, 0x8fb4ff, 0.7 * cai, agora / 5000, 8);
      for (let i = 0; i < 4; i++) {
        const { x, y } = polar(onde, Math.PI / 4 + (i / 4) * TAU, raio * 0.86, 0.78);
        const [px, py] = [Math.round(x), Math.round(y)];
        const g = y < onde.y ? p.chao : p.ar;
        g.fillStyle(NOITE, 0.35 * cai).fillEllipse(px + 8, py, 44, 16);
        g.fillStyle(0x3f4a70, 1).fillRect(px - 15, py - alto, 30, alto);
        g.fillStyle(0x6a78a8, 1).fillRect(px - 15, py - alto, 19, alto);
        g.fillStyle(0x8f9ccc, 1).fillRect(px - 15, py - alto, 6, alto);
        for (let f = 8; f < alto; f += 11) g.fillStyle(0x3a4468, 0.9).fillRect(px - 15, py - f, 30, 1);
        for (const d of [-17, -5, 7]) g.fillStyle(0x7a88ba, 1).fillRect(px + d, py - alto - 8, 9, 9);
        g.fillStyle(0xffd84a, 1).fillRect(px - 3, py - alto * 0.62, 6, 9);
        if (sobe < 0.95 && Math.random() < 0.5) poeira(p, { x: px, y: py }, 24, 2);
      }
      if (Math.random() < 0.25) chuvisco(p, onde, raio * 0.8, [BRANCO, 0xbfd4ff, 0x8fb4ff], "escudo", 26);
    },
  },
  bigorna: {
    gesto: invocar(F, 5),
    queda: (p, { x, y }, raio, parte) => {
      const alto = 260 * (1 - parte ** 2.4);
      mancha(p.chao, { x, y }, raio * (0.3 + 0.5 * parte), NOITE, 0.2 + 0.3 * parte);
      const [bx, by] = [Math.round(x), Math.round(y - alto)];
      rastroDe(p, { x: bx, y: by - 40 }, F, "ponto", 2, [6, 1]);
      p.luz.fillStyle(0xff6a2a, 0.25).fillEllipse(bx, by - 18, 76, 60);
      p.ar.fillStyle(NOITE, 1).fillRect(bx - 31, by - 39, 62, 19).fillRect(bx - 12, by - 22, 24, 14).fillRect(bx - 21, by - 11, 42, 12);
      p.ar.fillStyle(0x5a2a30, 1).fillRect(bx - 29, by - 37, 58, 15).fillRect(bx - 10, by - 22, 20, 14).fillRect(bx - 19, by - 9, 38, 8);
      p.ar.fillStyle(0xff8a3c, 1).fillRect(bx - 29, by - 37, 58, 5).fillRect(bx - 19, by - 9, 38, 3);
      p.ar.fillStyle(0xfff3a8, 1).fillRect(bx - 25, by - 37, 30, 2);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(700, (p, t) => {
        uma(t, 0, () => {
          explosao(p, onde, raio, F, 40);
          destrocos(p, onde, F, 18, 240);
          poeira(p, onde, raio * 1.4, 16);
        });
        for (let i = 0; i < 6; i++) rachadura(p.chao, onde, (i / 6) * TAU + 0.3, raio * 1.3 * rapido(t * 2), 5, 0x1c0f18, 0xff7a2a, some(t, 0.5), i + 3);
        onda(p.luz, onde, raio * 1.7 * rapido(t), 14 * (1 - t), 0xffb13c, some(t, 0.15), 0.75);
        const [bx, by] = [Math.round(onde.x), Math.round(onde.y)];
        const alfa = some(t, 0.7);
        p.ar.fillStyle(0x3a2430, alfa).fillRect(bx - 29, by - 33, 58, 15).fillRect(bx - 10, by - 18, 20, 12).fillRect(bx - 19, by - 6, 38, 8);
        p.ar.fillStyle(0xff8a3c, alfa * (1 - t)).fillRect(bx - 29, by - 33, 58, 6);
      });
    },
  },
  fenda: {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      const lugares = linhaReta(aqui, a, 210, 7);
      return gesto(1150, (p, t) => {
        rachadura(p.chao, polar(aqui, a, 12), a, 204 * rapido(t * 4), 13, 0x140a14, t % 0.31 < 0.12 ? 0xfff3a8 : 0xff6a2a, some(t, 0.75), 5);
        // Três explosões, uma a cada batida do servidor.
        for (const vez of [0, 0.31, 0.61]) {
          lugares.forEach((l, i) => uma(t, vez + i * 0.012, () => {
            explosao(p, l, 34, F, 8, { rumo: -Math.PI / 2, abre: 1.5, vel: [60, 260] });
            destrocos(p, l, [0xb08a68, 0x7a5a48, 0x4a3438], 4, 210);
          }));
          const meu = fatia(t, vez, vez + 0.24);
          if (meu > 0 && meu < 1) lugares.forEach((l, i) => cristal(p.ar, l.x + (i % 2 ? 7 : -7), l.y, (30 + (i % 3) * 9) * Math.sin(Math.min(1, meu * 1.3) * Math.PI * 0.75), 18, i % 2 ? 6 : -6, [0x4a3438, 0x8a6650, 0xd9b08a]));
        }
      });
    },
  },
  cataclismo: {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1300, (p, t) => {
        const eu = segue();
        for (const [k, vez] of [0, 0.385].entries()) {
          uma(t, vez, () => {
            explosao(p, aqui, 136, F, 60);
            destrocos(p, aqui, [0xd9b08a, 0x8a6650, 0x4a3438], 30, 330);
            poeira(p, aqui, 150, 26);
          });
          const meu = fatia(t, vez, vez + 0.5);
          if (meu > 0 && meu < 1) {
            onda(p.luz, aqui, 150 * rapido(meu), 26 * (1 - meu), k ? 0xff6a2a : 0xffe0a0, some(meu, 0.1), 0.8);
            onda(p.chao, aqui, 138 * rapido(meu * 0.8), 9, 0xffb13c, some(meu, 0.4), 0.8);
          }
        }
        for (let i = 0; i < 11; i++) rachadura(p.chao, aqui, (i / 11) * TAU, 136 * rapido(t * 3), 8, 0x140a14, 0xff7a2a, some(t, 0.7), i + 21);
        // Lascas de pedra se erguem em roda.
        for (let i = 0; i < 12; i++) {
          const { x, y } = polar(aqui, (i / 12) * TAU + 0.2, 92 + (i % 3) * 16, 0.8);
          const alto = (34 + (i % 4) * 10) * rapido(t * 5 - (i % 3) * 0.2) * (1 - fatia(t, 0.75, 1));
          cristal(y < aqui.y ? p.chao : p.ar, x, y, alto, 24, (x - aqui.x) * 0.16, [0x3a2a34, 0x7a5a50, 0xc79a78]);
        }
        if (t < 0.2) coluna(p.luz, eu, 60 * (1 - t * 5), 0xff8a3c, 0xfff3a8, 1 - t * 4);
      });
    },
  },
  "lanca-do-juramento": {
    gesto: disparo(L, (p, boca, a, t) => foice(p.luz, polar(boca, a, -14), 38, a, 1.8, 8 * (1 - t), 0xffd84a, some(t, 0.2))),
    tiro: (p, onde, para, agora) => {
      const a = angulo(para);
      const [ponta, cauda] = [polar(onde, a, 26), polar(onde, a, -46)];
      fio(p.luz, polar(cauda, a, -44), ponta, 13, 0xffb03c, 0.5);
      fio(p.ar, cauda, polar(onde, a, 8), 3, 0xb8862e, 1);
      poligono(p.ar, 0xffd84a, 1, [[ponta.x, ponta.y], [polar(onde, a + 0.5, 12).x, polar(onde, a + 0.5, 12).y], [polar(onde, a, -2).x, polar(onde, a, -2).y], [polar(onde, a - 0.5, 12).x, polar(onde, a - 0.5, 12).y]]);
      fio(p.ar, onde, ponta, 3, BRANCO, 1);
      foice(p.luz, polar(onde, a, -6), 26, a, 1.4 + 0.3 * Math.sin(agora / 40), 5, 0xfff3a8, 0.8);
      rastroDe(p, cauda, L, "ponto", 3);
    },
  },
  "sangue-de-ferro": {
    gesto: ({ segue }) => {
      const uma = agenda();
      return gesto(820, (p, t) => {
        const eu = segue();
        uma(t, 0, () => p.p.soltar({ x: eu.x, y: eu.y - 22, quantas: 34, figura: "gota", cores: SANGUE, raio: 70, borda: true, achata: 1, vel: [0, 0], para: () => peito(segue()), vida: [260, 520], tamanho: [2, 1] }));
        uma(t, 0.45, () => explosao(p, peito(eu), 44, [BRANCO, 0xffc0c8, 0xd0d4e8, 0x6a6f9a], 26));
        // Placas de ferro se fecham em volta do peito.
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.3;
          const { x, y } = polar({ x: eu.x, y: eu.y - 24 }, a, 54 - 36 * rapido(t * 2), 0.85);
          const g = Math.sin(a) < 0 ? p.chao : p.ar;
          g.fillStyle(NOITE, some(t, 0.7)).fillRect(Math.round(x) - 7, Math.round(y) - 7, 14, 15);
          g.fillStyle(i % 2 ? 0x8a2438 : 0x7a809a, some(t, 0.7)).fillRect(Math.round(x) - 6, Math.round(y) - 6, 12, 13);
          g.fillStyle(i % 2 ? 0xff6a7a : 0xdfe4f4, some(t, 0.7)).fillRect(Math.round(x) - 6, Math.round(y) - 6, 12, 3);
        }
        onda(p.luz, peito(eu), 26 + 34 * rapido(fatia(t, 0.45, 1)), 6 * (1 - t), 0xff3b52, t > 0.45 ? some(t, 0.6) : 0);
      });
    },
  },
  "ira-dos-caidos": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1050, (p, t) => {
        const eu = segue();
        uma(t, 0, () => explosao(p, peito(eu), 90, SANGUE, 36));
        uma(t, 0.38, () => explosao(p, peito(aqui), 118, L, 36));
        const giro = t * 9;
        for (let i = 0; i < 8; i++) {
          const a = giro + (i / 8) * TAU;
          const longe = 30 + 82 * rapido(t * 1.8);
          const [de, ate] = [polar(peito(eu), a, longe - 26, 0.75), polar(peito(eu), a + 0.16, longe + 24, 0.75)];
          const g = Math.sin(a) < 0 ? p.chao : p.ar;
          fio(g, de, ate, 7, i % 2 ? 0xff5a6e : 0xffe08a, some(t, 0.7));
          fio(g, polar(peito(eu), a, longe - 20, 0.75), ate, 3, BRANCO, some(t, 0.7));
          foice(p.luz, peito(eu), longe, a - 0.35, 0.7, 10, i % 2 ? 0xb01030 : 0xc77a1e, some(t, 0.5) * 0.7);
        }
        mancha(p.chao, aqui, 118 * rapido(t * 2), 0x5a0a20, some(t, 0.4) * 0.4);
      });
    },
  },
  colosso: {
    gesto: ({ aqui }) => {
      const uma = agenda();
      const ouro: Rampa = [BRANCO, 0xffe8b0, 0xe6a84a, 0x9a5a28, 0x4a2a1a];
      return gesto(1500, (p, t) => {
        const desce = Math.min(1, t * 5) ** 2;
        // Um punho de bronze do tamanho de uma casa.
        const [x, y] = [Math.round(aqui.x), Math.round(aqui.y + 6 - 300 * (1 - desce))];
        const alfa = some(t, 0.72);
        mancha(p.chao, aqui, 160 * rapido(t * 3), 0x1c0f18, 0.5 * some(t, 0.6));
        for (const [cor, e] of [[NOITE, 3], [0x8a5028, 0]] as const) {
          p.ar.fillStyle(cor, alfa).fillRect(x - 40 - e, y - 88 - e, 80 + e * 2, 62 + e * 2).fillRect(x - 27 - e, y - 300, 54 + e * 2, 216);
        }
        p.ar.fillStyle(0xe6a84a, alfa).fillRect(x - 40, y - 88, 24, 62).fillRect(x - 27, y - 300, 16, 212);
        p.ar.fillStyle(0xffe8b0, alfa).fillRect(x - 40, y - 88, 80, 5).fillRect(x - 40, y - 88, 6, 62);
        for (const d of [-20, 0, 20]) p.ar.fillStyle(0x4a2a1a, alfa).fillRect(x + d - 1, y - 60, 3, 34);
        p.ar.fillStyle(0x4a2a1a, alfa).fillRect(x - 27, y - 108, 54, 5).fillRect(x - 27, y - 122, 54, 3);
        uma(t, 0.2, () => {
          explosao(p, aqui, 160, F, 90);
          destrocos(p, aqui, ouro, 40, 380);
          poeira(p, aqui, 190, 36);
          p.p.clarao(aqui, 160, 0xffb13c, 420);
        });
        const meu = fatia(t, 0.2, 0.9);
        for (const [atraso, cor] of [[0, 0xfff3a8], [0.12, 0xff8a3c], [0.24, 0xe6a84a]] as const) {
          const u = fatia(meu, atraso, 1);
          if (u > 0) onda(p.luz, aqui, 190 * rapido(u), 24 * (1 - u), cor, some(u, 0.1), 0.8);
        }
        if (t > 0.2) for (let i = 0; i < 13; i++) rachadura(p.chao, aqui, (i / 13) * TAU + 0.1, 160 * rapido(meu * 3), 9, 0x140a14, 0xffb13c, some(t, 0.75), i + 51);
      });
    },
  },

  // ================================================================ Lâmina
  "beijo-da-vibora": {
    gesto: ({ aqui, de }) => {
      const uma = agenda();
      return gesto(560, (p, t) => {
        const longe = { x: aqui.x - de.x, y: aqui.y - de.y };
        serpente(p.ar, de, { x: aqui.x, y: aqui.y - 14 }, 9, t * 14, [0x2f6a2a, 0x9be86a], some(t, 0.45), 12);
        uma(t, 0, () => { for (let i = 0; i < 7; i++) p.p.soltar({ x: de.x + (longe.x * i) / 6, y: de.y + (longe.y * i) / 6 - 10, quantas: 5, figura: i % 2 ? "gota" : "ponto", cores: N, vel: [10, 60], vida: [300, 800], tamanho: [3, 1], gravidade: 60 }); });
        const a = Math.atan2(longe.y, longe.x);
        // Duas presas que se fecham na frente.
        for (const lado of [-1, 1]) fio(p.ar, polar(peito(aqui), a + lado * 0.9 * (1 - rapido(t * 3)), 40), polar(peito(aqui), a, 14), 5, 0xf0ffd0, some(t, 0.4));
      });
    },
  },
  "chuva-de-agulhas": {
    gesto: invocar(N, 3),
    queda: (p, { x, y }, raio, parte) => {
      const acaso = sorteio(Math.round(x * 7 + y));
      for (let i = 0; i < 7; i++) {
        const o = polar({ x, y }, acaso() * TAU, acaso() * raio * 0.8);
        const alto = 210 * (1 - fatia(parte, acaso() * 0.3, 1));
        fio(p.ar, { x: o.x + 9, y: o.y - alto - 34 }, { x: o.x, y: o.y - alto }, 2, i % 2 ? 0xe6ffb8 : 0x6ab84a, 1);
      }
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(420, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, N, 16, { rumo: -Math.PI / 2, abre: 2.2, gravidade: 260 }));
        for (let i = 0; i < 5; i++) fio(p.ar, polar(onde, i * 1.3, raio * 0.55), { x: polar(onde, i * 1.3, raio * 0.55).x + 6, y: polar(onde, i * 1.3, raio * 0.55).y - 22 }, 2, 0xd6ffb8, some(t, 0.5));
        mancha(p.chao, onde, raio * rapido(t * 2), 0x4c9a3a, some(t, 0.3) * 0.4);
      });
    },
  },
  hidra: {
    gesto: ({ segue }) => {
      const uma = agenda();
      return gesto(760, (p, t) => {
        const eu = segue();
        uma(t, 0, () => explosao(p, peito(eu), 60, N, 34));
        selo(p.chao, eu, 60 * rapido(t * 2), 0x9be86a, some(t, 0.5), -t * 3, 9);
        // Nove pescoços se erguem e apontam para fora.
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.1;
          const [de, ate] = [polar(eu, a, 8, 0.6), polar({ x: eu.x, y: eu.y - 34 * Math.sin(rapido(t) * Math.PI) }, a, 58 * rapido(t * 1.6), 0.7)];
          serpente(Math.sin(a) < 0 ? p.chao : p.ar, de, ate, 7, t * 9 + i, [0x1f5a2a, 0x7fd050], some(t, 0.55), 7);
        }
      });
    },
    tiro: (p, onde, para, agora, andado) => {
      const a = angulo(para);
      serpente(p.ar, polar(onde, a, -Math.min(46, andado)), onde, 8, agora / 45, [0x1f5a2a, 0x7fd050], 1, 6);
      const boca = 0.35 + 0.25 * Math.sin(agora / 60);
      for (const lado of [-1, 1]) fio(p.ar, onde, polar(onde, a + lado * boca, 17), 5, 0x9be86a, 1);
      for (const lado of [-3, 3]) p.ar.fillStyle(0xffe45e, 1).fillRect(Math.round(onde.x - Math.sin(a) * lado) - 1, Math.round(onde.y + Math.cos(a) * lado) - 2, 3, 3);
      rastroDe(p, onde, N, "gota", 1, [2, 1]);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(460, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, N, 20, { figura: "gota", tamanho: [2, 1], gravidade: 260 }));
        mancha(p.chao, onde, raio * rapido(t * 2), 0x3f7a2a, some(t, 0.3) * 0.5);
        onda(p.luz, onde, raio * rapido(t), 8 * (1 - t), 0x9be86a, some(t, 0.2));
      });
    },
  },
  "roda-rubra": {
    gesto: disparo(SANGUE),
    tiro: (p, onde, _para, agora) => {
      const giro = agora / 38;
      p.luz.fillStyle(0xb01030, 0.35).fillCircle(Math.round(onde.x), Math.round(onde.y), 30);
      for (let i = 0; i < 6; i++) {
        const a = giro + (i / 6) * TAU;
        foice(p.ar, polar(onde, a, 7), 19, a + 0.9, 1.6, 9, i % 2 ? 0xe8edff : 0xff3b52, 1);
      }
      onda(p.ar, onde, 9, 4, 0x4a0a1c, 1);
      p.ar.fillStyle(0xffc0c8, 1).fillCircle(Math.round(onde.x), Math.round(onde.y), 3);
      p.p.soltar({ ...onde, quantas: 2, cores: SANGUE, vel: [60, 170], vida: [160, 360], raio: 14, borda: true, tamanho: [3, 1], luz: true });
    },
  },
  "mil-cortes": {
    gesto: ({ aqui, mira }) => {
      const [a, uma, acaso] = [angulo(mira), agenda(), sorteio(77)];
      const cortes = Array.from({ length: 14 }, (_, i) => ({ quando: (i / 14) * 0.72, meio: polar(peito(aqui), a + (acaso() - 0.5) * 1.5, 34 + acaso() * 40), volta: acaso() * TAU, longo: 30 + acaso() * 30 }));
      return gesto(840, (p, t) => {
        for (const [i, { quando, meio, volta, longo }] of cortes.entries()) {
          const u = fatia(t, quando, quando + 0.2);
          if (u <= 0 || u >= 1) continue;
          uma(t, quando + 0.001, () => p.p.soltar({ ...meio, quantas: 6, cores: SANGUE, rumo: volta, abre: 0.6, vel: [80, 260], vida: [140, 340], luz: true, tamanho: [3, 1] }));
          fio(p.luz, polar(meio, volta, -longo), polar(meio, volta, longo * rapido(u * 2)), 7, 0xff3b52, some(u, 0.2) * 0.7);
          fio(p.ar, polar(meio, volta, -longo), polar(meio, volta, longo * rapido(u * 2)), i % 3 ? 2 : 4, BRANCO, some(u, 0.3));
        }
        uma(t, 0.8, () => explosao(p, polar(peito(aqui), a, 46), 70, SANGUE, 26));
      });
    },
  },
  "eclipse-de-sangue": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1200, (p, t) => {
        const eu = segue();
        mancha(p.chao, aqui, 128 * rapido(t * 2.5), 0x2a0418, some(t, 0.6) * 0.65);
        const lua = { x: aqui.x, y: aqui.y - 96 - 16 * rapido(t) };
        const abre = rapido(t * 4);
        p.luz.fillStyle(0xb01030, 0.3 * some(t, 0.6)).fillCircle(Math.round(lua.x), Math.round(lua.y), Math.round(58 * abre));
        p.ar.fillStyle(0xff3b52, some(t, 0.6)).fillCircle(Math.round(lua.x), Math.round(lua.y), Math.round(36 * abre));
        p.ar.fillStyle(0x1c0414, some(t, 0.6)).fillCircle(Math.round(lua.x + 5), Math.round(lua.y), Math.round(33 * abre));
        uma(t, 0, () => explosao(p, peito(aqui), 124, SANGUE, 60));
        // A vida de todos corre para dentro.
        if (t < 0.6) p.p.soltar({ ...aqui, quantas: 4, figura: "gota", cores: SANGUE, raio: 120, borda: true, vel: [0, 0], para: () => peito(segue()), vida: [340, 620], tamanho: [2, 1] });
        for (let i = 0; i < 5; i++) foice(p.luz, peito(eu), 118 * rapido(t * 1.6), t * 5 + (i / 5) * TAU, 1, 14 * (1 - t), 0xff3b52, some(t, 0.3));
      });
    },
  },
  "danca-das-sombras": {
    gesto: ({ aqui }) => {
      const uma = agenda();
      return gesto(520, (p, t) => {
        uma(t, 0, () => { explosao(p, peito(aqui), 60, O, 24); p.p.soltar({ ...aqui, quantas: 14, figura: "fumaca", cores: FUMO, vel: [20, 90], vida: [400, 900], tamanho: [3, 2] }); });
        onda(p.chao, aqui, 70 * rapido(t), 12 * (1 - t), 0x4a2a7a, some(t, 0.3), 0.7);
      });
    },
    tiro: (p, onde, para, agora, andado) => {
      const a = angulo(para);
      // Um vulto correndo, com a lâmina à frente.
      for (const [d, alfa] of [[30, 0.25], [16, 0.5], [0, 0.95]] as const) {
        if (d > andado) continue;
        const { x, y } = polar(onde, a, -d);
        const pulo = Math.abs(Math.sin(agora / 70 + d)) * 3;
        p.ar.fillStyle(0x2a1448, alfa).fillEllipse(Math.round(x), Math.round(y - 2 - pulo), 13, 24).fillCircle(Math.round(x), Math.round(y - 18 - pulo), 7);
        p.ar.fillStyle(0xe6d0ff, alfa).fillRect(Math.round(x + Math.cos(a) * 3) - 2, Math.round(y - 19 - pulo), 2, 2).fillRect(Math.round(x + Math.cos(a) * 3) + 2, Math.round(y - 19 - pulo), 2, 2);
      }
      fio(p.ar, polar(onde, a, 2), polar(onde, a + 0.3 * Math.sin(agora / 40), 28), 3, 0xe6d0ff, 1);
      rastroDe(p, onde, O, "fumaca", 1, [2, 1]);
    },
  },
  guilhotina: {
    gesto: invocar(O, 4),
    queda: (p, { x, y }, raio, parte) => {
      const topo = y - 190;
      const by = Math.round(topo + (190 - 10) * (parte < 0.55 ? 0 : fatia(parte, 0.55, 1) ** 3));
      const alfa = rapido(parte * 3);
      for (const lado of [-1, 1]) {
        p.ar.fillStyle(NOITE, alfa).fillRect(Math.round(x + lado * raio) - 4, Math.round(topo - 14), 8, 206);
        p.ar.fillStyle(0x5a3a7a, alfa).fillRect(Math.round(x + lado * raio) - 2, Math.round(topo - 14), 4, 206);
      }
      p.ar.fillStyle(0x5a3a7a, alfa).fillRect(Math.round(x - raio - 4), Math.round(topo - 18), raio * 2 + 8, 8);
      poligono(p.ar, 0x8a7ab8, alfa, [[x - raio + 3, by - 44], [x + raio - 3, by - 44], [x + raio - 3, by - 10], [x - raio + 3, by + 8]]);
      poligono(p.ar, 0xf0e8ff, alfa, [[x - raio + 3, by], [x + raio - 3, by - 18], [x + raio - 3, by - 10], [x - raio + 3, by + 8]]);
      if (parte < 0.55) p.p.soltar({ x, y, quantas: 1, cores: O, raio, vel: [10, 40], rumo: -Math.PI / 2, abre: 0.5, luz: true });
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(520, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio * 1.2, O, 34, { achata: 0.3 }); destrocos(p, onde, SANGUE, 14, 260); });
        fio(p.luz, { x: onde.x - raio * 2.4, y: onde.y }, { x: onde.x + raio * 2.4, y: onde.y }, 12 * (1 - t), 0xc79aff, some(t, 0.2));
        fio(p.ar, { x: onde.x - raio * 1.8, y: onde.y }, { x: onde.x + raio * 1.8, y: onde.y }, 4, BRANCO, some(t, 0.25));
        rachadura(p.chao, { x: onde.x - raio, y: onde.y }, 0, raio * 2, 5, 0x140a1c, 0x8a4ad0, some(t, 0.6), 3);
      });
    },
  },
  "meia-noite": {
    gesto: invocar(O, 5),
    campo: (p, onde, raio, falta, agora) => {
      const abre = rapido((1 - falta) * 8) * Math.min(1, falta * 10);
      const r = raio * abre;
      p.ar.fillStyle(0x0c0620, 0.46 * abre).fillCircle(Math.round(onde.x), Math.round(onde.y), Math.round(r));
      p.ar.fillStyle(0x1c0c3a, 0.3 * abre).fillCircle(Math.round(onde.x), Math.round(onde.y), Math.round(r * 0.72));
      onda(p.luz, onde, r, 5, 0x8a5ae0, 0.8 * abre);
      const acaso = sorteio(9);
      for (let i = 0; i < 24; i++) {
        const { x, y } = polar(onde, acaso() * TAU, Math.sqrt(acaso()) * r * 0.92);
        const pisca = Math.sin(agora / 260 + i * 2.1);
        if (pisca > -0.2) carimbar(p.luz, "brilho", x, y, 0xdfe0ff, pisca * abre, 1);
      }
      foice(p.ar, { x: onde.x, y: onde.y - r * 0.45 }, 15, Math.PI, 3.6, 13, 0xf4ecff, 0.95 * abre);
      // De vez em quando uma lâmina passa no escuro.
      const vez = Math.floor(agora / 260);
      const s = sorteio(vez);
      const [c, a] = [polar(onde, s() * TAU, s() * r * 0.6), s() * TAU];
      const u = (agora / 260) % 1;
      if (u < 0.5) fio(p.ar, polar(c, a, -34), polar(c, a, 34), 3 * (1 - u), 0xf0e8ff, abre * (1 - u * 2));
    },
  },
  "noite-sem-lua": {
    gesto: ({ aqui, segue }) => {
      const [uma, acaso] = [agenda(), sorteio(5)];
      const riscos = Array.from({ length: 22 }, () => ({ a: acaso() * TAU, d: acaso() * 110, v: acaso() * TAU, q: 0.1 + acaso() * 0.38 }));
      return gesto(1500, (p, t) => {
        const eu = segue();
        const escuro = t < 0.55 ? rapido(t * 6) : some(t, 0.55);
        p.ar.fillStyle(0x07031a, 0.82 * escuro).fillCircle(Math.round(aqui.x), Math.round(aqui.y - 8), 176);
        onda(p.luz, { x: aqui.x, y: aqui.y - 8 }, 176, 6, 0x8a5ae0, escuro);
        for (const { a, d, v, q } of riscos) {
          const u = fatia(t, q, q + 0.12);
          if (u <= 0 || u >= 1) continue;
          const c = polar(aqui, a, d);
          fio(p.luz, polar(c, v, -70), polar(c, v, 70), 6, 0x8a5ae0, 1 - u);
          fio(p.ar, polar(c, v, -70), polar(c, v, 70), 2.5, BRANCO, 1 - u);
        }
        uma(t, 0.55, () => { explosao(p, peito(eu), 168, O, 90); p.p.clarao(aqui, 168, 0xb98aff, 420); });
        const u = fatia(t, 0.55, 1);
        if (u > 0) for (const [k, cor] of [BRANCO, 0xc79aff, 0x6a3ab0].entries()) onda(p.luz, aqui, 190 * rapido(u * (1 - k * 0.12)), 20 * (1 - u), cor, some(u, 0.1), 0.85);
      });
    },
  },

  // ================================================================ Caçador
  enxame: {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(700, (p, t) => {
        uma(t, 0, () => p.p.soltar({ ...polar(peito(aqui), a, 18), quantas: 40, figura: "ponto", cores: [0xfff3a8, 0xffd24a, 0x3a2413, 0xffd24a, 0x3a2413], rumo: a, abre: 1, vel: [120, 380], freio: 1.6, vida: [400, 900], tamanho: [3, 2], espera: 160 }));
        for (let i = 0; i < 6; i++) {
          const { x, y } = polar(peito(aqui), a + Math.sin(t * 20 + i * 2) * 0.35, 20 + 140 * t + i * 6);
          p.ar.fillStyle(0x3a2413, some(t, 0.5)).fillRect(Math.round(x) - 3, Math.round(y) - 2, 6, 4);
          p.ar.fillStyle(0xffd24a, some(t, 0.5)).fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 4);
          p.ar.fillStyle(BRANCO, 0.6 * some(t, 0.5)).fillRect(Math.round(x) - 2, Math.round(y) - 5, 3, 2);
        }
      });
    },
  },
  "jardim-de-espinhos": {
    gesto: invocar(N, 5),
    campo: (p, onde, raio, falta, agora) => {
      const [nasce, vive] = [(1 - falta) * 9, Math.min(1, falta * 9)];
      mancha(p.chao, onde, raio, 0x2f5a24, 0.35 * vive);
      const acaso = sorteio(23);
      for (let i = 0; i < 18; i++) {
        const o = polar(onde, acaso() * TAU, Math.sqrt(acaso()) * raio * 0.9, 0.85);
        const [alto, tombo] = [(22 + acaso() * 26) * rapido(nasce - acaso() * 0.6) * vive, (acaso() - 0.5) * 26 + Math.sin(agora / 380 + i) * 3];
        if (alto < 3) continue;
        const g = o.y < onde.y ? p.chao : p.ar;
        // Um ramo curvo com espinhos e, em alguns, uma rosa.
        for (let k = 0; k < 6; k++) {
          const u = k / 5;
          const [x, y] = [Math.round(o.x + tombo * u * u), Math.round(o.y - alto * u)];
          g.fillStyle(0x1f4a24, 1).fillRect(x - 3, y - 3, 6 - k * 0.6, 8);
          g.fillStyle(0x5aa03e, 1).fillRect(x - 2, y - 3, 3, 7);
          if (k % 2) g.fillStyle(0xe6ffb8, 1).fillRect(x + (i % 2 ? 3 : -6), y - 1, 3, 2);
        }
        if (i % 3 === 0) carimbar(g, "petala", o.x + tombo, o.y - alto - 3, 0xff5a8a, vive, 2, 0xffd0e0);
      }
      if (Math.random() < 0.3) chuvisco(p, onde, raio * 0.8, [0xffd0e0, 0xff5a8a, 0x8a2a5a], "petala", 34);
    },
  },
  "mae-serpente": {
    gesto: invocar(N, 6),
    queda: (p, onde, raio, parte) => {
      mancha(p.chao, onde, raio * rapido(parte), 0x1c1420, 0.6);
      onda(p.chao, onde, raio * rapido(parte), 5, 0x9be86a, 0.9, 0.75);
      if (Math.random() < 0.6) destrocos(p, onde, POEIRA, 1, 120);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(760, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, N, 26); destrocos(p, onde, POEIRA, 16, 260); });
        const sobe = Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.6;
        const [topo, tomba] = [{ x: onde.x + 16 * Math.sin(t * 5), y: onde.y - 104 * sobe }, some(t, 0.8)];
        mancha(p.chao, onde, raio * 0.8, 0x1c1420, 0.6 * tomba);
        serpente(p.ar, onde, topo, 15, t * 5, [0x1f5a2a, 0x7fd050], tomba, 13);
        // A cabeça, com capelo, olhos e língua.
        poligono(p.ar, 0x2f7a34, tomba, [[topo.x - 25, topo.y + 14], [topo.x - 15, topo.y - 12], [topo.x + 15, topo.y - 12], [topo.x + 25, topo.y + 14], [topo.x, topo.y + 30]]);
        poligono(p.ar, 0x9be86a, tomba, [[topo.x - 13, topo.y + 6], [topo.x - 10, topo.y - 14], [topo.x + 10, topo.y - 14], [topo.x + 13, topo.y + 6], [topo.x, topo.y + 16]]);
        for (const lado of [-6, 4]) p.ar.fillStyle(0xff3b52, tomba).fillRect(Math.round(topo.x + lado), Math.round(topo.y - 4), 3, 4);
        fio(p.ar, { x: topo.x, y: topo.y + 14 }, { x: topo.x + 5 * Math.sin(t * 40), y: topo.y + 28 }, 2, 0xff5a6e, tomba);
      });
    },
  },
  saraivada: {
    gesto: disparo(SANGUE, (p, boca, a, t) => { for (let i = -3; i <= 3; i++) fio(p.luz, boca, polar(boca, a + i * 0.09, 60 * rapido(t * 2)), 3, 0xff8a98, some(t, 0.1) * 0.8); }),
    tiro: (p, onde, para, agora) => {
      const a = angulo(para);
      fio(p.luz, polar(onde, a, -48), onde, 4, 0xff3b52, 0.6);
      fio(p.ar, polar(onde, a, -18), onde, 1.6, 0x5a2a20, 1);
      fio(p.ar, polar(onde, a, -6), polar(onde, a, 8), 4, 0xffe0e4, 1);
      if (Math.floor(agora / 40) % 2) rastroDe(p, onde, SANGUE, "ponto", 1, [3, 1]);
    },
  },
  "estaca-de-prata": {
    gesto: disparo([BRANCO, 0xf0f4ff, 0xc8d4f0, 0xffe88a, 0x8a94b8], (p, boca, a, t) => fio(p.luz, polar(boca, a, -10), polar(boca, a, 110 * rapido(t * 2)), 10 * (1 - t), 0xdfe8ff, some(t, 0.1))),
    tiro: (p, onde, para) => {
      const a = angulo(para);
      fio(p.luz, polar(onde, a, -110), polar(onde, a, 14), 10, 0xc8d4f0, 0.5);
      const [l, r] = [polar(onde, a + 2.6, 26), polar(onde, a - 2.6, 26)];
      poligono(p.ar, 0x8a94b8, 1, [[polar(onde, a, 20).x, polar(onde, a, 20).y], [l.x, l.y], [r.x, r.y]]);
      fio(p.ar, polar(onde, a, -26), polar(onde, a, 18), 4, BRANCO, 1);
      p.p.soltar({ ...polar(onde, a, -20), quantas: 3, figura: "brilho", cores: [BRANCO, 0xdfe8ff, 0x8a94b8], vel: [5, 40], vida: [240, 560], tamanho: [3, 1], luz: true, raio: 6 });
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(620, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio * 1.2, [BRANCO, 0xf0f4ff, 0xc8d4f0, 0x8a94b8], 40, { figura: "brilho", tamanho: [4, 1] }); });
        for (let i = 0; i < 4; i++) fio(p.luz, onde, polar(onde, (i / 4) * TAU, raio * 1.9 * rapido(t * 2)), 9 * (1 - t), 0xfff3d0, some(t, 0.2));
        onda(p.luz, onde, raio * 1.2 * rapido(t), 10 * (1 - t), 0xdfe8ff, some(t, 0.2), 0.8);
        for (let i = 0; i < 8; i++) fio(p.ar, polar(onde, (i / 8) * TAU + 0.2, raio * 0.4), polar(onde, (i / 8) * TAU + 0.2, raio * 1.1 * rapido(t * 2)), 3, 0xf0f4ff, some(t, 0.35));
      });
    },
  },
  "cacada-selvagem": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(680, (p, t) => {
        uma(t, 0, () => explosao(p, peito(aqui), 70, O, 34, { rumo: a, abre: 2 }));
        for (let i = 0; i < 3; i++) foice(p.luz, peito(aqui), 40 + 90 * rapido(t * 1.5 - i * 0.18), a, 1.5, 12 * (1 - t), 0x8ad0e8, some(t, 0.2) * 0.8);
        carimbarComBorda(p.ar, "caveira", aqui.x, aqui.y - 82 - 8 * t, 0x8ad0e8, some(t, 0.5), 3, 0xeaffff);
      });
    },
    tiro: (p, onde, para, agora, andado) => {
      // Lobo de névoa em plena corrida.
      const [a, lado] = [angulo(para), para.x < 0 ? -1 : 1];
      const passo = Math.sin(agora / 55 + onde.y);
      const { x, y } = onde;
      for (const [d, alfa] of [[20, 0.22], [10, 0.45], [0, 0.92]] as const) {
        if (d > andado) continue;
        const [bx, by] = [Math.round(x - Math.cos(a) * d), Math.round(y - Math.sin(a) * d + Math.abs(passo) * -3)];
        const g = d ? p.luz : p.ar;
        g.fillStyle(0x4a90b8, alfa).fillEllipse(bx, by, 30, 13);
        poligono(g, 0x8ad0e8, alfa, [[bx + lado * 8, by - 7], [bx + lado * 13, by - 17], [bx + lado * 17, by - 10], [bx + lado * 28, by - 4], [bx + lado * 14, by + 4]]);
        fio(g, { x: bx - lado * 12, y: by - 3 }, { x: bx - lado * 28, y: by - 9 + passo * 4 }, 4, 0x8ad0e8, alfa);
        for (const [px, f] of [[-10, passo], [-6, -passo], [8, -passo], [12, passo]] as const) fio(g, { x: bx + lado * px, y: by + 3 }, { x: bx + lado * (px + f * 9), y: by + 14 }, 2.5, 0x6ab0d0, alfa);
      }
      p.ar.fillStyle(0xffffff, 1).fillRect(Math.round(x + lado * 17), Math.round(y - 11), 2, 2);
      rastroDe(p, onde, [BRANCO, 0xbff0ff, 0x6ab0d0, 0x2a4a7a], "fumaca", 1, [2, 1]);
    },
  },
  arpao: {
    gesto: disparo(E),
    tiro: (p, onde, para, _agora, andado) => {
      const a = angulo(para);
      elos(p.ar, polar(onde, a, -Math.min(andado, 290)), polar(onde, a, -10), 0x3f6a98, 0x9fd0f0, 1, 4);
      fio(p.ar, polar(onde, a, -14), polar(onde, a, 22), 5, 0xdff6ff, 1);
      for (const lado of [-1, 1]) fio(p.ar, polar(onde, a, 14), polar(onde, a + lado * 2.4, 14), 4, 0x8fdcff, 1);
      rastroDe(p, onde, E, "floco", 1, [2, 1]);
    },
  },
  "campo-minado": {
    gesto: invocar(E, 6),
    queda: (p, { x, y }, _raio, parte) => {
      const u = fatia(parte, 0, 0.5);
      const alto = 90 * (1 - u) ** 2 + Math.abs(Math.sin(parte * 9)) * 7 * (1 - parte);
      const [bx, by] = [Math.round(x), Math.round(y - 8 - alto)];
      const pisca = Math.floor(parte * (6 + parte * 14)) % 2;
      p.chao.fillStyle(NOITE, 0.35).fillEllipse(bx, Math.round(y), 20, 9);
      for (let i = 0; i < 6; i++) fio(p.ar, { x: bx, y: by }, polar({ x: bx, y: by }, (i / 6) * TAU + 0.3, 14), 3, 0xdff6ff, 1);
      p.ar.fillStyle(NOITE, 1).fillCircle(bx, by, 10);
      p.ar.fillStyle(0x3f86d0, 1).fillCircle(bx, by, 8);
      p.ar.fillStyle(pisca ? BRANCO : 0x8fdcff, 1).fillCircle(bx, by, 4);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(620, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, E, 24, { figura: "cristal", tamanho: [2, 1], gravidade: 240 }); });
        for (let i = 0; i < 7; i++) {
          const o = polar(onde, (i / 7) * TAU, raio * 0.5, 0.7);
          cristal(o.y < onde.y ? p.chao : p.ar, o.x, o.y, (30 - (i % 3) * 5) * rapido(t * 5) * some(t, 0.7), 13, (o.x - onde.x) * 0.5, [0x2f5fb0, 0x8fdcff, 0xf0fcff], some(t, 0.7));
        }
        onda(p.luz, onde, raio * 1.2 * rapido(t), 9 * (1 - t), 0x8fdcff, some(t, 0.2), 0.8);
      });
    },
  },
  "inverno-subito": {
    gesto: ({ aqui }) => {
      const uma = agenda();
      return gesto(1300, (p, t) => {
        uma(t, 0, () => { explosao(p, peito(aqui), 134, E, 70); });
        mancha(p.chao, aqui, 134 * rapido(t * 2), 0xdff6ff, some(t, 0.5) * 0.55);
        for (let i = 0; i < 6; i++) {
          // Um floco gigante se desenha no chão.
          const a = (i / 6) * TAU + 0.26;
          const longe = 128 * rapido(t * 2.4);
          fio(p.chao, aqui, polar(aqui, a, longe), 4, 0x8fdcff, some(t, 0.6));
          for (const d of [0.45, 0.7]) for (const lado of [-1, 1]) fio(p.chao, polar(aqui, a, longe * d), polar(polar(aqui, a, longe * d), a + lado * 0.9, longe * 0.26), 3, 0xbfeaff, some(t, 0.6));
        }
        if (t < 0.7) p.p.soltar({ ...aqui, quantas: 5, figura: "floco", cores: E, raio: 128, vel: [10, 50], giro: 2.6, vida: [400, 900], tamanho: [2, 1], achata: 0.7 });
        for (let i = 0; i < 3; i++) foice(p.luz, aqui, 60 + i * 34, t * 7 + i * 2, 2.4, 10 * (1 - t), 0xdff6ff, some(t, 0.4) * 0.7);
      });
    },
  },
  "flechas-de-artemis": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(2300, (p, t) => {
        const eu = segue();
        // A lua cheia aparece atrás, com um arco esticado.
        const [m, alfa] = [{ x: eu.x, y: eu.y - 118 }, Math.min(1, t * 6) * some(t, 0.8)];
        p.luz.fillStyle(0x8a94d8, 0.3 * alfa).fillCircle(Math.round(m.x), Math.round(m.y), 62);
        p.ar.fillStyle(0xf4f0ff, alfa).fillCircle(Math.round(m.x), Math.round(m.y), 38);
        p.ar.fillStyle(0xcfd0f0, alfa).fillCircle(Math.round(m.x + 12), Math.round(m.y + 8), 8).fillCircle(Math.round(m.x - 14), Math.round(m.y - 6), 6);
        foice(p.ar, m, 52, -Math.PI / 2, 2.6, 7, 0xffe88a, alfa);
        uma(t, 0, () => explosao(p, peito(aqui), 60, [BRANCO, 0xe0e4ff, 0x9aa4f0, 0x3a3a8a], 34));
        if (t < 0.75) p.p.soltar({ ...m, quantas: 2, figura: "risco", cores: [BRANCO, 0xe0e4ff, 0xffe88a], rumo: -Math.PI / 2, abre: 0.9, vel: [300, 520], freio: 0, vida: [180, 380], tamanho: [5, 4], luz: true });
      });
    },
    queda: (p, { x, y }, raio, parte) => {
      const alto = 320 * (1 - parte);
      fio(p.luz, { x: x + 20 + alto * 0.12, y: y - alto - 90 }, { x, y: y - alto }, 7, 0x9aa4f0, 0.7);
      fio(p.ar, { x: x + 12 + alto * 0.12, y: y - alto - 52 }, { x, y: y - alto }, 2.5, BRANCO, 1);
      onda(p.chao, { x, y }, raio * (1.3 - 0.3 * parte), 2, 0xcfd0f0, 0.8 * parte, 0.75);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(480, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, [BRANCO, 0xe0e4ff, 0x9aa4f0, 0x3a3a8a], 18, { figura: "brilho", tamanho: [3, 1] }));
        coluna(p.luz, onde, 22 * (1 - t), 0x9aa4f0, BRANCO, some(t, 0.1), 130);
        onda(p.luz, onde, raio * rapido(t), 7 * (1 - t), 0xe0e4ff, some(t, 0.2), 0.75);
      });
    },
  },

  // ================================================================ Mago
  "serpente-de-fogo": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      const lugares = linhaReta(aqui, a, 230, 9);
      return gesto(900, (p, t) => {
        const cabeca = polar(peito(aqui), a, 230 * rapido(t * 1.9));
        const cauda = polar(peito(aqui), a, 230 * fatia(t, 0.35, 0.9));
        if (t < 0.92) {
          serpente(p.luz, cauda, cabeca, 17, t * 16, [0xb0281e, 0xff6a2a], some(t, 0.6) * 0.8, 17);
          serpente(p.ar, cauda, cabeca, 10, t * 16, [0xff8a3c, 0xfff3a8], some(t, 0.6), 17);
          rastroDe(p, cabeca, F, "chama", 2, [3, 1]);
        }
        for (const vez of [0, 0.44]) lugares.forEach((l, i) => uma(t, vez + i * 0.03, () => p.p.soltar({ ...l, quantas: 6, cores: F, rumo: -Math.PI / 2, abre: 1, vel: [40, 190], gravidade: -60, vida: [300, 700], raio: 14, tamanho: [6, 1], luz: true })));
      });
    },
  },
  "anel-de-brasas": {
    gesto: ({ aqui }) => { const uma = agenda(); return gesto(500, (p, t) => { uma(t, 0, () => explosao(p, aqui, 88, F, 40)); onda(p.luz, aqui, 88 * rapido(t), 14 * (1 - t), 0xffb13c, some(t, 0.3), 0.85); }); },
    campo: (p, onde, raio, falta, agora) => {
      const vive = Math.min(1, falta * 8) * rapido((1 - falta) * 12);
      onda(p.chao, onde, raio, 13, 0x5a1a14, 0.7 * vive, 0.85);
      onda(p.chao, onde, raio - 3, 6, 0xff6a2a, 0.9 * vive, 0.85);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + agora / 2600;
        const { x, y } = polar(onde, a, raio - 6, 0.85);
        const alto = (17 + 9 * Math.sin(agora / 90 + i * 2.7)) * vive;
        const g = Math.sin(a) < 0 ? p.chao : p.ar;
        poligono(g, 0xff6a2a, 0.95, [[x - 7, y], [x - 3, y - alto * 0.6], [x + 1, y - alto], [x + 5, y - alto * 0.5], [x + 7, y]]);
        poligono(g, 0xfff3a8, 0.95, [[x - 3, y], [x, y - alto * 0.55], [x + 3, y]]);
      }
      p.p.soltar({ ...onde, quantas: 2, cores: F, raio: raio - 6, borda: true, achata: 0.85, rumo: -Math.PI / 2, abre: 0.6, vel: [30, 110], vida: [300, 800], tamanho: [4, 1], luz: true });
    },
  },
  "sol-caido": {
    gesto: invocar(F, 8),
    queda: (p, { x, y }, raio, parte) => {
      const [alto, r] = [250 * (1 - parte ** 1.7), 26 + 22 * parte];
      const s = { x: Math.round(x), y: Math.round(y - alto - 10) };
      mancha(p.chao, { x, y }, raio * parte, 0xff8a3c, 0.35 * parte);
      onda(p.chao, { x, y }, raio * (1.25 - 0.25 * parte), 5, 0xffd84a, 0.9, 0.85);
      p.luz.fillStyle(0xff6a2a, 0.25).fillCircle(s.x, s.y, Math.round(r * 2.1));
      const giro = parte * 5;
      for (let i = 0; i < 12; i++) fio(p.luz, s, polar(s, giro + (i / 12) * TAU, r * (i % 2 ? 1.6 : 2.05)), r * 0.2, i % 2 ? 0xffd84a : 0xff8a3c, 0.8);
      for (const [cor, e] of [[0xd2401e, 1], [0xff8a3c, 0.86], [0xffd84a, 0.68], [0xfffbe0, 0.42]] as const) p.ar.fillStyle(cor, 1).fillCircle(s.x, s.y, Math.round(r * e));
      p.p.soltar({ ...s, quantas: 3, cores: F, raio: r, vel: [20, 120], vida: [260, 700], gravidade: -60, tamanho: [6, 1], luz: true });
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(1150, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, F, 110); destrocos(p, onde, F, 34, 360); p.p.clarao(onde, 160, 0xffd84a, 460); });
        uma(t, 0.15, () => p.p.soltar({ ...onde, quantas: 26, figura: "fumaca", cores: [0xff8a3c, 0x8a3a2a, ...FUMO], raio: raio * 0.7, vel: [20, 90], rumo: -Math.PI / 2, abre: 1.4, vida: [700, 1500], tamanho: [3, 3], freio: 1 }));
        for (const [e, cor, ate] of [[1.1, 0xb0281e, 0.5], [0.9, 0xff6a2a, 0.42], [0.66, 0xffd84a, 0.34], [0.4, 0xffffff, 0.24]] as const) if (t < ate) p.ar.fillStyle(cor, 1 - t / ate).fillCircle(Math.round(onde.x), Math.round(onde.y - 10), Math.round(raio * e * (0.4 + 0.65 * rapido(t * 2.4))));
        for (const k of [0, 0.1, 0.2]) { const u = fatia(t, k, 0.8 + k); if (u > 0 && u < 1) onda(p.luz, onde, raio * 1.6 * rapido(u), 18 * (1 - u), 0xffb13c, some(u, 0.1), 0.85); }
        for (let i = 0; i < 9; i++) rachadura(p.chao, onde, (i / 9) * TAU, raio * rapido(t * 4), 7, 0x140a14, 0xff6a2a, some(t, 0.6), i + 81);
      });
    },
  },
  "espinhos-de-gelo": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      const lugares = linhaReta(aqui, a, 220, 10);
      return gesto(900, (p, t) => {
        lugares.forEach((l, i) => {
          const u = fatia(t, i * 0.035, i * 0.035 + 0.16);
          uma(t, i * 0.035 + 0.001, () => p.p.soltar({ ...l, quantas: 5, figura: "cristal", cores: E, rumo: -Math.PI / 2, abre: 1.6, vel: [60, 200], gravidade: 420, vida: [300, 600], tamanho: [2, 1] }));
          const [alto, alfa] = [(34 + i * 4) * rapido(u), some(t, 0.7)];
          for (const [dx, e] of [[-12, 0.6], [11, 0.7], [0, 1]] as const) cristal(p.ar, l.x - Math.sin(a) * dx, l.y + Math.cos(a) * dx, alto * e, 15 * e + 3, dx * 0.6 + Math.cos(a) * 12, [0x2f5fb0, 0x7fc8f4, 0xf0fcff], alfa);
        });
        fio(p.luz, aqui, polar(aqui, a, 230 * rapido(t * 2)), 16 * (1 - t), 0x4fa0e8, some(t, 0.2) * 0.6);
      });
    },
  },
  "prisao-de-cristal": {
    gesto: invocar(E, 6),
    queda: (p, onde, raio, parte) => {
      selo(p.chao, onde, raio, 0x8fdcff, 0.4 + 0.6 * parte, parte * 3, 6);
      for (let i = 0; i < 6; i++) carimbar(p.ar, "cristal", polar(onde, parte * 3 + (i / 6) * TAU, raio * (1.4 - 0.7 * parte), 0.7).x, polar(onde, parte * 3 + (i / 6) * TAU, raio * (1.4 - 0.7 * parte), 0.7).y - 14, 0x8fdcff, 0.9, 2);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(1000, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, E, 26));
        const alfa = t < 0.62 ? 0.72 : 0;
        const nasce = rapido(t * 6);
        // Um cristal enorme em volta de tudo, que depois se parte.
        for (const [dx, e] of [[-raio * 0.62, 0.62], [raio * 0.62, 0.7], [0, 1]] as const) cristal(p.ar, onde.x + dx, onde.y + 10 - Math.abs(dx) * 0.1, 96 * e * nasce, raio * 0.85 * e, dx * 0.16, [0x2f5fb0, 0x7fc8f4, 0xf0fcff], alfa);
        uma(t, 0.62, () => { p.p.soltar({ x: onde.x, y: onde.y - 34, quantas: 44, figura: "cristal", cores: E, vel: [70, 320], gravidade: 480, vida: [360, 800], tamanho: [3, 1], raio: 26, achata: 1.4, freio: 0.8 }); p.p.clarao(onde, 70, 0x8fdcff); });
        onda(p.luz, onde, raio * 1.4 * rapido(fatia(t, 0.62, 1)), 8, 0xdff6ff, t > 0.62 ? some(t, 0.7) : 0, 0.8);
      });
    },
  },
  "zero-absoluto": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1500, (p, t) => {
        const eu = segue();
        mancha(p.chao, aqui, 138 * rapido(t * 3), 0xbfeaff, some(t, 0.7) * 0.5);
        [0, 0.27, 0.54].forEach((vez, k) => {
          uma(t, vez, () => explosao(p, peito(aqui), 138, E, 40));
          const u = fatia(t, vez, vez + 0.3);
          if (u <= 0 || u >= 1) return;
          onda(p.luz, aqui, 146 * rapido(u), 22 * (1 - u), k === 2 ? BRANCO : 0x8fdcff, some(u, 0.15), 0.85);
          for (let i = 0; i < 10; i++) {
            const o = polar(aqui, (i / 10) * TAU + k * 0.3, 50 + k * 38, 0.8);
            cristal(o.y < aqui.y ? p.chao : p.ar, o.x, o.y, (32 + k * 10) * Math.sin(u * Math.PI) ** 0.5, 15, (o.x - aqui.x) * 0.22, [0x2f5fb0, 0x7fc8f4, 0xf0fcff], 1);
          }
        });
        selo(p.luz, eu, 40, 0xdff6ff, some(t, 0.7) * 0.8, -t * 4, 6);
        p.p.soltar({ ...eu, quantas: 2, figura: "floco", cores: E, raio: 130, giro: 1.6, vel: [-20, 10], vida: [300, 700], tamanho: [2, 1] });
      });
    },
  },
  "orbe-de-raios": {
    gesto: disparo(R),
    tiro: (p, onde, _para, agora) => {
      const vez = Math.floor(agora / 45);
      const acaso = sorteio(vez + Math.round(onde.x));
      p.luz.fillStyle(0x6a4ad0, 0.4).fillCircle(Math.round(onde.x), Math.round(onde.y), 36);
      for (let i = 0; i < 5; i++) relampago(p.luz, onde, polar(onde, acaso() * TAU, 26 + acaso() * 16), 0xc79aff, 0.9, vez * 7 + i, 4, 7);
      p.ar.fillStyle(0x4a2aa0, 1).fillCircle(Math.round(onde.x), Math.round(onde.y), 17);
      p.ar.fillStyle(0xb98aff, 1).fillCircle(Math.round(onde.x - 2), Math.round(onde.y - 2), 13);
      p.ar.fillStyle(0xfff8c0, 1).fillCircle(Math.round(onde.x - 3), Math.round(onde.y - 3), 7);
      p.p.soltar({ ...onde, quantas: 2, cores: R, raio: 18, borda: true, vel: [20, 110], vida: [160, 420], tamanho: [3, 1], luz: true });
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(520, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, R, 40));
        for (let i = 0; i < 7; i++) relampago(p.luz, onde, polar(onde, (i / 7) * TAU + 0.2, raio * 1.3 * rapido(t * 3)), 0xffe45e, some(t, 0.25), i + Math.floor(t * 14) * 11, 6, 12);
        onda(p.luz, onde, raio * rapido(t), 12 * (1 - t), 0xc79aff, some(t, 0.2));
      });
    },
  },
  "teia-eletrica": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(620, (p, t) => {
        const c = polar(peito(aqui), a, 60);
        uma(t, 0, () => explosao(p, peito(aqui), 50, R, 26, { rumo: a, abre: 1.8 }));
        for (let i = 0; i < 8; i++) {
          const b = (i / 8) * TAU;
          fio(p.luz, c, polar(c, b, 70 * rapido(t * 2)), 2, 0xffe45e, some(t, 0.3));
          for (const d of [24, 44, 64]) { const e = d * rapido(t * 2); fio(p.luz, polar(c, b, e), polar(c, b + TAU / 8, e), 1.5, 0xc79aff, some(t, 0.3)); }
        }
      });
    },
  },
  "furia-de-indra": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1900, (p, t) => {
        const eu = segue();
        uma(t, 0, () => explosao(p, peito(aqui), 60, R, 30));
        selo(p.luz, { x: eu.x, y: eu.y }, 46 * rapido(t * 4), 0xffe45e, some(t, 0.7), t * 3, 8);
        const alfa = Math.min(1, t * 5) * some(t, 0.8);
        for (let i = 0; i < 7; i++) carimbar(p.ar, "fumaca", eu.x - 66 + i * 22, eu.y - 128 + (i % 2) * 9, i % 2 ? 0x3a3a68 : 0x5a5a8a, 0.9 * alfa, 6, 0x8a8ac0);
        if (Math.floor(t * 40) % 5 === 0) relampago(p.luz, { x: eu.x, y: eu.y - 120 }, { x: eu.x, y: eu.y - 44 }, 0xffe45e, alfa, Math.floor(t * 40), 6);
      });
    },
    queda: (p, { x, y }, raio, parte) => {
      onda(p.chao, { x, y }, raio * (1.2 - 0.2 * parte), 3, 0xffe45e, parte, 0.75);
      if (parte > 0.7) fio(p.luz, { x, y: y - 300 }, { x, y }, 2, 0xfff8c0, 0.5);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(400, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, R, 20); });
        relampago(p.luz, { x: onde.x + 30, y: onde.y - 330 }, onde, 0xb98aff, some(t, 0.3), Math.round(onde.x) + Math.floor(t * 8), 13, 22);
        mancha(p.chao, onde, raio * 0.7, 0x140a24, some(t, 0.4) * 0.6);
        onda(p.luz, onde, raio * rapido(t), 8 * (1 - t), 0xfff8c0, some(t, 0.2), 0.75);
      });
    },
  },
  "buraco-negro": {
    gesto: invocar(O, 7),
    campo: (p, onde, raio, falta, agora) => {
      const abre = rapido((1 - falta) * 7) * Math.min(1, falta * 9);
      const c = { x: Math.round(onde.x), y: Math.round(onde.y - 18) };
      mancha(p.chao, onde, raio * abre, 0x0a0418, 0.55);
      // Braços de luz caindo para dentro, em espiral.
      for (let i = 0; i < 5; i++) {
        for (let k = 0; k < 13; k++) {
          const u = k / 12;
          const a = (i / 5) * TAU + agora / 520 + (1 - u) * 3.3;
          const { x, y } = polar(c, a, (18 + (raio - 18) * u) * abre, 0.62);
          p.luz.fillStyle([0xffffff, 0xffb13c, 0xf55ad0, 0x8a4ae0, 0x3a2a90][Math.min(4, Math.floor(u * 5))] ?? 0x3a2a90, (1 - u * 0.75) * abre).fillCircle(Math.round(x), Math.round(y), Math.round(7 - 4 * u));
        }
      }
      onda(p.luz, c, 36 * abre, 9, 0xffd0a0, 0.95 * abre, 0.62);
      onda(p.luz, c, 44 * abre, 5, 0xf55ad0, 0.8 * abre, 0.62);
      p.ar.fillStyle(0x05020e, abre).fillEllipse(c.x, c.y, Math.round(58 * abre), Math.round(40 * abre));
      p.p.soltar({ ...c, quantas: 4, cores: [0x3a2a90, 0x8a4ae0, 0xf55ad0, 0xffd0a0, BRANCO], raio, borda: true, achata: 0.62, giro: 3.6, vel: [-190, -120], freio: 0, vida: [500, 900], tamanho: [2, 4], luz: true });
    },
  },

  // ================================================================ Sacerdote
  "chuva-de-luz": {
    gesto: ({ aqui }) => {
      const uma = agenda();
      return gesto(1500, (p, t) => {
        uma(t, 0, () => p.p.clarao(aqui, 160, 0xffe88a, 500));
        mancha(p.chao, aqui, 190 * rapido(t * 2), 0xfff3a8, some(t, 0.4) * 0.22);
        onda(p.luz, aqui, 190 * rapido(t * 1.4), 10, 0xffe88a, some(t, 0.3) * 0.8, 0.85);
        const acaso = sorteio(13);
        for (let i = 0; i < 40; i++) {
          const [o, q] = [polar(aqui, acaso() * TAU, Math.sqrt(acaso()) * 176, 0.85), acaso() * 0.6];
          const u = fatia(t, q, q + 0.24);
          if (u <= 0) continue;
          if (u < 1) fio(p.luz, { x: o.x, y: o.y - 210 * (1 - u) - 36 }, { x: o.x, y: o.y - 210 * (1 - u) }, 2.5, i % 3 ? 0xffe88a : 0xbfffd0, 0.9);
          else uma(t, q + 0.24 + i * 1e-6, () => p.p.soltar({ ...o, quantas: 3, figura: i % 4 ? "ponto" : "cruz", cores: [BRANCO, 0xeaffd8, 0x8fe388, 0x3a9a5a], rumo: -Math.PI / 2, abre: 1.4, vel: [20, 80], vida: [300, 800], tamanho: [2, 1], luz: true }));
        }
      });
    },
  },
  "asas-de-serafim": {
    gesto: ({ aqui, de, segue }) => {
      const uma = agenda();
      return gesto(760, (p, t) => {
        const eu = segue();
        for (const lado of [-1, 1]) {
          asa(p.luz, { x: eu.x + lado * 4, y: eu.y - 28 }, lado, rapido(t * 3), 82, 0xffc23c, 0xffe88a, some(t, 0.5) * 0.6);
          asa(p.ar, { x: eu.x + lado * 4, y: eu.y - 28 }, lado, rapido(t * 3), 66, 0xffe8b0, BRANCO, some(t, 0.5));
        }
        uma(t, 0, () => {
          for (let i = 0; i < 6; i++) p.p.soltar({ x: de.x + ((aqui.x - de.x) * i) / 5, y: de.y + ((aqui.y - de.y) * i) / 5 - 20, quantas: 5, figura: "pena", cores: [BRANCO, 0xfff8e0, 0xffe88a], vel: [10, 60], vida: [500, 1100], gravidade: 30, tamanho: [2, 1] });
          explosao(p, aqui, 60, L, 24);
        });
        onda(p.luz, aqui, 110 * rapido(t), 10 * (1 - t), 0xffe88a, some(t, 0.3), 0.8);
      });
    },
  },
  "arvore-da-vida": {
    gesto: invocar(N, 6),
    campo: (p, onde, raio, falta, agora) => {
      const cresce = rapido((1 - falta) * 6) * Math.min(1, falta * 10);
      const [x, y] = [Math.round(onde.x), Math.round(onde.y)];
      mancha(p.chao, onde, raio, 0x8fe388, 0.16 * cresce);
      onda(p.chao, onde, raio, 4, 0xbfffd0, 0.8 * cresce, 0.85);
      const pulso = (agora % 1000) / 1000;
      onda(p.luz, onde, raio * pulso, 6 * (1 - pulso), 0x8fe388, (1 - pulso) * 0.8 * cresce, 0.85);
      // Raízes, tronco e copa de luz.
      for (let i = 0; i < 7; i++) fio(p.chao, onde, polar(onde, (i / 7) * TAU + 0.2, 52 * cresce, 0.6), 4, 0x7a5a34, 0.95);
      const alto = 104 * cresce;
      poligono(p.ar, 0x5a3a22, 1, [[x - 14, y + 3], [x - 6, y - alto * 0.6], [x + 6, y - alto * 0.6], [x + 14, y + 3]]);
      poligono(p.ar, 0xb8875a, 1, [[x - 12, y + 2], [x - 5, y - alto * 0.6], [x - 1, y - alto * 0.6], [x - 3, y + 2]]);
      const vento = Math.sin(agora / 700) * 3;
      for (const [dx, dy, r, cor] of [[-32, -78, 27, 0x2f7a44], [32, -80, 27, 0x2f7a44], [0, -96, 34, 0x3f9a54], [-17, -92, 23, 0x6ac870], [16, -100, 20, 0x9bea8a], [-6, -112, 14, 0xdfffc0]] as const) p.ar.fillStyle(cor, 0.96 * cresce).fillCircle(Math.round(x + (dx + vento) * cresce), Math.round(y + dy * cresce), Math.round(r * cresce));
      p.luz.fillStyle(0x8fe388, 0.16 * cresce).fillCircle(x, Math.round(y - 92 * cresce), 58);
      const acaso = sorteio(4);
      for (let i = 0; i < 7; i++) carimbar(p.ar, "brilho", x + (acaso() - 0.5) * 78, y - 74 - acaso() * 40, 0xffe88a, cresce * (0.6 + 0.4 * Math.sin(agora / 200 + i)), 1);
      if (Math.random() < 0.5) p.p.soltar({ x, y: y - 84, quantas: 1, figura: "folha", cores: [0xdfffc0, 0x8fe388, 0x3f9a54], raio: 44, rumo: Math.PI / 2, abre: 1.2, vel: [16, 40], freio: 0.2, vida: [1200, 2200], tamanho: [2, 1] });
    },
  },
  "cruz-sagrada": {
    gesto: ({ aqui }) => { const uma = agenda(); return gesto(480, (p, t) => { uma(t, 0, () => explosao(p, peito(aqui), 60, L, 30)); selo(p.chao, aqui, 40 * rapido(t * 2), 0xffd84a, some(t, 0.4), t, 4); }); },
    tiro: (p, onde, para, agora, andado) => {
      const a = angulo(para);
      const larga = 16 + 3 * Math.sin(agora / 50);
      fio(p.luz, polar(onde, a, -Math.min(andado, 90)), polar(onde, a, 20), larga, 0xffc23c, 0.6);
      foice(p.ar, polar(onde, a, -12), 26, a, 2, 11, 0xffe88a, 1);
      foice(p.ar, polar(onde, a, -12), 26, a, 1.5, 5, BRANCO, 1);
      rastroDe(p, onde, L, "cruz", 1, [2, 1]);
    },
  },
  "espadas-do-ceu": {
    gesto: invocar(L, 7),
    queda: (p, { x, y }, _raio, parte) => {
      const alto = 250 * (1 - parte ** 2);
      fio(p.luz, { x, y: y - alto - 150 }, { x, y: y - alto }, 11, 0xffc23c, 0.5);
      espadaDeLuz(p.ar, x, y - alto, 62, 0xffd84a, BRANCO, 1);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(900, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, L, 18); poeira(p, onde, raio, 6); });
        espadaDeLuz(p.ar, onde.x, onde.y + 8, 62, 0xffd84a, BRANCO, some(t, 0.55));
        onda(p.luz, onde, raio * 1.2 * rapido(t * 1.6), 7 * (1 - t), 0xfff3a8, some(t, 0.2), 0.7);
      });
    },
  },
  "trombeta-final": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(900, (p, t) => {
        const boca = polar(peito(aqui), a, 34);
        uma(t, 0, () => { p.p.soltar({ ...boca, quantas: 70, cores: L, rumo: a, abre: 1.6, vel: [160, 620], freio: 2.4, vida: [300, 800], tamanho: [6, 1], luz: true }); p.p.clarao(boca, 80, 0xffe88a, 320); });
        for (let i = 0; i < 6; i++) {
          const u = fatia(t, i * 0.09, i * 0.09 + 0.5);
          if (u > 0 && u < 1) foice(p.luz, peito(aqui), 30 + 176 * rapido(u), a, 1.6, 20 * (1 - u) + 3, i % 2 ? 0xffc23c : 0xfffbe0, some(u, 0.2));
        }
        // A trombeta de ouro.
        const c = polar(peito(aqui), a, 10);
        poligono(p.ar, 0xb8862e, some(t, 0.7), [[c.x, c.y], [polar(boca, a + 1.57, 17).x, polar(boca, a + 1.57, 17).y], [polar(boca, a - 1.57, 17).x, polar(boca, a - 1.57, 17).y]]);
        fio(p.ar, c, polar(boca, a + 1.2, 9), 3, 0xfff3a8, some(t, 0.7));
      });
    },
  },
  "correntes-do-abismo": {
    gesto: invocar(O, 3),
    campo: (p, onde, raio, falta, agora) => {
      const abre = rapido((1 - falta) * 6) * Math.min(1, falta * 8);
      mancha(p.chao, onde, raio * abre, 0x0a0418, 0.8);
      onda(p.chao, onde, raio * abre, 6, 0x8a4ad0, 0.9, 0.75);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const estica = 0.55 + 0.45 * Math.sin(agora / 160 + i * 1.7);
        elos(Math.sin(a) < 0 ? p.chao : p.ar, polar(onde, a, 14, 0.7), { x: polar(onde, a, raio * estica * abre, 0.75).x, y: polar(onde, a, raio * estica * abre, 0.75).y - 16 * estica }, 0x4a2a7a, 0xb98aff, 1, 5);
      }
      p.ar.fillStyle(0x05020e, abre).fillEllipse(Math.round(onde.x), Math.round(onde.y), 44, 28);
      for (const dx of [-8, 8]) p.luz.fillStyle(0xff3b7a, abre).fillEllipse(Math.round(onde.x + dx), Math.round(onde.y), 7, 4);
      p.p.soltar({ ...onde, quantas: 2, cores: [0x4a2a7a, 0xb98aff, 0xffffff], raio, borda: true, achata: 0.75, vel: [0, 0], para: () => onde, vida: [300, 600], tamanho: [2, 4], luz: true });
    },
  },
  "olho-maldito": {
    gesto: disparo(O),
    tiro: (p, onde, para, agora) => {
      p.luz.fillStyle(0x6a3ab0, 0.4).fillCircle(Math.round(onde.x), Math.round(onde.y), 34);
      for (let i = 0; i < 7; i++) fio(p.ar, onde, polar(onde, angulo(para) + Math.PI + (i - 3) * 0.36 + Math.sin(agora / 110 + i) * 0.2, 36), 4, i % 2 ? 0x4a2a7a : 0x8a4ad0, 0.95);
      const pisca = agora % 900 < 90 ? 0.15 : 1;
      olhao(p.ar, onde, 19, pisca, para, 0xe0306a, 1);
      rastroDe(p, onde, O, "fumaca", 1, [2, 1]);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(700, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, O, 34); p.p.soltar({ ...onde, quantas: 10, figura: "caveira", cores: [0xe6ffb8, 0x9be86a, 0x4a2a7a], vel: [40, 130], vida: [500, 1000], gravidade: -60, tamanho: [2, 1] }); });
        for (let i = 0; i < 6; i++) olhao(p.ar, polar(onde, (i / 6) * TAU, raio * 0.75 * rapido(t * 2)), 9, Math.sin(t * Math.PI), { x: Math.cos(t * 9 + i), y: 0.3 }, 0xe0306a, some(t, 0.6));
        onda(p.luz, onde, raio * rapido(t), 10 * (1 - t), 0xb98aff, some(t, 0.2));
      });
    },
  },
  "sete-pragas": {
    gesto: ({ aqui }) => {
      const uma = agenda();
      return gesto(1400, (p, t) => {
        uma(t, 0, () => explosao(p, peito(aqui), 134, N, 40));
        mancha(p.chao, aqui, 134 * rapido(t * 2), 0x2a3a14, some(t, 0.5) * 0.6);
        for (let i = 0; i < 7; i++) {
          const o = polar(aqui, (i / 7) * TAU + t * 1.4, 96 * rapido(t * 2), 0.8);
          carimbarComBorda(p.ar, "caveira", o.x, o.y - 16 - 10 * t, i % 2 ? 0x9be86a : 0xc79aff, some(t, 0.6), 3, 0xf4ffe0);
        }
        // A nuvem de gafanhotos.
        if (t < 0.7) p.p.soltar({ ...aqui, quantas: 9, figura: "ponto", cores: [0xd6e88a, 0x7a8a34, 0x3a4414], raio: 130, giro: 5, vel: [-40, 60], vida: [260, 620], tamanho: [3, 2] });
        for (const k of [0, 0.25]) { const u = fatia(t, k, k + 0.6); if (u > 0 && u < 1) onda(p.luz, aqui, 140 * rapido(u), 14 * (1 - u), k ? 0xb98aff : 0x9be86a, some(u, 0.2), 0.85); }
      });
    },
  },
  "juizo-final": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1500, (p, t) => {
        const eu = segue();
        uma(t, 0, () => { explosao(p, peito(eu), 80, L, 40); p.p.clarao(aqui, 160, 0xffe88a, 500); });
        onda(p.luz, aqui, 220 * rapido(t * 1.5), 12, 0xffe88a, some(t, 0.3) * 0.8, 0.85);
        for (const lado of [-1, 1]) asa(p.luz, { x: eu.x, y: eu.y - 34 }, lado, rapido(t * 3), 96, 0xffc23c, BRANCO, some(t, 0.6) * 0.8);
        selo(p.luz, { x: eu.x, y: eu.y - 72 }, 17, 0xfff3a8, some(t, 0.6), t * 4, 8);
      });
    },
    queda: (p, onde, raio, parte) => {
      selo(p.chao, onde, raio * rapido(parte * 2), 0xffd84a, 0.9, parte * 2, 12);
      selo(p.luz, { x: onde.x, y: onde.y - 230 }, raio * 0.5 * rapido(parte * 2), 0xffe88a, 0.9, -parte * 3, 8);
      coluna(p.luz, onde, raio * 1.2 * parte ** 2, 0xffc23c, 0xfffbe0, 0.25 + 0.4 * parte, 230);
      p.p.soltar({ ...onde, quantas: 3, cores: L, raio, borda: false, rumo: -Math.PI / 2, abre: 0.2, vel: [80, 260], vida: [300, 800], tamanho: [2, 4], luz: true });
      espadaDeLuz(p.ar, onde.x, onde.y - 60 - 130 * (1 - parte ** 3), 150, 0xffd84a, BRANCO, rapido(parte * 3));
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(1300, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, L, 110); destrocos(p, onde, L, 30, 380); p.p.clarao(onde, 160, 0xffffff, 520); });
        coluna(p.luz, onde, raio * 2 * (1 - rapido(t) * 0.9), 0xffc23c, BRANCO, some(t, 0.3), 380);
        espadaDeLuz(p.ar, onde.x, onde.y + 18, 150, 0xffd84a, BRANCO, some(t, 0.5));
        for (const k of [0, 0.12, 0.24]) { const u = fatia(t, k, 0.75 + k); if (u > 0 && u < 1) onda(p.luz, onde, raio * 1.6 * rapido(u), 20 * (1 - u), k ? 0xffd84a : BRANCO, some(u, 0.1), 0.85); }
        for (let i = 0; i < 12; i++) rachadura(p.chao, onde, (i / 12) * TAU + 0.1, raio * rapido(t * 4), 6, 0x3a2410, 0xfff3a8, some(t, 0.6), i + 7);
        if (t < 0.5) p.p.soltar({ ...onde, quantas: 4, figura: "pena", cores: [BRANCO, 0xfff8e0, 0xffe88a], raio, rumo: -Math.PI / 2, abre: 2, vel: [20, 90], gravidade: 20, vida: [700, 1500], tamanho: [2, 1] });
      });
    },
  },

  // ================================================================ Bardo
  "passo-de-cometa": {
    gesto: ({ aqui, de }) => {
      const uma = agenda();
      const cometa: Rampa = [BRANCO, 0xfff3a8, 0xff8ad0, 0xb45ad0, 0x4a2a9a];
      return gesto(700, (p, t) => {
        fio(p.luz, de, peito(aqui), 20 * (1 - t), 0xb45ad0, some(t, 0.2) * 0.7);
        fio(p.luz, de, peito(aqui), 9 * (1 - t), 0xfff3a8, some(t, 0.3));
        uma(t, 0, () => {
          for (let i = 0; i < 9; i++) p.p.soltar({ x: de.x + ((aqui.x - de.x) * i) / 8, y: de.y + ((aqui.y - de.y) * i) / 8 - 12, quantas: 7, figura: i % 2 ? "estrela" : "ponto", cores: cometa, vel: [10, 90], vida: [300, 900], tamanho: [3, 1], luz: true, raio: 8 });
          explosao(p, peito(aqui), 50, cometa, 30, { figura: "brilho" });
        });
        for (let i = 0; i < 5; i++) carimbar(p.ar, "estrela", polar(peito(aqui), (i / 5) * TAU + t * 5, 44 * rapido(t * 2)).x, polar(peito(aqui), (i / 5) * TAU + t * 5, 44 * rapido(t * 2)).y, 0xffe45e, some(t, 0.4), 2);
      });
    },
  },
  "ritmo-frenetico": {
    gesto: ({ segue }) => {
      const uma = agenda();
      return gesto(1050, (p, t) => {
        const eu = segue();
        [0, 0.162, 0.324, 0.486, 0.648].forEach((vez, k) => {
          uma(t, vez, () => p.p.soltar({ ...peito(eu), quantas: 16, figura: k % 2 ? "nota" : "notas", cores: MUSICA, vel: [80, 230], vida: [260, 560], tamanho: [2, 1] }));
          const u = fatia(t, vez, vez + 0.3);
          if (u <= 0 || u >= 1) return;
          // Barras de som em volta, cada batida numa cor.
          const cor = [0xf59ae0, 0xffe45e, 0x7fe0d0, 0xff8a3c, 0xffffff][k] ?? BRANCO;
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * TAU + k * 0.1;
            const [d, alto] = [26 + 58 * rapido(u), 8 + 16 * Math.abs(Math.sin(i * 1.9 + k * 3))];
            fio(p.luz, polar(peito(eu), a, d, 0.85), polar(peito(eu), a, d + alto * (1 - u) + 4, 0.85), 4, cor, some(u, 0.2));
          }
        });
      });
    },
  },
  "estrela-cadente": {
    gesto: invocar([BRANCO, 0xfff3a8, 0xffd84a, 0xf59ae0, 0x6a4ad0], 5),
    queda: (p, { x, y }, raio, parte) => {
      const c = { x: x + 190 * (1 - parte), y: y - 14 - 270 * (1 - parte) };
      fio(p.luz, polar(c, -0.96, 120), c, 17, 0xf59ae0, 0.6);
      fio(p.luz, polar(c, -0.96, 84), c, 9, 0xffe45e, 0.9);
      const giro = parte * 12;
      const estrela = Array.from({ length: 10 }, (_, i): [number, number] => { const q = polar(c, giro + (i / 10) * TAU, i % 2 ? 9 : 22); return [q.x, q.y]; });
      poligono(p.ar, 0xffd84a, 1, estrela);
      p.ar.fillStyle(BRANCO, 1).fillCircle(Math.round(c.x), Math.round(c.y), 7);
      onda(p.chao, { x, y }, raio * (1.2 - 0.2 * parte), 4, 0xffd84a, 0.9, 0.8);
      rastroDe(p, c, [BRANCO, 0xfff3a8, 0xf59ae0, 0x6a4ad0], "estrela", 2, [3, 1]);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      return gesto(760, (p, t) => {
        uma(t, 0, () => { explosao(p, onde, raio, [BRANCO, 0xfff3a8, 0xffd84a, 0xf59ae0, 0x6a4ad0], 44, { figura: "estrela", tamanho: [3, 1], gravidade: 200 }); });
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; fio(p.luz, onde, polar(onde, a, raio * 1.7 * rapido(t * 2), 0.9), 13 * (1 - t), 0xffd84a, some(t, 0.2)); }
        onda(p.luz, onde, raio * 1.3 * rapido(t), 12 * (1 - t), 0xf59ae0, some(t, 0.2), 0.8);
      });
    },
  },
  "canhao-de-som": {
    gesto: ({ aqui, mira }) => {
      const [a, uma] = [angulo(mira), agenda()];
      return gesto(720, (p, t) => {
        const boca = polar(peito(aqui), a, 18);
        uma(t, 0, () => p.p.soltar({ ...boca, quantas: 50, cores: MUSICA, rumo: a, abre: 0.5, vel: [200, 760], freio: 2, vida: [240, 620], tamanho: [6, 1], luz: true }));
        fio(p.luz, boca, polar(boca, a, 236 * rapido(t * 3)), 24 * (1 - t), 0xb45ad0, some(t, 0.3) * 0.7);
        fio(p.luz, boca, polar(boca, a, 230 * rapido(t * 3)), 9 * (1 - t), BRANCO, some(t, 0.3));
        // Anéis de pressão ao longo do tiro, vistos de lado.
        for (let i = 0; i < 6; i++) {
          const u = fatia(t, i * 0.05, i * 0.05 + 0.6);
          if (u <= 0 || u >= 1) continue;
          const c = polar(boca, a, 24 + i * 38);
          const [n, l] = [16, 10 + 24 * rapido(u)];
          for (let k = 0; k < n; k++) { const b = (k / n) * TAU; const [f, s] = [Math.cos(b) * l * 0.35, Math.sin(b) * l]; p.luz.fillStyle(i % 2 ? 0xffd8f6 : 0xf59ae0, some(u, 0.2)).fillRect(Math.round(c.x + Math.cos(a) * f - Math.sin(a) * s) - 2, Math.round(c.y + Math.sin(a) * f + Math.cos(a) * s) - 2, 4, 4); }
        }
      });
    },
  },
  "chuva-de-notas": {
    gesto: invocar(MUSICA, 5),
    queda: (p, { x, y }, _raio, parte) => {
      const alto = 200 * (1 - parte ** 1.6);
      const cor = [0xf59ae0, 0xffe45e, 0x7fe0d0, 0xff8a7a][Math.abs(Math.round(x)) % 4] ?? 0xf59ae0;
      p.chao.fillStyle(NOITE, 0.3 * parte).fillEllipse(Math.round(x), Math.round(y), 34, 14);
      carimbarComBorda(p.ar, Math.abs(Math.round(y)) % 2 ? "nota" : "notas", x + Math.sin(parte * 9) * 5, y - alto - 14, cor, 1, 5, BRANCO);
    },
    impacto: (onde, raio) => {
      const uma = agenda();
      const cor = [0xf59ae0, 0xffe45e, 0x7fe0d0, 0xff8a7a][Math.abs(Math.round(onde.x)) % 4] ?? 0xf59ae0;
      return gesto(460, (p, t) => {
        uma(t, 0, () => explosao(p, onde, raio, [BRANCO, cor, cor, 0x4a2a7a], 16, { figura: "nota", tamanho: [2, 1] }));
        for (const k of [0, 0.2]) { const u = fatia(t, k, k + 0.7); if (u > 0 && u < 1) onda(p.luz, onde, raio * 1.2 * rapido(u), 8 * (1 - u), cor, some(u, 0.2), 0.7); }
      });
    },
  },
  orquestra: {
    gesto: invocar(MUSICA, 8),
    campo: (p, onde, raio, falta, agora) => {
      const vive = Math.min(1, falta * 9) * rapido((1 - falta) * 8);
      mancha(p.chao, onde, raio, 0x6a3a8a, 0.2 * vive);
      // Cinco linhas de pauta giram no chão, com notas presas a elas.
      for (let i = 0; i < 5; i++) onda(p.chao, onde, raio - i * 9, 2, 0xffd8f6, 0.7 * vive, 0.85);
      for (let i = 0; i < 12; i++) { const o = polar(onde, agora / 1500 + (i / 12) * TAU, raio - (i % 5) * 9, 0.85); carimbar(p.ar, i % 3 ? "nota" : "notas", o.x, o.y - 6, i % 2 ? 0xffe45e : 0xf59ae0, vive, 2); }
      // Instrumentos fantasmas: harpa, tambor, alaúde e flauta.
      for (let i = 0; i < 4; i++) {
        const o = polar(onde, Math.PI / 4 + (i / 4) * TAU, raio * 0.52, 0.8);
        const [x, y] = [Math.round(o.x), Math.round(o.y - 22 + Math.sin(agora / 260 + i * 1.6) * 5)];
        const g = p.ar;
        const [c, k] = [0xc79aff, 0xf4ecff];
        if (i === 0) { fio(g, { x: x - 10, y: y + 16 }, { x: x - 6, y: y - 20 }, 4, c, 0.9 * vive); fio(g, { x: x - 6, y: y - 20 }, { x: x + 14, y: y - 12 }, 4, k, 0.9 * vive); fio(g, { x: x + 14, y: y - 12 }, { x: x - 10, y: y + 16 }, 4, c, 0.9 * vive); for (const d of [0, 5, 10]) g.lineStyle(1, k, 0.9 * vive).lineBetween(x - 4 + d, y - 16 + d * 0.5, x - 8 + d, y + 11 - d); }
        else if (i === 1) { g.fillStyle(c, 0.9 * vive).fillRect(x - 14, y - 8, 28, 20); g.fillStyle(k, 0.95 * vive).fillEllipse(x, y - 8, 28, 11); }
        else if (i === 2) { g.fillStyle(c, 0.9 * vive).fillEllipse(x - 4, y + 5, 22, 18); fio(g, { x, y }, { x: x + 20, y: y - 20 }, 3, k, 0.9 * vive); g.fillStyle(0x4a2a7a, vive).fillCircle(x - 4, y + 4, 3); }
        else { fio(g, { x: x - 20, y: y + 7 }, { x: x + 20, y: y - 9 }, 4, c, 0.9 * vive); for (const d of [-8, 0, 8]) g.fillStyle(0x4a2a7a, vive).fillRect(x + d, y - Math.round(d * 0.4) - 1, 2, 2); }
      }
      if (Math.random() < 0.4) chuvisco(p, onde, raio * 0.8, MUSICA, "nota", 46);
    },
  },
  "canto-de-sereia": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1000, (p, t) => {
        const eu = segue();
        uma(t, 0, () => p.p.soltar({ ...aqui, quantas: 60, figura: "gota", cores: E, raio: 150, borda: true, vel: [0, 0], para: () => peito(segue()), vida: [360, 760], tamanho: [2, 1] }));
        mancha(p.chao, aqui, 150, 0x2f5fb0, some(t, 0.3) * 0.35);
        // Ondas do mar que voltam para o centro.
        for (let i = 0; i < 4; i++) {
          const u = fatia(t, i * 0.12, i * 0.12 + 0.55);
          if (u <= 0 || u >= 1) continue;
          const r = 150 * (1 - rapido(u)) + 14;
          for (let k = 0; k < 9; k++) foice(p.luz, aqui, r + Math.sin(k * 2 + t * 9) * 5, (k / 9) * TAU + i * 0.3, 0.62, 11 * (1 - u) + 3, i % 2 ? 0xdff6ff : 0x4fa0e8, some(u, 0.6) * 0.9);
        }
        // A cauda.
        const c = { x: eu.x + 22, y: eu.y - 46 };
        serpente(p.ar, { x: eu.x + 10, y: eu.y - 4 }, c, 7, t * 6, [0x2f8a90, 0x8ff0dc], some(t, 0.6), 7);
        for (const lado of [-1, 1]) fio(p.ar, c, { x: c.x + lado * 17, y: c.y - 15 }, 6, 0x8ff0dc, some(t, 0.6));
      });
    },
  },
  "eco-partido": {
    gesto: ({ aqui }) => { const uma = agenda(); return gesto(480, (p, t) => { uma(t, 0, () => explosao(p, peito(aqui), 60, O, 30)); for (let i = 0; i < 10; i++) fio(p.luz, polar(peito(aqui), (i / 10) * TAU, 12), polar(peito(aqui), (i / 10) * TAU, 54 * rapido(t * 2)), 4 * (1 - t), 0xc79aff, some(t, 0.3)); }); },
    tiro: (p, onde, para, agora) => {
      // Um caco de vidro que gira e reflete.
      const [a, giro] = [angulo(para), agora / 70];
      const caco = [0, 1.3, 2.5, 4.2].map((v, i): [number, number] => { const q = polar(onde, giro + v, i % 2 ? 8 : 15); return [q.x, q.y]; });
      fio(p.luz, polar(onde, a, -40), onde, 8, 0x6a3ab0, 0.6);
      poligono(p.ar, 0x8a5ae0, 1, caco);
      poligono(p.ar, 0xf4ecff, 0.9, caco.map(([x, y]): [number, number] => [onde.x + (x - onde.x) * 0.5 - 2, onde.y + (y - onde.y) * 0.5 - 2]));
      rastroDe(p, onde, O, "ponto", 1, [3, 1]);
    },
  },
  requiem: {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      return gesto(1500, (p, t) => {
        const eu = segue();
        [0, 0.4].forEach((vez) => {
          uma(t, vez, () => { explosao(p, peito(aqui), 138, O, 46); p.p.soltar({ ...aqui, quantas: 16, figura: "morcego", cores: [0x2a1448, 0x4a2a7a, 0x1a0a30], vel: [60, 190], vida: [500, 1000], gravidade: -80, tamanho: [2, 1], raio: 30 }); });
          const u = fatia(t, vez, vez + 0.45);
          if (u > 0 && u < 1) { onda(p.luz, aqui, 146 * rapido(u), 18 * (1 - u), 0x8a5ae0, some(u, 0.15), 0.85); onda(p.ar, aqui, 120 * rapido(u), 5, 0x1a0a30, some(u, 0.2), 0.85); }
        });
        // Velas acesas em roda e um sino em cima.
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          const o = polar(aqui, a, 74, 0.8);
          const [x, y] = [Math.round(o.x), Math.round(o.y)];
          const g = Math.sin(a) < 0 ? p.chao : p.ar;
          g.fillStyle(0xe8dcf4, some(t, 0.75)).fillRect(x - 3, y - 15, 6, 15);
          p.luz.fillStyle(0xb98aff, 0.5 * some(t, 0.75)).fillCircle(x, y - 20, 9);
          g.fillStyle(0xf4ecff, some(t, 0.75)).fillRect(x - 1, y - 22 - Math.round(Math.sin(t * 40 + i) * 1.5), 3, 6);
        }
        const [s, balanco] = [{ x: eu.x, y: eu.y - 118 }, Math.sin(t * 12) * 14 * (1 - t)];
        poligono(p.ar, 0x3a2a5a, some(t, 0.7), [[s.x - 6, s.y - 20], [s.x + 6, s.y - 20], [s.x + 15 + balanco, s.y + 12], [s.x + 21 + balanco, s.y + 19], [s.x - 21 + balanco, s.y + 19], [s.x - 15 + balanco, s.y + 12]]);
        poligono(p.ar, 0x9a7ad0, some(t, 0.7), [[s.x - 4, s.y - 18], [s.x, s.y - 18], [s.x - 5 + balanco, s.y + 15], [s.x - 13 + balanco, s.y + 15]]);
        p.ar.fillStyle(0xf4ecff, some(t, 0.7)).fillCircle(Math.round(s.x - balanco * 0.6), Math.round(s.y + 22), 4);
      });
    },
  },
  "sinfonia-do-fim": {
    gesto: ({ aqui, segue }) => {
      const uma = agenda();
      const cores = [0x7fe0d0, 0xf59ae0, 0xffe45e, 0xff6a5a] as const;
      return gesto(1900, (p, t) => {
        const eu = segue();
        cores.forEach((cor, k) => {
          const vez = k * 0.2;
          uma(t, vez, () => {
            explosao(p, peito(aqui), 166, [BRANCO, cor, cor, 0x4a2a7a], 50, { figura: k % 2 ? "notas" : "brilho", tamanho: k % 2 ? [3, 1] : [6, 1] });
            p.p.clarao(aqui, 150, cor, 300);
          });
          const u = fatia(t, vez, vez + 0.34);
          if (u <= 0 || u >= 1) return;
          onda(p.luz, aqui, 176 * rapido(u), 24 * (1 - u), cor, some(u, 0.1), 0.85);
          onda(p.luz, aqui, 130 * rapido(u), 8, BRANCO, some(u, 0.2), 0.85);
          // Um leque de teclas a cada movimento.
          for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU + k * 0.4; const d = 166 * rapido(u); fio(p.ar, polar(aqui, a, d - 20, 0.85), polar(aqui, a, d, 0.85), i % 3 ? 5 : 3, i % 3 ? BRANCO : NOITE, some(u, 0.4)); }
        });
        for (let i = 0; i < 5; i++) onda(p.chao, aqui, 60 + i * 24, 2, 0xffd8f6, some(t, 0.7) * 0.7, 0.85);
        for (let i = 0; i < 6; i++) { const o = polar({ x: eu.x, y: eu.y - 24 }, t * 9 + (i / 6) * TAU, 34, 0.5); carimbarComBorda(Math.sin(t * 9 + (i / 6) * TAU) < 0 ? p.chao : p.ar, i % 2 ? "nota" : "notas", o.x, o.y, cores[i % 4] ?? BRANCO, some(t, 0.8), 3); }
      });
    },
  },
};

const ehNova = (nome: string): nome is Nova => Object.hasOwn(FEITICOS, nome);
export const feiticoDe = (nome: string): Feitico | null => (ehNova(nome) ? FEITICOS[nome] : null);

/** O que os golpes antigos ganham: faíscas, luz e poeira do elemento deles. */
export function temperar(p: Palco, elemento: Elemento, nome: NomeDeHabilidade, aqui: Ponto, de: Ponto, mira: Ponto) {
  const [h, cores, a] = [habilidade(nome), RAMPA[elemento], angulo(mira)];
  const { alcance } = h;
  const forte = h.dano > 22;
  if (alcance.tipo === "area" && alcance.forma.tipo === "cone") {
    const { alcance: longe, abertura } = alcance.forma;
    const abre = (abertura * Math.PI) / 180;
    p.p.soltar({ ...polar(peito(aqui), a, longe * 0.55), quantas: forte ? 18 : 6, cores, rumo: a, abre, vel: [60, forte ? 300 : 190], freio: 4, vida: [160, 420], tamanho: [forte ? 5 : 3, 1], raio: longe * 0.35, achata: 1, luz: true });
    if (forte) p.p.clarao(polar(peito(aqui), a, longe * 0.5), longe * 0.7, cores[2] ?? BRANCO, 180);
  } else if (alcance.tipo === "area" && alcance.forma.tipo === "circulo") {
    const { raio } = alcance.forma;
    p.p.soltar({ ...peito(aqui), quantas: 34, cores, vel: [raio * 1.4, raio * 4], freio: 4.6, vida: [240, 620], tamanho: [5, 1], luz: true });
    p.p.clarao(aqui, raio, cores[2] ?? BRANCO, 240);
    poeira(p, aqui, raio, 12);
  } else if (alcance.tipo === "rastro") {
    for (let i = 0; i < 8; i++) p.p.soltar({ x: de.x + ((aqui.x - de.x) * i) / 7, y: de.y + ((aqui.y - de.y) * i) / 7 - 14, quantas: 4, cores, vel: [10, 80], vida: [220, 640], tamanho: [4, 1], luz: true, raio: 8 });
    poeira(p, aqui, 40, 8);
  } else if (alcance.tipo === "projetil" || alcance.tipo === "corrente") {
    p.p.soltar({ ...polar(peito(aqui), a, 18), quantas: forte ? 16 : 5, cores, rumo: a, abre: 1.1, vel: [60, 240], freio: 4, vida: [140, 380], tamanho: [forte ? 4 : 3, 1], luz: true });
    if (forte) p.p.clarao(polar(peito(aqui), a, 18), 34, cores[2] ?? BRANCO, 160);
  } else if (alcance.tipo === "mim") {
    p.p.soltar({ ...aqui, quantas: 22, cores, raio: 20, rumo: -Math.PI / 2, abre: 0.5, vel: [40, 170], freio: 1.6, vida: [400, 900], tamanho: [4, 1], luz: true });
    p.p.clarao(peito(aqui), 44, cores[2] ?? BRANCO, 320);
  } else {
    juntar(p, () => peito(aqui), cores, 10, 44);
  }
}
/** O mesmo para o que cai: a explosão do elemento. */
export function temperarImpacto(p: Palco, elemento: Elemento, onde: Ponto, raio: number) {
  explosao(p, { x: onde.x, y: onde.y - 6 }, raio, RAMPA[elemento], Math.round(18 + raio * 0.4));
  poeira(p, onde, raio, 10);
}
/** O estalo no corpo de quem apanhou: as faíscas vão para onde o golpe empurrou. */
export function temperarDano(p: Palco, elemento: Elemento, onde: Ponto, forte: boolean, para: Ponto) {
  const { x, y } = rumo(para);
  p.p.soltar({ x: onde.x, y: onde.y - 20, quantas: forte ? 22 : 9, cores: RAMPA[elemento], rumo: Math.atan2(y, x), abre: 1.5, vel: [60, forte ? 360 : 220], freio: 3.4, gravidade: elemento === "fisico" ? 260 : 0, vida: [180, 520], tamanho: [forte ? 5 : 3, 1], luz: elemento !== "natureza" });
  if (forte) p.p.clarao({ x: onde.x, y: onde.y - 20 }, 40, RAMPA[elemento][2] ?? BRANCO, 170);
}
