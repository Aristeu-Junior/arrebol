import type { Mapa } from "../mundo/mapa.ts";
import { andar, type Direcao, olhar, type Ponto, VELOCIDADE } from "../mundo/movimento.ts";
import { type Acao, type Entrada, intencaoDe, PASSO } from "../rede/entrada.ts";
import { rumo } from "./formas.ts";
import { CLASSES, type Classe } from "../aparencia.ts";
import { habilidadeDe } from "./arvore.ts";
import { type Barra, espacosAbertos, type Ficha, kitDaClasse, type Numeros, POR_PAGINA, TAMANHO_DA_BARRA } from "./classes.ts";
import { type Caminhos, SEM_CAMINHO } from "./floco.ts";
import { NIVEL_DA_RACA, RACA } from "./racas.ts";
import { type Habilidade, type NomeDeHabilidade, NOMES_DE_HABILIDADE } from "./habilidades.ts";

/** De 0 a 10 são o golpe comum e as habilidades das duas páginas da barra; depois vêm a da raça, a esquiva, o pulo e o aparar. */
export const RACIAL = TAMANHO_DA_BARRA;
export const ESPACOS = RACIAL + 1;
export const ESQUIVA = ESPACOS;
export const PULO = ESQUIVA + 1;
export const APARAR = PULO + 1;
export const TOTAL_DE_ACOES = APARAR + 1;
/** O espaço da barra de um botão, conforme a página em que ela está. */
export const espacoNaPagina = (botao: number, pagina: 0 | 1): number => (botao === 0 ? 0 : botao + pagina * POR_PAGINA);
/** Passos no ar. */
export const DURACAO_DO_PULO = 28;
export const FOLEGO_MAXIMO = 100;
export const FOLEGO_DA_ESQUIVA = 38;
const FOLEGO_POR_PASSO = 26 / 60;
/** Mais barato que esquivar, porque errar o tempo custa o golpe inteiro. Quem acerta recebe de volta. */
export const FOLEGO_DO_APARAR = 20;
/** Passos em que o golpe é aparado: pouco mais de um quarto de segundo. */
export const JANELA_DO_APARAR = 16;
/** Passos entre apertar e poder aparar de novo. Quem aperta sem parar passa a maior parte do tempo aberto. */
export const ESPERA_DO_APARAR = 54;
/** Quanto se anda com a arma erguida. */
const PASSO_APARANDO = 0.35;
/** Passos sem recuperar fôlego depois de esquivar ou aparar. */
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
  /** Quanto do movimento já foi; com ritmo alto, anda mais que um por passo. */
  passo: number;
  tempo: number;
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
  classe: Classe;
  /** O golpe comum, as habilidades escolhidas e, depois que se abre, a da raça. */
  barra: Barra;
  caminhos: Caminhos;
  /** Quantos espaços da barra o nível já abriu. */
  abertos: number;
  vivo: boolean;
  /** Quanto anda, por causa de gelo e afins. Só o servidor muda. */
  fator: number;
  /** Velocidade do golpe comum, do fôlego voltando e das recargas. Só o servidor muda. */
  ritmo: number;
  alento: number;
  presteza: number;
  /** Passos que faltam para tocar o chão. */
  pulo: number;
  /** Passos que faltam com a arma erguida para aparar. */
  guarda: number;
  /** Passos até poder aparar de novo. */
  esperaDaGuarda: number;
  /** Passos ainda atordoado. */
  preso: number;
  folego: number;
  esperaDoFolego: number;
  impulso: Impulso | null;
  golpe: Golpe | null;
  /** Passos que faltam para cada golpe da classe. */
  recargas: number[];
}

export interface Acerto {
  /** `comeco` serve para os outros verem o movimento; `acerto` é quando o golpe vale. */
  fase: "comeco" | "acerto";
  qual: number;
  /** null na esquiva, no pulo e no aparar. */
  habilidade: NomeDeHabilidade | null;
  mira: Ponto;
  /** De onde o golpe saiu, para as investidas. */
  de: Ponto;
  /** Instante do servidor que estava na tela de quem bateu, neste passo. */
  visto: number;
}

export const corpoNovo = ({ x, y }: Ponto, classe: Classe, abertos = ESPACOS): Corpo => ({
  x, y, direcao: "baixo", classe, barra: kitDaClasse(classe), caminhos: SEM_CAMINHO, abertos, vivo: true, fator: 1, ritmo: 1, alento: 1, presteza: 1, pulo: 0, guarda: 0, esperaDaGuarda: 0, preso: 0, folego: FOLEGO_MAXIMO, esperaDoFolego: 0,
  impulso: null, golpe: null, recargas: Array.from({ length: ESPACOS }, () => 0),
});

/** Aplica no corpo o que a ficha diz. Habilidade que mudou de botão leva junto o tempo que faltava. */
export function afinar(corpo: Corpo, { classe, raca, nivel, barra: escolhidas, caminhos }: Ficha, { ritmo, alento, recarga }: Numeros): Corpo {
  const barra = nivel >= NIVEL_DA_RACA ? [...escolhidas, RACA[raca].ativa] : escolhidas;
  const recargas = corpo.recargas.map((r, i) => (i === RACIAL ? r : (corpo.recargas[corpo.barra.indexOf(barra[i] ?? null)] ?? 0)));
  // Quem trocou o botão no meio do golpe não termina o golpe com outra habilidade.
  const golpe = corpo.golpe && barra[corpo.golpe.qual] === corpo.barra[corpo.golpe.qual] ? corpo.golpe : null;
  return { ...corpo, classe, barra, caminhos, recargas, golpe, abertos: espacosAbertos(nivel), ritmo, alento, presteza: recarga };
}

/** A habilidade de um botão, com os talentos de quem a usa. */
export function habilidadeDoCorpo({ classe, caminhos, barra }: Pick<Corpo, "classe" | "caminhos" | "barra">, qual: number): Habilidade | null {
  const nome = barra[qual];
  return nome ? habilidadeDe(classe, caminhos, nome) : null;
}

export const invulneravel = (corpo: Corpo): boolean => corpo.impulso?.protege ?? false;

export const aparando = (corpo: Corpo): boolean => corpo.vivo && corpo.guarda > 0;

/** Aparou de verdade: o fôlego volta e já dá para aparar o golpe seguinte. */
export const premiarGuarda = (c: Corpo): Corpo => ({ ...c, folego: Math.min(FOLEGO_MAXIMO, c.folego + FOLEGO_DO_APARAR), esperaDoFolego: 0, esperaDaGuarda: 0 });

/** Ainda há algo contando tempo: o navegador precisa continuar mandando passos mesmo parado. */
export const inquieto = (c: Corpo): boolean =>
  c.vivo && (c.impulso !== null || c.golpe !== null || c.preso > 0 || c.pulo > 0 || c.guarda > 0 || c.esperaDaGuarda > 0 || c.folego < FOLEGO_MAXIMO || c.recargas.some((r) => r > 0));

const direcaoDaMira = (mira: Ponto, atual: Direcao) => olhar(rumo(mira), atual);

/** Daria para esta ação começar agora? */
export function podeAgir(c: Corpo, qual: number): boolean {
  // Com a arma erguida não se faz mais nada: aparar é uma aposta.
  if (!c.vivo || c.preso > 0 || c.guarda > 0) return false;
  if (qual === ESQUIVA) return c.folego >= FOLEGO_DA_ESQUIVA && !c.impulso?.protege;
  if (qual === APARAR) return c.folego >= FOLEGO_DO_APARAR && c.esperaDaGuarda === 0 && !c.impulso?.protege;
  if (qual === PULO) return c.pulo === 0 && !c.golpe && !c.impulso;
  return (qual === RACIAL ? c.barra.length > RACIAL : qual < c.abertos && c.barra[qual] !== null) && !c.golpe && !c.impulso && c.recargas[qual] === 0;
}

function agir(c: Corpo, { x, y }: Ponto, { qual, mx, my, visto, noVazio }: Acao): Acerto | null {
  if (!podeAgir(c, qual)) return null;
  const mira = { x: mx, y: my };
  const acerto = { fase: "comeco", qual, habilidade: c.barra[qual] ?? null, mira, de: { x: c.x, y: c.y }, visto } as const;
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
  if (qual === PULO) {
    c.pulo = DURACAO_DO_PULO;
    return acerto;
  }
  if (qual === APARAR) {
    // Como a esquiva, larga o golpe que estava saindo.
    c.folego -= FOLEGO_DO_APARAR;
    c.esperaDoFolego = ESPERA_DO_FOLEGO;
    c.golpe = null;
    c.impulso = null;
    c.guarda = JANELA_DO_APARAR;
    c.esperaDaGuarda = ESPERA_DO_APARAR;
    c.direcao = direcaoDaMira(mira, c.direcao);
    return acerto;
  }
  const h = habilidadeDoCorpo(c, qual);
  if (!h) return null;
  const { recarga, avanco } = h;
  if (h.folego) {
    c.folego = FOLEGO_MAXIMO;
    c.esperaDoFolego = 0;
  }
  c.golpe = { qual, passo: 0, tempo: 0, mx, my, visto, dx: c.x, dy: c.y };
  // O golpe comum depende do ritmo; as habilidades, da presteza.
  const espera = Math.round(qual === 0 ? recarga / c.ritmo : recarga * c.presteza);
  c.recargas = c.recargas.map((r, i) => (i === qual ? espera : r));
  c.direcao = direcaoDaMira(mira, c.direcao);
  if (avanco && !(qual === 0 && noVazio)) {
    const para = rumo(mira);
    c.impulso = { passos: avanco.passos, vx: para.x * avanco.velocidade, vy: para.y * avanco.velocidade, protege: avanco.protege ?? false };
  }
  return acerto;
}

/** Vive um passo de 1/60 de segundo. Não muda o corpo recebido. */
export function darPasso(mapa: Mapa, antes: Corpo, entrada: Entrada): { corpo: Corpo; acertos: Acerto[] } {
  if (!antes.vivo) return { corpo: antes, acertos: [] };
  const c: Corpo = { ...antes, recargas: antes.recargas.map((r) => Math.max(0, r - 1)) };
  if (c.esperaDoFolego > 0) c.esperaDoFolego -= 1;
  else c.folego = Math.min(FOLEGO_MAXIMO, c.folego + FOLEGO_POR_PASSO * c.alento);
  if (c.pulo > 0) c.pulo -= 1;
  if (c.guarda > 0) c.guarda -= 1;
  if (c.esperaDaGuarda > 0) c.esperaDaGuarda -= 1;
  if (c.preso > 0) {
    c.preso -= 1;
    c.golpe = null;
    c.impulso = null;
    c.guarda = 0;
    return { corpo: c, acertos: [] };
  }

  const acertos: Acerto[] = [];
  const intencao = intencaoDe(entrada);
  const comeco = entrada.acao && agir(c, intencao, entrada.acao);
  if (comeco) acertos.push(comeco);

  let andando = c.guarda > 0 ? PASSO_APARANDO : 1;
  if (c.golpe) {
    const h = habilidadeDoCorpo(c, c.golpe.qual);
    const antesDele = c.golpe.passo;
    const golpe = { ...c.golpe, passo: antesDele + (c.golpe.qual === 0 ? c.ritmo : 1), tempo: c.golpe.tempo + 1 };
    c.golpe = h && golpe.passo < h.duracao ? golpe : null;
    andando = h ? h.andando : 1;
    if (h && antesDele < h.acerto && golpe.passo >= h.acerto) {
      acertos.push({
        fase: "acerto", qual: golpe.qual, habilidade: c.barra[golpe.qual] ?? null, mira: { x: golpe.mx, y: golpe.my }, de: { x: golpe.dx, y: golpe.dy },
        visto: golpe.visto + golpe.tempo * PASSO * 1000,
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
    if (!c.golpe && c.guarda === 0) c.direcao = olhar(intencao, c.direcao);
  }
  return { corpo: c, acertos };
}

/** Lista curta de números: o JSON guarda todas as casas, e a previsão bate exatamente. */
export function codificarCorpo(c: Corpo): string {
  const { impulso: i, golpe: g } = c;
  return JSON.stringify([
    c.x, c.y, "cebd".indexOf(c.direcao[0] ?? "b"), CLASSES.indexOf(c.classe), c.barra.map((nome) => (nome ? NOMES_DE_HABILIDADE.indexOf(nome) : -1)), c.caminhos, c.abertos, Number(c.vivo), c.fator, c.ritmo, c.alento, c.presteza, c.pulo, c.guarda, c.esperaDaGuarda, c.preso, c.folego, c.esperaDoFolego, c.recargas,
    i && [i.passos, i.vx, i.vy, Number(i.protege)], g && [g.qual, g.passo, g.tempo, g.mx, g.my, g.visto, g.dx, g.dy],
  ]);
}

const DIRECAO: readonly Direcao[] = ["cima", "esquerda", "baixo", "direita"];

/** Só lê o que o próprio servidor escreveu. */
export function decodificarCorpo(texto: string): Corpo {
  const [x, y, d, classe, barra, caminhos, abertos, vivo, fator, ritmo, alento, presteza, pulo, guarda, esperaDaGuarda, preso, folego, esperaDoFolego, recargas, i, g] = JSON.parse(texto);
  return {
    x, y, direcao: DIRECAO[d] ?? "baixo", classe: CLASSES[classe] ?? "guardiao", barra: (barra as number[]).map((n) => NOMES_DE_HABILIDADE[n] ?? null), caminhos, abertos, vivo: vivo === 1, fator, ritmo, alento, presteza, pulo, guarda, esperaDaGuarda, preso, folego, esperaDoFolego, recargas,
    impulso: i && { passos: i[0], vx: i[1], vy: i[2], protege: i[3] === 1 },
    golpe: g && { qual: g[0], passo: g[1], tempo: g[2], mx: g[3], my: g[4], visto: g[5], dx: g[6], dy: g[7] },
  };
}

/** Quanto se espera caído antes de levantar na praça. */
export const SEGUNDOS_CAIDO = 5;
