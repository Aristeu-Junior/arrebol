export const TAMANHO_DA_FALA = 120;
export const TAMANHO_DO_NOME = { minimo: 2, maximo: 16 } as const;

/** Tira caracteres invisíveis e de controle, que servem para bagunçar a tela ou fingir ser outra pessoa. */
function normalizar(bruto: unknown): string {
  if (typeof bruto !== "string") return "";
  return bruto
    .slice(0, 2000)
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, " ")
    // Pilhas de acentos que escorrem por cima das outras linhas.
    .replace(/(\p{M}{2})\p{M}+/gu, "$1")
    .replace(/\s+/gu, " ")
    .trim();
}

const cortar = (texto: string, maximo: number) => [...texto].slice(0, maximo).join("").trim();

/** Fala pronta para mostrar, ou null se não sobrar nada. */
export function limparFala(bruto: unknown): string | null {
  return cortar(normalizar(bruto), TAMANHO_DA_FALA) || null;
}

/** Nome válido, ou null. Aceita letras latinas com qualquer acento, números, espaço, hífen e apóstrofo. */
export function limparNome(bruto: unknown): string | null {
  const nome = cortar(normalizar(bruto).replace(/[^\p{Script=Latin}\p{M}0-9 '-]/gu, "").replace(/\s+/gu, " ").trim(), TAMANHO_DO_NOME.maximo);
  return [...nome].length >= TAMANHO_DO_NOME.minimo && /\p{L}/u.test(nome) ? nome : null;
}
