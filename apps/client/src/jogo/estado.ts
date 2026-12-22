import { type Aparencia, limparAparencia } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

const CHAVE = "arrebol.aparencia";

function lerAparencia(): Aparencia {
  try {
    return limparAparencia(JSON.parse(localStorage.getItem(CHAVE) ?? "null"));
  } catch {
    // Navegador sem armazenamento, ou dado estragado: começa do padrão.
    return limparAparencia(null);
  }
}

export interface EstadoDoJogo {
  tela: "titulo" | "carregando" | "mundo";
  aparencia: Aparencia;
  painel: "nenhum" | "espelho" | "creditos";
  /** Nome do lugar em que o personagem está, ou null fora de qualquer lugar com nome. */
  lugar: string | null;
  bloco: { x: number; y: number };
  jaAndou: boolean;
  erro: string | null;
}

export const jogo = criarLoja<EstadoDoJogo>({
  tela: "titulo",
  aparencia: lerAparencia(),
  painel: "nenhum",
  lugar: null,
  bloco: { x: 0, y: 0 },
  jaAndou: false,
  erro: null,
});

/** Até a fase 4 trazer as contas, a aparência fica guardada neste navegador. */
export function vestir(mudanca: Partial<Aparencia>) {
  const aparencia = limparAparencia({ ...jogo.ler().aparencia, ...mudanca });
  jogo.mudar({ aparencia });
  try {
    localStorage.setItem(CHAVE, JSON.stringify(aparencia));
  } catch {
    // Sem armazenamento, a aparência vale só até fechar a página.
  }
}
