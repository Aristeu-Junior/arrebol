import {
  ALCANCE_DA_PROSA, aoDerrotar, aoPisar, type Bolsa, codificarBolsa, lerPedido, type Mapa, morador, tratar, usarItem,
} from "@arrebol/shared";
import type { Luta } from "./Luta.ts";

const ENTRE_MACAS_MS = 30_000;
/** A cada quantas batidas se olha se alguém chegou aonde um objetivo pedia. */
const BATIDAS_POR_OLHADA = 5;

interface Conta {
  bolsa: Bolsa;
  /** Já pronta para viajar: só é refeita quando a bolsa muda. */
  texto: string;
  macaEm: number;
}

/**
 * Ouro, coisas, objetivos e o trato com os moradores. Não conhece rede nem banco:
 * quem a usa pega o texto da bolsa e o guarda ou envia.
 */
export class Convivio {
  private readonly contas = new Map<string, Conta>();
  private batidas = 0;

  constructor(
    private readonly luta: Luta,
    private readonly mapa: Mapa,
    private readonly acaso: () => number = Math.random,
  ) {
    luta.aoVencer = (heroi, bicho) => {
      const conta = this.contas.get(heroi.id);
      if (!conta) return;
      const { bolsa, ouro, item } = aoDerrotar(conta.bolsa, bicho.tipo, bicho.nivel, heroi.ficha.nivel, heroi.ficha.raca, this.acaso);
      if (ouro === 0) return;
      this.trocar(conta, bolsa);
      luta.anunciar({ t: "achou", em: heroi.id, ouro, item, ...bicho.posicao });
    };
  }

  entrar(id: string, bolsa: Bolsa) {
    this.contas.set(id, { bolsa, texto: codificarBolsa(bolsa), macaEm: -Infinity });
  }

  sair(id: string) {
    this.contas.delete(id);
  }

  bolsaDe(id: string): Bolsa | null {
    return this.contas.get(id)?.bolsa ?? null;
  }

  textoDe(id: string): string {
    return this.contas.get(id)?.texto ?? "";
  }

  avancar() {
    if (++this.batidas % BATIDAS_POR_OLHADA !== 0) return;
    for (const [id, conta] of this.contas) {
      const heroi = this.luta.herois.get(id);
      const vista = heroi?.corpo.corpo.vivo && aoPisar(conta.bolsa, heroi.corpo.posicao);
      if (vista) this.trocar(conta, vista);
    }
  }

  /** Um pedido a um morador. Devolve por que não deu, ou null se deu. */
  tratar(id: string, bruto: unknown): string | null {
    const [conta, heroi, pedido] = [this.contas.get(id), this.luta.herois.get(id), lerPedido(bruto)];
    if (!conta || !heroi || !pedido) return "Não entendi o pedido.";
    if (!heroi.corpo.corpo.vivo) return "Levante primeiro.";
    const { nome, onde } = morador(pedido.com);
    const { x, y } = heroi.corpo.posicao;
    // Uma folga além do alcance da tela: quem está andando chega aqui um pouco atrasado.
    if (Math.hypot(onde.x - x, onde.y - y) > ALCANCE_DA_PROSA * 1.4) return `Chegue mais perto de ${nome}.`;
    const trato = tratar(conta.bolsa, heroi.ficha.nivel, pedido);
    if ("recusa" in trato) return trato.recusa;
    this.trocar(conta, trato.bolsa);
    if (trato.experiencia) this.luta.premiar(heroi, trato.experiencia, onde);
    if (trato.bencao) this.luta.darBencao(heroi, trato.bencao);
    return null;
  }

  usar(id: string, bruto: unknown): string | null {
    const [conta, heroi] = [this.contas.get(id), this.luta.herois.get(id)];
    if (!conta || !heroi) return "Não entendi o pedido.";
    if (!heroi.corpo.corpo.vivo) return "Levante primeiro.";
    const usado = usarItem(conta.bolsa, bruto);
    if ("recusa" in usado) return usado.recusa;
    const { uso } = usado;
    if ("volta" in uso) {
      if (this.luta.lutando(heroi)) return "O fio não puxa ninguém no meio da luta.";
      heroi.corpo.parar();
      heroi.corpo.posicao = { ...this.mapa.nascer };
    } else {
      if (heroi.vida >= heroi.numeros.vida) return "Você está com a vida cheia.";
      if ("bencao" in uso) {
        if (heroi.bencaos.tem(uso.bencao)) return "Mastigue primeiro.";
        this.luta.darBencao(heroi, uso.bencao);
      } else {
        const falta = conta.macaEm + ENTRE_MACAS_MS - this.luta.agora;
        if (falta > 0) return `Outra maçã só daqui a ${Math.ceil(falta / 1000)} segundos.`;
        conta.macaEm = this.luta.agora;
        this.luta.curar(heroi, heroi.numeros.vida * uso.cura);
      }
    }
    this.trocar(conta, usado.bolsa);
    return null;
  }

  private trocar(conta: Conta, bolsa: Bolsa) {
    conta.bolsa = bolsa;
    conta.texto = codificarBolsa(bolsa);
  }
}
