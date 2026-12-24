import { bencao, NOMES_DE_BENCAO, type NomeDeBencao } from "@arrebol/shared";

const ENTRE_CURAS_MS = 1000;

/** As bênçãos ativas em alguém. */
export class Bencaos {
  private readonly ativas = new Map<NomeDeBencao, { ate: number; proximaCura: number }>();

  por(nome: NomeDeBencao, agora: number) {
    this.ativas.set(nome, {
      ate: agora + bencao(nome).segundos * 1000,
      proximaCura: this.ativas.get(nome)?.proximaCura ?? agora + ENTRE_CURAS_MS,
    });
  }

  /** Vence as antigas e devolve quanta vida volta nesta batida. */
  avancar(agora: number): number {
    let cura = 0;
    for (const [nome, ativa] of this.ativas) {
      const { regenera } = bencao(nome);
      if (regenera && agora >= ativa.proximaCura) {
        ativa.proximaCura += ENTRE_CURAS_MS;
        cura += regenera;
      }
      if (agora >= ativa.ate) this.ativas.delete(nome);
    }
    return cura;
  }

  /** Multiplicadores se multiplicam entre si. */
  vezes(campo: "causa" | "sofre" | "passo" | "ritmo"): number {
    let total = 1;
    for (const nome of this.ativas.keys()) total *= bencao(nome)[campo] ?? 1;
    return total;
  }

  soma(campo: "rouba" | "critico" | "devolve"): number {
    let total = 0;
    for (const nome of this.ativas.keys()) total += bencao(nome)[campo] ?? 0;
    return total;
  }

  get marca() {
    for (const nome of this.ativas.keys()) {
      const { marca } = bencao(nome);
      if (marca) return marca;
    }
    return null;
  }

  tem(nome: NomeDeBencao) {
    return this.ativas.has(nome);
  }

  tirar(nome: NomeDeBencao): boolean {
    return this.ativas.delete(nome);
  }

  /** Um bit por bênção, para viajar num número só. */
  get bits(): number {
    return [...this.ativas.keys()].reduce((soma, nome) => soma | (1 << NOMES_DE_BENCAO.indexOf(nome)), 0);
  }

  limpar() {
    this.ativas.clear();
  }
}
