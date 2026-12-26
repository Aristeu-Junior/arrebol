/** Tira a conta do mundo e só termina depois que o personagem estiver guardado. */
type Retirar = () => Promise<void>;

/** Quem está no mundo, em qualquer sala. Cada conta só pode estar uma vez. */
export class Presencas {
  private readonly dentro = new Map<string, Retirar>();
  private readonly filas = new Map<string, Promise<unknown>>();

  /** Entradas e saídas da mesma conta acontecem uma de cada vez, na ordem em que chegaram. */
  naVez<T>(contaId: string, fazer: () => Promise<T>): Promise<T> {
    const vez = (this.filas.get(contaId) ?? Promise.resolve()).then(fazer, fazer);
    const fim = vez.catch(() => undefined).then(() => {
      if (this.filas.get(contaId) === fim) this.filas.delete(contaId);
    });
    this.filas.set(contaId, fim);
    return vez;
  }

  /** Use dentro de `naVez`. */
  async ocupar(contaId: string, retirar: Retirar) {
    this.dentro.set(contaId, retirar);
  }

  /** Use dentro de `naVez`. */
  async desocupar(contaId: string) {
    const retirar = this.dentro.get(contaId);
    this.dentro.delete(contaId);
    await retirar?.();
  }

  /** Só esquece se ainda for a mesma visita. */
  esquecer(contaId: string, retirar: Retirar) {
    if (this.dentro.get(contaId) === retirar) this.dentro.delete(contaId);
  }
}
