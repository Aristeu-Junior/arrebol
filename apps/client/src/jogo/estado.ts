import { type Aparencia, type Fala, limparAparencia, limparNome } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

const CHAVE = "arrebol.aparencia";
const CHAVE_DO_NOME = "arrebol.nome";
const FALAS_GUARDADAS = 60;

function lerAparencia(): Aparencia {
  try {
    return limparAparencia(JSON.parse(localStorage.getItem(CHAVE) ?? "null"));
  } catch {
    // Navegador sem armazenamento, ou dado estragado: começa do padrão.
    return limparAparencia(null);
  }
}

function lerNome(): string {
  try {
    return limparNome(localStorage.getItem(CHAVE_DO_NOME)) ?? "";
  } catch {
    return "";
  }
}

export interface LinhaDaConversa {
  numero: number;
  /** null quando é um recado do jogo. */
  nome: string | null;
  texto: string;
  minha: boolean;
}

export interface EstadoDoJogo {
  tela: "titulo" | "carregando" | "mundo";
  nome: string;
  aparencia: Aparencia;
  conversa: readonly LinhaDaConversa[];
  /** Quantas pessoas estão neste vale. */
  pessoas: number;
  /** A conexão caiu e o jogo está tentando voltar. */
  voltando: boolean;
  painel: "nenhum" | "espelho" | "creditos";
  /** Nome do lugar em que o personagem está, ou null fora de qualquer lugar com nome. */
  lugar: string | null;
  bloco: { x: number; y: number };
  jaAndou: boolean;
  erro: string | null;
}

export const jogo = criarLoja<EstadoDoJogo>({
  tela: "titulo",
  nome: lerNome(),
  aparencia: lerAparencia(),
  conversa: [],
  pessoas: 1,
  voltando: false,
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

/** Guarda o nome para a próxima visita. Contas de verdade chegam na fase 4. */
export function chamarSe(nome: string) {
  jogo.mudar({ nome });
  try {
    localStorage.setItem(CHAVE_DO_NOME, nome);
  } catch {
    // Sem armazenamento, o nome vale só até fechar a página.
  }
}

let numero = 0;
export function anotarNaConversa(linha: Pick<Fala, "texto"> & { nome: string | null; minha?: boolean }) {
  numero += 1;
  const nova = { numero, nome: linha.nome, texto: linha.texto, minha: linha.minha ?? false };
  jogo.mudar({ conversa: [...jogo.ler().conversa, nova].slice(-FALAS_GUARDADAS) });
}
