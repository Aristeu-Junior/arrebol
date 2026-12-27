import { APARAR, ESQUIVA, PULO, RACIAL } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

/**
 * Teclas de cada ação, pelo lugar delas no teclado (`KeyboardEvent.code`): funcionam igual
 * em teclado brasileiro, americano ou francês.
 */
export const ACOES = {
  cima: { nome: "Andar para cima", padrao: ["KeyW", "ArrowUp"] },
  esquerda: { nome: "Andar para a esquerda", padrao: ["KeyA", "ArrowLeft"] },
  baixo: { nome: "Andar para baixo", padrao: ["KeyS", "ArrowDown"] },
  direita: { nome: "Andar para a direita", padrao: ["KeyD", "ArrowRight"] },
  golpe: { nome: "Golpe comum", padrao: ["KeyJ", ""] },
  h1: { nome: "Habilidade 1", padrao: ["Digit1", "KeyQ"] },
  h2: { nome: "Habilidade 2", padrao: ["Digit2", "KeyE"] },
  h3: { nome: "Habilidade 3", padrao: ["Digit3", "KeyR"] },
  h4: { nome: "Habilidade 4", padrao: ["Digit4", "KeyT"] },
  h5: { nome: "Habilidade 5", padrao: ["Digit5", "KeyG"] },
  h6: { nome: "Habilidade 6", padrao: ["Digit6", ""] },
  h7: { nome: "Habilidade 7", padrao: ["Digit7", ""] },
  h8: { nome: "Habilidade 8", padrao: ["Digit8", ""] },
  h9: { nome: "Habilidade 9", padrao: ["Digit9", ""] },
  h10: { nome: "Habilidade 10", padrao: ["Digit0", ""] },
  pagina: { nome: "Trocar as duas fileiras", padrao: ["KeyZ", ""] },
  raca: { nome: "Habilidade da raça", padrao: ["KeyF", ""] },
  esquiva: { nome: "Esquivar", padrao: ["ShiftLeft", "KeyV"] },
  aparar: { nome: "Aparar", padrao: ["KeyU", ""] },
  pulo: { nome: "Pular", padrao: ["Space", ""] },
  alvo: { nome: "Trocar de alvo", padrao: ["Tab", ""] },
  conversar: { nome: "Falar com morador", padrao: ["KeyX", ""] },
  comer: { nome: "Comer", padrao: ["KeyH", ""] },
  mochila: { nome: "Mochila", padrao: ["KeyB", "KeyI"] },
  ficha: { nome: "Personagem", padrao: ["KeyC", ""] },
  habilidades: { nome: "Habilidades", padrao: ["KeyK", ""] },
  diario: { nome: "Diário", padrao: ["KeyL", ""] },
  mapa: { nome: "Mapa", padrao: ["KeyM", ""] },
} as const satisfies Record<string, { nome: string; padrao: readonly [string, string] }>;

export type AcaoDeTecla = keyof typeof ACOES;
export type Teclas = Record<AcaoDeTecla, readonly [string, string]>;
export const LISTA_DE_ACOES = Object.keys(ACOES) as AcaoDeTecla[];

/** Número da ação de luta ligada a cada tecla. */
export const LUTA_DA_ACAO: Partial<Record<AcaoDeTecla, number>> = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6, h7: 7, h8: 8, h9: 9, h10: 10, raca: RACIAL, esquiva: ESQUIVA, aparar: APARAR, pulo: PULO };

const CHAVE = "arrebol.teclas";
export const PADRAO = Object.fromEntries(LISTA_DE_ACOES.map((a) => [a, ACOES[a].padrao])) as Teclas;

/** Por que uma tecla não pode ser usada, ou null se pode. */
export function recusaDaTecla(codigo: string): string | null {
  if (/^(Control|Meta|Alt|OS)/.test(codigo)) {
    return "Ctrl, Alt e a tecla do Windows pertencem ao navegador: Ctrl+W, por exemplo, fecharia o jogo enquanto você anda para cima.";
  }
  if (/^(Escape|Enter|NumpadEnter|F\d+|CapsLock|Unidentified|)$/.test(codigo)) return "Essa tecla já tem outra função. Escolha outra.";
  return null;
}

export function limparTeclas(bruto: unknown): Teclas {
  const dado = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>;
  const lida = (acao: AcaoDeTecla): readonly [string, string] | null => {
    const par = dado[acao];
    const serve = Array.isArray(par) && par.length === 2 && par.every((c) => typeof c === "string" && c.length < 24 && (c === "" || !recusaDaTecla(c)));
    return serve ? [par[0], par[1]] : null;
  };
  const escolhidas = new Set(LISTA_DE_ACOES.flatMap((acao) => lida(acao) ?? []));
  // Uma ação nova no jogo não toma a tecla que a pessoa já tinha dado a outra.
  const deFabrica = (acao: AcaoDeTecla) => PADRAO[acao].map((c) => (escolhidas.has(c) ? "" : c));
  return Object.fromEntries(LISTA_DE_ACOES.map((acao) => [acao, lida(acao) ?? deFabrica(acao)])) as unknown as Teclas;
}

function lerGuardadas(): Teclas {
  try {
    return limparTeclas(JSON.parse(localStorage.getItem(CHAVE) ?? "null"));
  } catch {
    return PADRAO;
  }
}

export const teclas = criarLoja<Teclas>(typeof localStorage === "undefined" ? PADRAO : lerGuardadas());

/** Põe a tecla nesta ação e a tira de onde estava: uma tecla nunca faz duas coisas. */
export function trocarTecla(atuais: Teclas, acao: AcaoDeTecla, lado: 0 | 1, codigo: string): Teclas {
  const novas = Object.fromEntries(LISTA_DE_ACOES.map((a) => [a, atuais[a].map((c) => (c === codigo ? "" : c))])) as unknown as Record<AcaoDeTecla, [string, string]>;
  novas[acao][lado] = codigo;
  return novas;
}

export function guardarTeclas(novas: Teclas) {
  teclas.mudar(novas);
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novas));
  } catch {
    // Sem armazenamento, valem até fechar a página.
  }
}

export const acaoDa = (codigo: string, atuais: Teclas = teclas.ler()): AcaoDeTecla | null =>
  LISTA_DE_ACOES.find((a) => atuais[a].includes(codigo)) ?? null;

const NOMES: Record<string, string> = {
  Space: "Espaço", ShiftLeft: "Shift", ShiftRight: "Shift dir.", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Tab: "Tab",
  Backspace: "Apagar", Semicolon: "Ç", Comma: ",", Period: ".", Slash: ";", IntlRo: "/", Quote: "~", BracketLeft: "´", BracketRight: "[", Backquote: "'", Minus: "-",
  Equal: "=", IntlBackslash: "\\", Backslash: "]",
};
export const nomeDaTecla = (codigo: string): string =>
  NOMES[codigo] ?? codigo.replace(/^Key|^Digit/, "").replace(/^Numpad/, "Num ");
/** A tecla que aparece no botão da barra. */
export const teclaDe = (acao: AcaoDeTecla, atuais: Teclas): string => nomeDaTecla(atuais[acao][0] || atuais[acao][1]);
