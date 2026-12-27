import type { Direcao } from "./mundo/movimento.ts";

export const NOME_DO_JOGO = "Arrebol";

/**
 * Suba este número sempre que uma mudança impedir que um cliente antigo
 * converse com o servidor novo. Quem estiver com a versão velha aberta
 * recebe o aviso para recarregar a página.
 */
/**
 * Metade da área do mundo que o servidor conta a cada um, em pixels de arte.
 * A câmera nunca mostra além disto: ninguém pode surgir do nada no meio da tela.
 */
export const VISTA = { x: 1000, y: 620 } as const;

export const VERSAO_DO_PROTOCOLO = 14;

/** Sala em que todo mundo entra ao abrir a tela inicial. */
export const SALA_PORTAL = "portal";
/** O mundo. Quando enche, o servidor abre outra cópia sozinho. */
export const SALA_VALE = "vale";
export const PESSOAS_POR_VALE = 100;

export const Mensagem = {
  Ping: "ping",
  Pong: "pong",
  /** Navegador pede para andar e lutar. Formato em `rede/entrada.ts`. */
  Andar: "andar",
  Vestir: "vestir",
  /** Pontos para pôr em cada atributo. */
  Distribuir: "distribuir",
  /** Devolve todos os pontos. */
  Redistribuir: "redistribuir",
  /** Acende um nó da árvore. */
  Aprender: "aprender",
  /** O golpe comum e as habilidades das duas páginas que a pessoa quer nos botões. */
  Barra: "barra",
  /** Só visitante: experimentar outra classe. */
  TrocarClasse: "trocar-classe",
  /** Aceitar, entregar, comprar, vender ou amolar: um `Pedido` a um morador. */
  Tratar: "tratar",
  /** O nome do item a usar. */
  Usar: "usar",
  /** Vestir, tirar ou jogar fora uma peça: uma `Troca`. */
  Equipar: "equipar",
  /** Ir a uma região já conhecida, pelo nome curto dela, ou "vila". */
  Viajar: "viajar",
  /** Ida: o texto. Volta: uma `Fala`. */
  Falar: "falar",
  /** Lista de `Evento` da luta, só do que está perto. */
  Eventos: "eventos",
  /** Recado do servidor só para uma pessoa. */
  Recado: "recado",
} as const;

/** Código devolvido quando o cliente está desatualizado. */
export const ERRO_VERSAO = 4426;
/** O passe de entrada não vale, já foi usado ou venceu. */
export const ERRO_PASSE = 4401;
/** A mesma conta entrou no mundo por outro aparelho. */
export const SUBSTITUIDO = 4409;

export interface OpcoesDeEntrada {
  protocolo: number;
}

export interface OpcoesDoVale extends OpcoesDeEntrada {
  /** Entrada com personagem salvo. Sem passe, entra como visitante. */
  passe?: string;
  /** Aparência e classe só valem para visitante. */
  aparencia?: string;
  classe?: string;
}

/** Estado público da sala portal, como o cliente o enxerga. */
export interface EstadoDoPortal {
  online: number;
}

/** O mundo é atualizado e enviado vinte vezes por segundo. */
export const BATIDA_MS = 50;

/** Posições viajam em oitavos de pixel, para caber em dois bytes. */
export const ESCALA_DA_POSICAO = 8;

export const DIRECOES: readonly Direcao[] = ["cima", "esquerda", "baixo", "direita"];

/** Uma pessoa como o navegador a recebe. Só chega quem está por perto. */
export interface JogadorNaRede {
  nome: string;
  /** Joga sem conta: nada dele fica guardado. */
  visitante: boolean;
  aparencia: string;
  x: number;
  y: number;
  direcao: number;
  classe: number;
  nivel: number;
  vida: number;
  vidaMaxima: number;
  escudo: number;
  /** Um bit por bênção, na ordem de `NOMES_DE_BENCAO`. */
  bencaos: number;
  /** Um bit por elemento, na ordem de `ELEMENTOS`. */
  marcas: number;
  /** O caminho da árvore em que mais avançou, de 1 a 3, ou 0. Dá a cor do golpe comum. */
  caminho: number;
  /** A conexão caiu, mas ainda pode voltar. */
  ausente: boolean;
  /** Último passo já aceito pelo servidor. Só o dono recebe. */
  ultimo?: number;
  /** Estado completo, sem arredondar, para a previsão do dono bater exatamente. Ver `combate/corpo.ts`. */
  corpo?: string;
  /** Experiência e pontos, em texto. Só o dono recebe. Ver `lerFicha`. */
  ficha?: string;
  /** Ouro, coisas e objetivos, em texto. Só o dono recebe. Ver `lerBolsa`. */
  bolsa?: string;
}

export interface BichoNaRede {
  /** Posição em `TIPOS_DE_BICHO`. */
  tipo: number;
  nivel: number;
  x: number;
  y: number;
  direcao: number;
  vida: number;
  marcas: number;
  /** Posição em `ESTADOS_DO_BICHO`. */
  estado: number;
}

export const ESTADOS_DO_BICHO = ["solto", "preparando", "golpeando", "morto"] as const;
export type EstadoDoBicho = (typeof ESTADOS_DO_BICHO)[number];

export interface EstadoDoVale {
  /** Relógio do servidor, em milissegundos desde que a sala abriu. */
  tempo: number;
  pessoas: number;
  jogadores: ReadonlyMap<string, JogadorNaRede>;
  bichos: ReadonlyMap<string, BichoNaRede>;
}

export interface Fala {
  de: string;
  nome: string;
  texto: string;
}

/** Até onde a voz chega, em pixels: mais ou menos a tela de quem fala. */
export const ALCANCE_DA_VOZ = 448;

export interface RespostaDeStatus {
  ok: true;
  jogo: string;
  protocolo: number;
  online: number;
  ligadoHaSegundos: number;
}

/** Valida o que chega da rede: nunca confie no cliente. */
export function protocoloCompativel(opcoes: unknown): boolean {
  return (
    typeof opcoes === "object" &&
    opcoes !== null &&
    (opcoes as Partial<OpcoesDeEntrada>).protocolo === VERSAO_DO_PROTOCOLO
  );
}
