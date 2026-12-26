import { DISTANCIAS, type Distancia } from "../cena/zoom.ts";
import { criarLoja } from "./loja.ts";

/** Gostos de cada um sobre como a luta aparece. Ficam só neste navegador. */
export interface Ajustes {
  /** De quão longe a câmera olha o mundo. */
  distancia: Distancia;
  /** Tremor da câmera, de 0 (nenhum) a 2 (inteiro). */
  tremor: 0 | 1 | 2;
  /** Pausa curtinha quando um golpe forte acerta. */
  pausa: boolean;
  numeros: "todos" | "importantes" | "nenhum";
  /** Faíscas, fumaça e brilho dos golpes, de 0 (nenhum) a 2 (tudo). */
  particulas: 0 | 1 | 2;
  /** Golpes de quem não é você. */
  outros: "apagados" | "inteiros" | "escondidos";
  /** Apaga menus e nomes enquanto se luta. */
  telaLimpa: boolean;
}

const CHAVE = "arrebol.ajustes";
export const OPCOES_DOS_AJUSTES = {
  distancia: DISTANCIAS,
  tremor: [2, 1, 0],
  pausa: [true, false],
  numeros: ["todos", "importantes", "nenhum"],
  particulas: [2, 1, 0],
  outros: ["apagados", "inteiros", "escondidos"],
  telaLimpa: [true, false],
} as const satisfies { [K in keyof Ajustes]: readonly Ajustes[K][] };

/** Quem pediu menos movimento ao sistema começa sem tremor e sem pausa. */
export const padraoDosAjustes = (calmo: boolean): Ajustes => ({ distancia: "normal", tremor: calmo ? 0 : 2, pausa: !calmo, numeros: "todos", particulas: 2, outros: "apagados", telaLimpa: true });

export function limparAjustes(bruto: unknown, calmo: boolean): Ajustes {
  const dado = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>;
  const padrao = padraoDosAjustes(calmo);
  return Object.fromEntries(
    Object.entries(OPCOES_DOS_AJUSTES).map(([chave, opcoes]) => [chave, (opcoes as readonly unknown[]).includes(dado[chave]) ? dado[chave] : padrao[chave as keyof Ajustes]]),
  ) as unknown as Ajustes;
}

const querCalma = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function lerGuardados(): Ajustes {
  try {
    return limparAjustes(JSON.parse(localStorage.getItem(CHAVE) ?? "null"), querCalma());
  } catch {
    return padraoDosAjustes(querCalma());
  }
}

export const ajustes = criarLoja<Ajustes>(typeof localStorage === "undefined" ? padraoDosAjustes(false) : lerGuardados());

/** Um passo da câmera: para mais perto (-1) ou para mais longe (1). */
export function andarComACamera(passo: 1 | -1) {
  const nova = DISTANCIAS[DISTANCIAS.indexOf(ajustes.ler().distancia) + passo];
  if (nova) ajustar({ distancia: nova });
}

export function ajustar(mudanca: Partial<Ajustes>) {
  ajustes.mudar(mudanca);
  try {
    localStorage.setItem(CHAVE, JSON.stringify(ajustes.ler()));
  } catch {
    // Sem armazenamento, valem até fechar a página.
  }
}
