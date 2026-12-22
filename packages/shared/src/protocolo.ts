import type { Direcao } from "./mundo/movimento.ts";

export const NOME_DO_JOGO = "Arrebol";

/**
 * Suba este número sempre que uma mudança impedir que um cliente antigo
 * converse com o servidor novo. Quem estiver com a versão velha aberta
 * recebe o aviso para recarregar a página.
 */
export const VERSAO_DO_PROTOCOLO = 2;

/** Sala em que todo mundo entra ao abrir a tela inicial. */
export const SALA_PORTAL = "portal";
/** O mundo. Quando enche, o servidor abre outra cópia sozinho. */
export const SALA_VALE = "vale";
export const PESSOAS_POR_VALE = 100;

export const Mensagem = {
  Ping: "ping",
  Pong: "pong",
  /** Navegador pede para andar. Formato em `rede/entrada.ts`. */
  Andar: "andar",
  Vestir: "vestir",
  /** Ida: o texto. Volta: uma `Fala`. */
  Falar: "falar",
  /** Recado do servidor só para uma pessoa. */
  Recado: "recado",
} as const;

/** Código devolvido quando o cliente está desatualizado. */
export const ERRO_VERSAO = 4426;

export interface OpcoesDeEntrada {
  protocolo: number;
}

export interface OpcoesDoVale extends OpcoesDeEntrada {
  nome: string;
  aparencia: string;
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
  aparencia: string;
  x: number;
  y: number;
  direcao: number;
  /** A conexão caiu, mas ainda pode voltar. */
  ausente: boolean;
  /** Último passo já aceito pelo servidor. Só o dono recebe. */
  ultimo?: number;
  /** Posição sem arredondar, para a previsão do dono bater exatamente. */
  exataX?: number;
  exataY?: number;
}

export interface EstadoDoVale {
  /** Relógio do servidor, em milissegundos desde que a sala abriu. */
  tempo: number;
  pessoas: number;
  jogadores: ReadonlyMap<string, JogadorNaRede>;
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
