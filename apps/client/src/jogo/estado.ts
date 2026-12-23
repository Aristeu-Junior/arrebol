import { type Aparencia, type Fala, limparAparencia, type RespostaDaConta } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

const CHAVE = "arrebol.aparencia";
const FALAS_GUARDADAS = 60;

function lerAparencia(): Aparencia {
  try {
    return limparAparencia(JSON.parse(localStorage.getItem(CHAVE) ?? "null"));
  } catch {
    // Navegador sem armazenamento, ou dado estragado: começa do padrão.
    return limparAparencia(null);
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
  /** null enquanto o servidor não respondeu quem é a pessoa. */
  conta: RespostaDaConta | null;
  /** Código de resgate recém-criado, até a pessoa dizer que guardou. */
  codigo: string | null;
  /** Está no vale sem conta: nada fica guardado no servidor. */
  visitante: boolean;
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
  jaLutou: boolean;
  erro: string | null;
}

export const jogo = criarLoja<EstadoDoJogo>({
  tela: "titulo",
  conta: null,
  codigo: null,
  visitante: true,
  aparencia: lerAparencia(),
  conversa: [],
  pessoas: 1,
  voltando: false,
  painel: "nenhum",
  lugar: null,
  bloco: { x: 0, y: 0 },
  jaAndou: false,
  jaLutou: false,
  erro: null,
});

/** A roupa do personagem vai para o servidor pela conexão; a do visitante fica neste navegador. */
export function vestir(mudanca: Partial<Aparencia>) {
  const aparencia = limparAparencia({ ...jogo.ler().aparencia, ...mudanca });
  jogo.mudar({ aparencia });
  if (!jogo.ler().visitante) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(aparencia));
  } catch {
    // Sem armazenamento, a aparência vale só até fechar a página.
  }
}

/** Volta à roupa de visitante guardada neste navegador. */
export const roupaDeVisitante = lerAparencia;

let numero = 0;
export function anotarNaConversa(linha: Pick<Fala, "texto"> & { nome: string | null; minha?: boolean }) {
  numero += 1;
  const nova = { numero, nome: linha.nome, texto: linha.texto, minha: linha.minha ?? false };
  jogo.mudar({ conversa: [...jogo.ler().conversa, nova].slice(-FALAS_GUARDADAS) });
}
