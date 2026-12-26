import { type Client, Room, ServerError } from "@colyseus/core";
import { type SchemaType, schema, t } from "@colyseus/schema";
import { ERRO_VERSAO, Mensagem, protocoloCompativel } from "@arrebol/shared";

export const EstadoPortal = schema({ online: t.uint16().default(0) }, "EstadoPortal");
export type EstadoPortal = SchemaType<typeof EstadoPortal>;

/**
 * Sala da tela inicial. Existe para provar que a conexão em tempo real está
 * de pé e para mostrar quantas pessoas estão com o jogo aberto.
 */
export class Portal extends Room<{ state: EstadoPortal }> {
  override state = new EstadoPortal();
  override maxClients = 500;
  override maxMessagesPerSecond = 10;

  override messages = {
    [Mensagem.Ping]: (cliente: Client) => {
      cliente.send(Mensagem.Pong);
    },
  };

  override onAuth(_cliente: Client, opcoes: unknown) {
    if (!protocoloCompativel(opcoes)) {
      throw new ServerError(ERRO_VERSAO, "versao-desatualizada");
    }
    return true;
  }

  override onJoin() {
    this.atualizarContagem();
  }

  override onLeave() {
    this.atualizarContagem();
  }

  private atualizarContagem() {
    this.state.online = this.clients.length;
  }
}
