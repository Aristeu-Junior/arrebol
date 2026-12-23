import type { Aparencia } from "@arrebol/shared";

export interface Roupa {
  chave: string;
  celula: number;
}

interface Opcoes {
  /** Quantas roupas sem uso ficam prontas para quem voltar a aparecer. */
  guardar: number;
  chaveDe: (aparencia: Aparencia) => string;
  montar: (aparencia: Aparencia) => Promise<Roupa>;
  jogarFora: (chave: string) => void;
}

/** Montar uma roupa custa alguns milissegundos; muitas juntas travariam a tela. */
const AO_MESMO_TEMPO = 4;

/** Uma imagem por roupa, dividida por todos que a vestem. */
export class Vestiario {
  private readonly prontas = new Map<string, { roupa: Promise<Roupa>; usos: number }>();
  /** Sem uso, da mais antiga para a mais nova. */
  private readonly soltas = new Set<string>();
  private readonly fila: (() => void)[] = [];
  private montando = 0;

  constructor(private readonly opcoes: Opcoes) {}

  /** Cada `pegar` que der certo pede um `largar` depois. */
  async pegar(aparencia: Aparencia): Promise<Roupa> {
    const chave = this.opcoes.chaveDe(aparencia);
    let vaga = this.prontas.get(chave);
    if (!vaga) {
      vaga = { roupa: this.montar(aparencia), usos: 0 };
      this.prontas.set(chave, vaga);
    }
    vaga.usos += 1;
    this.soltas.delete(chave);
    try {
      return await vaga.roupa;
    } catch (erro) {
      if (this.prontas.get(chave) === vaga) this.prontas.delete(chave);
      throw erro;
    }
  }

  largar(chave: string) {
    const vaga = this.prontas.get(chave);
    if (!vaga || --vaga.usos > 0) return;
    this.soltas.add(chave);
    for (const antiga of this.soltas) {
      if (this.soltas.size <= this.opcoes.guardar) return;
      this.soltas.delete(antiga);
      this.prontas.delete(antiga);
      this.opcoes.jogarFora(antiga);
    }
  }

  private async montar(aparencia: Aparencia): Promise<Roupa> {
    if (this.montando >= AO_MESMO_TEMPO) await new Promise<void>((ok) => this.fila.push(ok));
    this.montando += 1;
    try {
      return await this.opcoes.montar(aparencia);
    } finally {
      this.montando -= 1;
      this.fila.shift()?.();
    }
  }
}
