import { type Aparencia, type Bolsa, bolsaNova, type Classe, emAndamento, type NomeDeHabilidade, type NomeDeItem, type NomeDeMorador, type NomeDeObjetivo, ehClasse, type Fala, type Ficha, fichaNova, limparAparencia, mostrar, type RespostaDaConta, vestirClasse } from "@arrebol/shared";
import { criarLoja } from "./loja.ts";

const CHAVE = "arrebol.aparencia";
const CHAVE_DA_CLASSE = "arrebol.classe";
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

export type Painel = "nenhum" | "menu" | "espelho" | "creditos" | "ficha" | "habilidades" | "botoes" | "mapa" | "teclas" | "ajustes" | "mochila" | "diario";

/** Uma habilidade, ou as duas de um combo, para o personagem mostrar sem lutar de verdade. */
export interface Demonstracao {
  nomes: readonly NomeDeHabilidade[];
  combo: string | null;
}

export interface EstadoDoJogo {
  tela: "titulo" | "carregando" | "mundo";
  /** null enquanto o servidor não respondeu quem é a pessoa. */
  conta: RespostaDaConta | null;
  /** Código de resgate recém-criado, até a pessoa dizer que guardou. */
  codigo: string | null;
  /** Está no vale sem conta: nada fica guardado no servidor. */
  visitante: boolean;
  /** Nome do personagem, ou null para visitante. */
  nome: string | null;
  aparencia: Aparencia;
  conversa: readonly LinhaDaConversa[];
  /** Quantas pessoas estão neste vale. */
  pessoas: number;
  /** A conexão caiu e o jogo está tentando voltar. */
  voltando: boolean;
  /** Classe, nível, experiência e atributos, como o servidor os conhece. */
  ficha: Ficha;
  /** Ouro, coisas e objetivos, como o servidor os conhece. */
  bolsa: Bolsa;
  /** O objetivo que a tela aponta. */
  escolhido: NomeDeObjetivo | null;
  /** Morador ao alcance da voz. */
  perto: NomeDeMorador | null;
  /** Morador com quem se conversa agora. */
  prosa: NomeDeMorador | null;
  painel: Painel;
  /** O que o personagem está mostrando, depois de aprender na árvore. */
  demonstracao: Demonstracao | null;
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
  nome: null,
  aparencia: lerAparencia(),
  ficha: fichaNova("guardiao", "humano"),
  conversa: [],
  pessoas: 1,
  voltando: false,
  bolsa: bolsaNova(),
  escolhido: null,
  perto: null,
  prosa: null,
  painel: "nenhum",
  demonstracao: null,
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
  if (jogo.ler().visitante) guardarVisitante(aparencia, null);
}

/** O visitante mora só neste navegador. */
export function guardarVisitante(aparencia: Aparencia, classe: Classe | null) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(aparencia));
    if (classe) localStorage.setItem(CHAVE_DA_CLASSE, classe);
  } catch {
    // Sem armazenamento, a aparência vale só até fechar a página.
  }
}

/** Volta à roupa de visitante guardada neste navegador. */
export const roupaDeVisitante = lerAparencia;

/** Classe escolhida da última vez como visitante, ou null se é a primeira. */
export function classeDeVisitante(): Classe | null {
  try {
    const guardada = localStorage.getItem(CHAVE_DA_CLASSE);
    return ehClasse(guardada) ? guardada : null;
  } catch {
    return null;
  }
}

/** Como o personagem aparece de verdade: a arma é a da classe. */
export const comoAparece = ({ aparencia, ficha }: Pick<EstadoDoJogo, "aparencia" | "ficha">) => ({ ...vestirClasse(aparencia, ficha.classe), veste: mostrar(ficha.vestido ?? {}) });

/** O que a pessoa escolheu seguir, ou o primeiro da lista. */
export const seguindo = ({ bolsa, escolhido }: Pick<EstadoDoJogo, "bolsa" | "escolhido">): NomeDeObjetivo | null =>
  escolhido && bolsa.ativos[escolhido] !== undefined ? escolhido : (emAndamento(bolsa)[0] ?? null);

/** O que se come ao apertar a tecla: pão primeiro, porque a maçã é cara. */
export const comidaDe = (bolsa: Bolsa): NomeDeItem | null => (["pao", "maca"] as const).find((c) => (bolsa.itens[c] ?? 0) > 0) ?? null;

let numero = 0;
export function anotarNaConversa(linha: Pick<Fala, "texto"> & { nome: string | null; minha?: boolean }) {
  numero += 1;
  const nova = { numero, nome: linha.nome, texto: linha.texto, minha: linha.minha ?? false };
  jogo.mudar({ conversa: [...jogo.ler().conversa, nova].slice(-FALAS_GUARDADAS) });
}
