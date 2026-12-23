import type { Mapa } from "../mundo/mapa.ts";
import { andar, type Direcao, olhar, type Ponto, VELOCIDADE } from "../mundo/movimento.ts";
import { type Acao, type Entrada, intencaoDe, PASSO } from "../rede/entrada.ts";
import { rumo } from "./formas.ts";
import { type Arma, ARMAS, habilidade, kitDaArma } from "./habilidades.ts";

/** Número da esquiva entre as ações. De 0 a 3 são os golpes do kit. */
export const ESQUIVA = 4;
export const FOLEGO_MAXIMO = 100;
export const FOLEGO_DA_ESQUIVA = 38;
const FOLEGO_POR_PASSO = 26 / 60;
/** Passos sem recuperar fôlego depois de esquivar. */
const ESPERA_DO_FOLEGO = 36;
const IMPULSO_DA_ESQUIVA = { passos: 13, velocidade: 310 };

interface Impulso {
  passos: number;
  /** Pixels por segundo. */
  vx: number;
  vy: number;
  protege: boolean;
}

interface Golpe {
  qual: number;
  passo: number;
  mx: number;
  my: number;
  visto: number;
  /** Onde a pessoa estava ao começar. */
  dx: number;
  dy: number;
}

/**
 * Tudo o que decide o próximo movimento de alguém. O navegador e o servidor passam as
 * mesmas entradas por `darPasso` e chegam ao mesmo lugar.
 */
export interface Corpo {
  x: number;
  y: number;
  direcao: Direcao;
  arma: Arma;
  vivo: boolean;
  /** Quanto anda, por causa de gelo e afins. Só o servidor muda. */
  fator: number;
  /** Passos ainda atordoado. */
  preso: number;
  folego: number;
  esperaDoFolego: number;
  impulso: Impulso | null;
  golpe: Golpe | null;
  /** Passos que faltam para cada golpe do kit. */
  recargas: number[];
}

export interface Acerto {
  /** `comeco` serve para os outros verem o movimento; `acerto` é quando o golpe vale. */
  fase: "comeco" | "acerto";
  qual: number;
  arma: Arma;
  mira: Ponto;
  /** De onde o golpe saiu, para as investidas. */
  de: Ponto;
  /** Instante do servidor que estava na tela de quem bateu, neste passo. */
  visto: number;
}

export const corpoNovo = ({ x, y }: Ponto, arma: Arma): Corpo => ({
  x, y, direcao: "baixo", arma, vivo: true, fator: 1, preso: 0, folego: FOLEGO_MAXIMO, esperaDoFolego: 0, impulso: null, golpe: null,
  recargas: [0, 0, 0, 0],
});

export const invulneravel = (corpo: Corpo): boolean => corpo.impulso?.protege ?? false;

/** Ainda há algo contando tempo: o navegador precisa continuar mandando passos mesmo parado. */
export const inquieto = (c: Corpo): boolean =>
  c.vivo && (c.impulso !== null || c.golpe !== null || c.preso > 0 || c.folego < FOLEGO_MAXIMO || c.recargas.some((r) => r > 0));

const direcaoDaMira = (mira: Ponto, atual: Direcao) => olhar(rumo(mira), atual);

/** Daria para esta ação começar agora? */
export function podeAgir(c: Corpo, qual: number): boolean {
  if (!c.vivo || c.preso > 0) return false;
  if (qual === ESQUIVA) return c.folego >= FOLEGO_DA_ESQUIVA && !c.impulso?.protege;
  return !c.golpe && !c.impulso && c.recargas[qual] === 0;
}

function agir(c: Corpo, { x, y }: Ponto, { qual, mx, my, visto }: Acao): Acerto | null {
  if (!podeAgir(c, qual)) return null;
  const mira = { x: mx, y: my };
  const acerto = { fase: "comeco", qual, arma: c.arma, mira, de: { x: c.x, y: c.y }, visto } as const;
  if (qual === ESQUIVA) {
    // Esquiva para onde está andando; parado, para longe da mira.
    const para = rumo(x !== 0 || y !== 0 ? { x, y } : { x: -mx, y: -my });
    const { passos, velocidade } = IMPULSO_DA_ESQUIVA;
    c.folego -= FOLEGO_DA_ESQUIVA;
    c.esperaDoFolego = ESPERA_DO_FOLEGO;
    c.golpe = null;
    c.impulso = { passos, vx: para.x * velocidade, vy: para.y * velocidade, protege: true };
    c.direcao = direcaoDaMira(para, c.direcao);
    return acerto;
  }
  const nome = kitDaArma(c.arma)[qual];
  if (!nome) return null;
  const { recarga, avanco } = habilidade(nome);
  c.golpe = { qual, passo: 0, mx, my, visto, dx: c.x, dy: c.y };
  c.recargas = c.recargas.map((r, i) => (i === qual ? recarga : r));
  c.direcao = direcaoDaMira(mira, c.direcao);
  if (avanco) {
    const para = rumo(mira);
    c.impulso = { passos: avanco.passos, vx: para.x * avanco.velocidade, vy: para.y * avanco.velocidade, protege: false };
  }
  return acerto;
}

/** Vive um passo de 1/60 de segundo. Não muda o corpo recebido. */
export function darPasso(mapa: Mapa, antes: Corpo, entrada: Entrada): { corpo: Corpo; acertos: Acerto[] } {
  if (!antes.vivo) return { corpo: antes, acertos: [] };
  const c: Corpo = { ...antes, recargas: antes.recargas.map((r) => Math.max(0, r - 1)) };
  if (c.esperaDoFolego > 0) c.esperaDoFolego -= 1;
  else c.folego = Math.min(FOLEGO_MAXIMO, c.folego + FOLEGO_POR_PASSO);
  if (c.preso > 0) {
    c.preso -= 1;
    c.golpe = null;
    c.impulso = null;
    return { corpo: c, acertos: [] };
  }

  const acertos: Acerto[] = [];
  const intencao = intencaoDe(entrada);
  const comeco = entrada.acao && agir(c, intencao, entrada.acao);
  if (comeco) acertos.push(comeco);

  let andando = 1;
  if (c.golpe) {
    const nome = kitDaArma(c.arma)[c.golpe.qual];
    const h = nome && habilidade(nome);
    const golpe = { ...c.golpe, passo: c.golpe.passo + 1 };
    c.golpe = h && golpe.passo < h.duracao ? golpe : null;
    andando = h ? h.andando : 1;
    if (h && golpe.passo === h.acerto) {
      acertos.push({
        fase: "acerto", qual: golpe.qual, arma: c.arma, mira: { x: golpe.mx, y: golpe.my }, de: { x: golpe.dx, y: golpe.dy },
        visto: golpe.visto + golpe.passo * PASSO * 1000,
      });
    }
  }

  if (c.impulso) {
    const { passos, vx, vy } = c.impulso;
    const velocidade = Math.sqrt(vx * vx + vy * vy);
    const depois = andar(mapa, c, { x: vx / velocidade, y: vy / velocidade }, PASSO, velocidade);
    c.x = depois.x;
    c.y = depois.y;
    c.impulso = passos > 1 ? { ...c.impulso, passos: passos - 1 } : null;
  } else {
    const depois = andar(mapa, c, intencao, PASSO, VELOCIDADE * c.fator * andando);
    c.x = depois.x;
    c.y = depois.y;
    if (!c.golpe) c.direcao = olhar(intencao, c.direcao);
  }
  return { corpo: c, acertos };
}

/** Lista curta de números: o JSON guarda todas as casas, e a previsão bate exatamente. */
export function codificarCorpo(c: Corpo): string {
  const { impulso: i, golpe: g } = c;
  return JSON.stringify([
    c.x, c.y, "cebd".indexOf(c.direcao[0] ?? "b"), ARMAS.indexOf(c.arma), Number(c.vivo), c.fator, c.preso, c.folego, c.esperaDoFolego, c.recargas,
    i && [i.passos, i.vx, i.vy, Number(i.protege)], g && [g.qual, g.passo, g.mx, g.my, g.visto, g.dx, g.dy],
  ]);
}

const DIRECAO: readonly Direcao[] = ["cima", "esquerda", "baixo", "direita"];

/** Só lê o que o próprio servidor escreveu. */
export function decodificarCorpo(texto: string): Corpo {
  const [x, y, d, a, vivo, fator, preso, folego, esperaDoFolego, recargas, i, g] = JSON.parse(texto);
  return {
    x, y, direcao: DIRECAO[d] ?? "baixo", arma: ARMAS[a] ?? "nada", vivo: vivo === 1, fator, preso, folego, esperaDoFolego, recargas,
    impulso: i && { passos: i[0], vx: i[1], vy: i[2], protege: i[3] === 1 },
    golpe: g && { qual: g[0], passo: g[1], mx: g[2], my: g[3], visto: g[4], dx: g[5], dy: g[6] },
  };
}

export const VIDA_MAXIMA = 100;
/** Quanto se espera caído antes de levantar na praça. */
export const SEGUNDOS_CAIDO = 5;
