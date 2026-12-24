import {
  acertarVestido, ALCANCE_DA_PROSA, aoChegar, entradaDe, pontoAlcancavel, aoDerrotar, aoPisar, type Bolsa, codificarBolsa, lerPedido, lerTroca, limparPeca, PECAS_NA_MOCHILA, type Mapa, morador, mostrar, trocarPeca, tratar, usarItem,
} from "@arrebol/shared";
import type { Luta } from "./Luta.ts";

const ENTRE_MACAS_MS = 30_000;
/** A cada quantas batidas se olha se alguém chegou aonde um objetivo pedia. */
const BATIDAS_POR_OLHADA = 5;

interface Conta {
  bolsa: Bolsa;
  /** Já pronta para viajar: só é refeita quando a bolsa muda. */
  texto: string;
  /** O que aparece no corpo. */
  veste: string;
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
      const { bolsa, ouro, item, peca } = aoDerrotar(conta.bolsa, bicho.tipo, bicho.nivel, heroi.ficha, this.acaso);
      if (ouro === 0) return;
      this.trocar(conta, bolsa);
      luta.anunciar({ t: "achou", em: heroi.id, ouro, item, peca: peca && { molde: peca.molde, raridade: peca.raridade }, ...bicho.posicao });
    };
  }

  entrar(id: string, bolsa: Bolsa) {
    this.contas.set(id, { bolsa, texto: codificarBolsa(bolsa), veste: mostrar(bolsa.vestido), macaEm: -Infinity });
    this.aoTrocarDeClasse(id);
  }

  /** Confere se a arma ainda serve e põe na luta o que está vestido. */
  aoTrocarDeClasse(id: string) {
    const [conta, heroi] = [this.contas.get(id), this.luta.herois.get(id)];
    if (!conta || !heroi) return;
    this.trocar(conta, acertarVestido(conta.bolsa, heroi.ficha.classe));
    this.luta.equipar(heroi, conta.bolsa.vestido);
  }

  /** Põe peças na mochila, já conferidas. Serve à versão de teste e aos testes. */
  dar(id: string, brutas: readonly unknown[]) {
    const conta = this.contas.get(id);
    if (conta) this.trocar(conta, { ...conta.bolsa, pecas: [...conta.bolsa.pecas, ...brutas.flatMap((b) => limparPeca(b) ?? [])].slice(-PECAS_NA_MOCHILA) });
  }

  /** O que os outros veem no corpo da pessoa. */
  vesteDe(id: string): string {
    return this.contas.get(id)?.veste ?? "";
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
      const chegou = heroi?.corpo.corpo.vivo && aoChegar(conta.bolsa, heroi.corpo.posicao);
      if (chegou) this.trocar(conta, chegou);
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
    const trato = tratar(conta.bolsa, heroi.ficha.nivel, pedido, this.acaso);
    if ("recusa" in trato) return trato.recusa;
    this.trocar(conta, trato.bolsa);
    if (trato.experiencia) this.luta.premiar(heroi, trato.experiencia, onde);
    if (trato.bencao) this.luta.darBencao(heroi, trato.bencao);
    return null;
  }

  /** Vestir, tirar ou largar uma peça. */
  equipar(id: string, bruto: unknown): string | null {
    const [conta, heroi, troca] = [this.contas.get(id), this.luta.herois.get(id), lerTroca(bruto)];
    if (!conta || !heroi || !troca) return "Não entendi o pedido.";
    if (!heroi.corpo.corpo.vivo) return "Levante primeiro.";
    if (this.luta.lutando(heroi) && troca.acao !== "largar") return "Termine a luta antes de trocar de roupa.";
    const trocada = trocarPeca(conta.bolsa, heroi.ficha, troca);
    if ("recusa" in trocada) return trocada.recusa;
    this.trocar(conta, trocada.bolsa);
    if (troca.acao !== "largar") this.luta.equipar(heroi, trocada.bolsa.vestido);
    return null;
  }

  /** Vai a uma região em que já pisou, ou de volta à vila. Ninguém foge de uma luta assim. */
  viajar(id: string, bruto: unknown): string | null {
    const [conta, heroi] = [this.contas.get(id), this.luta.herois.get(id)];
    if (!conta || !heroi || typeof bruto !== "string") return "Não entendi o pedido.";
    if (!heroi.corpo.corpo.vivo) return "Levante primeiro.";
    if (this.luta.lutando(heroi)) return "Termine a luta antes de viajar.";
    const onde = bruto === "vila" ? this.mapa.nascer : conta.bolsa.marcos.includes(bruto) ? entradaDe(bruto) : null;
    if (!onde) return "Você ainda não conhece esse lugar. A primeira vez é a pé.";
    heroi.corpo.parar();
    heroi.corpo.posicao = pontoAlcancavel(this.mapa, onde.x, onde.y);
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
    conta.veste = mostrar(bolsa.vestido);
  }
}
