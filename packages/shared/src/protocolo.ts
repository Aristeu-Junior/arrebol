export const NOME_DO_JOGO = "Arrebol";

/**
 * Suba este número sempre que uma mudança impedir que um cliente antigo
 * converse com o servidor novo. Quem estiver com a versão velha aberta
 * recebe o aviso para recarregar a página.
 */
export const VERSAO_DO_PROTOCOLO = 1;

/** Sala em que todo mundo entra ao abrir a tela inicial. */
export const SALA_PORTAL = "portal";

export const Mensagem = {
  Ping: "ping",
  Pong: "pong",
} as const;

/** Código devolvido quando o cliente está desatualizado. */
export const ERRO_VERSAO = 4426;

export interface OpcoesDeEntrada {
  protocolo: number;
}

/** Estado público da sala portal, como o cliente o enxerga. */
export interface EstadoDoPortal {
  online: number;
}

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
