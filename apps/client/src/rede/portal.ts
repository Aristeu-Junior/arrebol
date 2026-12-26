import { Client, type Room } from "@colyseus/sdk";
import { ERRO_VERSAO, type EstadoDoPortal, Mensagem, SALA_PORTAL, VERSAO_DO_PROTOCOLO } from "@arrebol/shared";

export type Conexao =
  | { situacao: "conectando"; demorando: boolean }
  | { situacao: "online"; pessoas: number; latencia: number | null }
  | { situacao: "fora"; tentaDeNovoEm: number }
  | { situacao: "desatualizado" };

const INTERVALO_DO_PING = 4000;
const AVISO_DE_DEMORA = 5000;
const ESPERAS = [2, 4, 8, 15, 30];

export function endereco(): string {
  const { protocol, hostname, origin } = window.location;
  return import.meta.env.DEV ? `${protocol}//${hostname}:2567` : origin;
}

/** Mantém a conexão com a tela inicial viva e avisa a interface a cada mudança. */
export class ConexaoDoPortal {
  private atual: Conexao = { situacao: "conectando", demorando: false };
  private readonly ouvintes = new Set<() => void>();
  private tentativa = 0;
  private iniciada = false;

  readonly ler = () => this.atual;

  readonly ouvir = (ouvinte: () => void) => {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  };

  iniciar() {
    if (this.iniciada) return;
    this.iniciada = true;
    void this.conectar();
  }

  private mudar(nova: Conexao) {
    this.atual = nova;
    for (const ouvinte of this.ouvintes) ouvinte();
  }

  private async conectar() {
    this.mudar({ situacao: "conectando", demorando: false });
    // Na hospedagem gratuita o servidor dorme; acordar leva cerca de um minuto.
    const demora = setTimeout(() => this.mudar({ situacao: "conectando", demorando: true }), AVISO_DE_DEMORA);
    try {
      const sala = await new Client(endereco()).joinOrCreate<EstadoDoPortal>(SALA_PORTAL, {
        protocolo: VERSAO_DO_PROTOCOLO,
      });
      clearTimeout(demora);
      this.tentativa = 0;
      this.acompanhar(sala);
    } catch (erro) {
      clearTimeout(demora);
      if ((erro as { code?: number }).code === ERRO_VERSAO) this.mudar({ situacao: "desatualizado" });
      else this.agendarNovaTentativa();
    }
  }

  private acompanhar(sala: Room<any, EstadoDoPortal>) {
    // Quem refaz a conexão é esta classe, para a tela sempre contar a verdade.
    sala.reconnection.enabled = false;
    let latencia: number | null = null;
    let pessoas = 1;
    let enviadoEm = 0;

    const publicar = () => this.mudar({ situacao: "online", pessoas, latencia });
    const pingar = () => {
      enviadoEm = performance.now();
      sala.send(Mensagem.Ping);
    };

    sala.onStateChange((estado) => {
      pessoas = Math.max(1, estado.online);
      publicar();
    });
    sala.onMessage(Mensagem.Pong, () => {
      latencia = Math.round(performance.now() - enviadoEm);
      publicar();
    });

    const relogio = setInterval(pingar, INTERVALO_DO_PING);
    sala.onLeave(() => {
      clearInterval(relogio);
      this.agendarNovaTentativa();
    });

    publicar();
    pingar();
  }

  private agendarNovaTentativa() {
    let falta = ESPERAS[Math.min(this.tentativa, ESPERAS.length - 1)] ?? 30;
    this.tentativa += 1;
    this.mudar({ situacao: "fora", tentaDeNovoEm: falta });
    const relogio = setInterval(() => {
      falta -= 1;
      if (falta > 0) return this.mudar({ situacao: "fora", tentaDeNovoEm: falta });
      clearInterval(relogio);
      void this.conectar();
    }, 1000);
  }
}
