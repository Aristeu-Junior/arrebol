import { type Elemento, ELEMENTOS, MARCAS } from "@arrebol/shared";

const ENTRE_DORES_MS = 1000;
/** Depois de atordoado, um tempo sem poder ser atordoado de novo: ninguém fica preso para sempre. */
const IMUNIDADE_MS = 3500;

interface Ativa {
  ate: number;
  /** Dano de cada segundo, para as marcas que continuam doendo. */
  dor: number;
  proximaDor: number;
  de: string;
}

/** O que os elementos deixaram em alguém: queimando, lento, envenenado... */
export class Marcas {
  private readonly ativas = new Map<Elemento, Ativa>();
  private imuneAte = 0;

  /** Devolve se a marca pegou. */
  por(elemento: Elemento, dano: number, de: string, agora: number, duracao = 1): boolean {
    const marca = MARCAS[elemento];
    if (!marca) return false;
    if (marca.prende) {
      if (agora < this.imuneAte) return false;
      this.imuneAte = agora + marca.segundos * 1000 + IMUNIDADE_MS;
    }
    this.ativas.set(elemento, {
      ate: agora + marca.segundos * 1000 * duracao,
      dor: marca.continua ? Math.max(1, Math.round((dano * marca.continua) / marca.segundos)) : 0,
      proximaDor: this.ativas.get(elemento)?.proximaDor ?? agora + ENTRE_DORES_MS,
      de,
    });
    return true;
  }

  /** Vence as antigas e devolve as dores desta batida. */
  avancar(agora: number): { elemento: Elemento; quanto: number; de: string }[] {
    const dores = [];
    for (const [elemento, ativa] of this.ativas) {
      if (ativa.dor > 0 && agora >= ativa.proximaDor) {
        ativa.proximaDor += ENTRE_DORES_MS;
        dores.push({ elemento, quanto: ativa.dor, de: ativa.de });
      }
      if (agora >= ativa.ate) this.ativas.delete(elemento);
    }
    return dores;
  }

  private multiplicar(campo: "passo" | "causa" | "sofre"): number {
    let total = 1;
    for (const elemento of this.ativas.keys()) total *= MARCAS[elemento]?.[campo] ?? 1;
    return total;
  }

  get passo() {
    return this.multiplicar("passo");
  }
  get causa() {
    return this.multiplicar("causa");
  }
  get sofre() {
    return this.multiplicar("sofre");
  }
  get preso() {
    return this.ativas.has("raio");
  }
  get lista(): Elemento[] {
    return [...this.ativas.keys()];
  }
  /** Um bit por elemento, para viajar num número só. */
  get bits(): number {
    return this.lista.reduce((soma, elemento) => soma | (1 << ELEMENTOS.indexOf(elemento)), 0);
  }

  limpar() {
    this.ativas.clear();
  }
}
