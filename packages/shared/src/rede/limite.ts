/** Balde de fichas: deixa passar rajadas curtas e segura quem insiste. */
export class Limite {
  private fichas: number;
  private antes: number | null = null;

  constructor(
    private readonly rajada: number,
    private readonly porSegundo: number,
  ) {
    this.fichas = rajada;
  }

  /** `agora` em milissegundos. Devolve se pode. */
  gastar(agora: number): boolean {
    if (this.antes !== null) {
      this.fichas = Math.min(this.rajada, this.fichas + (Math.max(0, agora - this.antes) / 1000) * this.porSegundo);
    }
    this.antes = agora;
    if (this.fichas < 1) return false;
    this.fichas -= 1;
    return true;
  }
}
