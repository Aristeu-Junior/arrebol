import { TOTAL_DE_ACOES } from "../combate/corpo.ts";
import type { Ponto } from "../mundo/movimento.ts";

/**
 * O navegador nunca diz onde está nem quem acertou: ele manda, passo a passo, para que
 * lado quer ir e que golpe quer dar. Cada passo vale sempre o mesmo tempo, e os dois
 * lados fazem a mesma conta.
 */
export const PASSO = 1 / 60;
/** Quantos passos vão em cada mensagem. */
export const PASSOS_POR_LOTE = 3;
/** Um lote maior que isto não sai de um navegador normal. */
const MAXIMO_POR_LOTE = 30;
/** A direção viaja em dois números inteiros de -127 a 127. */
const FORCA = 127;
/** A mira é a distância de quem mira até o ponto, em pixels inteiros. */
const MIRA_MAXIMA = 600;

export interface Acao {
  /** Golpes da barra; depois, o da raça, a esquiva, o pulo e o aparar. */
  qual: number;
  mx: number;
  my: number;
  /** Instante do servidor que estava na tela, para o golpe valer contra o que a pessoa via. */
  visto: number;
  /** Golpe comum sem inimigo por perto: bate sem dar o passo à frente. Mentir aqui só faz andar menos, ou o mesmo de sempre. */
  noVazio?: true;
}

export interface Entrada {
  /** Número do passo, sempre crescente. */
  seq: number;
  x: number;
  y: number;
  acao?: Acao;
}

export interface Lote {
  entradas: Entrada[];
  /** Relógio do servidor, como o navegador o conhece, no último passo do lote. */
  tempo: number;
}

/** Arredonda a direção antes de usar, para o navegador prever com o mesmo número que o servidor vai receber. */
export function arredondar(intencao: Ponto): Ponto {
  const tamanho = Math.max(1, Math.sqrt(intencao.x * intencao.x + intencao.y * intencao.y));
  return { x: Math.round((intencao.x / tamanho) * FORCA), y: Math.round((intencao.y / tamanho) * FORCA) };
}

/** Deixa a ação do jeito que vai viajar. Mira no próprio pé vira um passo para baixo. */
export function arredondarAcao({ qual, mx, my, visto, noVazio }: Acao): Acao {
  const cabe = (n: number) => Math.round(Math.max(-MIRA_MAXIMA, Math.min(MIRA_MAXIMA, n)));
  const [x, y] = [cabe(mx), cabe(my)];
  return { qual, mx: x, my: x === 0 && y === 0 ? 1 : y, visto: Math.max(0, Math.round(visto)), ...(noVazio ? { noVazio } : {}) };
}

/** Intenção com força de 0 a 1 a partir dos inteiros da rede. */
export const intencaoDe = ({ x, y }: Ponto): Ponto => ({ x: x / FORCA, y: y / FORCA });

/** Na rede: número do primeiro passo, relógio, pares x e y em fila, e as ações com a posição delas no lote. */
export function codificarEntradas({ entradas, tempo }: Lote): unknown[] {
  return [
    entradas[0]?.seq ?? 0,
    Math.max(0, Math.round(tempo)),
    entradas.flatMap(({ x, y }) => [x, y]),
    ...entradas.flatMap(({ acao: a }, i) => (a ? [[i, a.qual, a.mx, a.my, a.visto, ...(a.noVazio ? [1] : [])]] : [])),
  ];
}

const inteiro = (n: unknown, de: number, ate: number): n is number => Number.isInteger(n) && (n as number) >= de && (n as number) <= ate;

/** Devolve null para qualquer coisa que não seja um lote bem formado. */
export function lerEntradas(bruto: unknown): Lote | null {
  if (!Array.isArray(bruto) || bruto.length < 3 || bruto.length > 3 + MAXIMO_POR_LOTE) return null;
  const [primeiro, tempo, pares, ...acoes] = bruto as unknown[];
  if (!inteiro(primeiro, 1, 0xffff_0000) || !inteiro(tempo, 0, 0xffff_ffff)) return null;
  if (!Array.isArray(pares) || pares.length < 2 || pares.length % 2 !== 0 || pares.length > MAXIMO_POR_LOTE * 2) return null;
  if (!pares.every((n) => inteiro(n, -FORCA, FORCA))) return null;
  const entradas: Entrada[] = [];
  for (let i = 0; i < pares.length; i += 2) entradas.push({ seq: primeiro + i / 2, x: pares[i] ?? 0, y: pares[i + 1] ?? 0 });
  for (const acao of acoes) {
    if (!Array.isArray(acao) || (acao.length !== 5 && !(acao.length === 6 && acao[5] === 1))) return null;
    const [onde, qual, mx, my, visto] = acao as unknown[];
    if (!inteiro(onde, 0, entradas.length - 1) || !inteiro(qual, 0, TOTAL_DE_ACOES - 1)) return null;
    if (!inteiro(mx, -MIRA_MAXIMA, MIRA_MAXIMA) || !inteiro(my, -MIRA_MAXIMA, MIRA_MAXIMA) || !inteiro(visto, 0, 0xffff_ffff)) return null;
    const entrada = entradas[onde];
    if (entrada) entrada.acao = { qual, mx, my, visto, ...(acao.length === 6 ? { noVazio: true } : {}) };
  }
  return { entradas, tempo };
}
