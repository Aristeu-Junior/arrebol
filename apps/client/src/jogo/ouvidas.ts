import { type NomeDeMorador, NOMES_DE_MORADOR } from "@arrebol/shared";

/** O que cada morador já disse a quem joga neste navegador, do mais antigo ao mais novo. Serve só para ninguém se repetir. */
const CHAVE = "arrebol.ouvidas";
const GUARDADAS = 80;
type Ouvidas = Partial<Record<NomeDeMorador, readonly string[]>>;

export function limparOuvidas(bruto: unknown): Ouvidas {
  const dado = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>;
  return Object.fromEntries(NOMES_DE_MORADOR.flatMap((m) => (Array.isArray(dado[m]) ? [[m, dado[m].filter((id): id is string => typeof id === "string").slice(-GUARDADAS)]] : [])));
}

function lerGuardadas(): Ouvidas {
  try {
    return limparOuvidas(JSON.parse(localStorage.getItem(CHAVE) ?? "null"));
  } catch {
    return {};
  }
}

let todas: Ouvidas | null = null;
export const ouvidasDe = (quem: NomeDeMorador): readonly string[] => (todas ??= lerGuardadas())[quem] ?? [];

export function guardarOuvida(quem: NomeDeMorador, id: string) {
  // Repetida volta ao fim da fila: o que conta é quando foi dita pela última vez.
  todas = { ...todas, [quem]: [...ouvidasDe(quem).filter((o) => o !== id), id].slice(-GUARDADAS) };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(todas));
  } catch {
    // Sem armazenamento, vale até fechar a página.
  }
}
