import { randomBytes } from "node:crypto";

const VALIDADE_MS = 30_000;

export interface Passe {
  contaId: string;
  personagemId: string;
}

/**
 * Bilhete de entrada no mundo. Quem tem a sessão pede um pelo site e o entrega na
 * porta da sala, uma vez só; assim a sessão nunca passa pela conexão do jogo.
 */
export class Passes {
  private readonly validos = new Map<string, Passe & { ate: number }>();

  emitir(passe: Passe): string {
    const agora = performance.now();
    for (const [chave, { ate }] of this.validos) if (ate < agora) this.validos.delete(chave);
    const chave = randomBytes(24).toString("base64url");
    this.validos.set(chave, { ...passe, ate: agora + VALIDADE_MS });
    return chave;
  }

  usar(chave: unknown): Passe | null {
    if (typeof chave !== "string") return null;
    const passe = this.validos.get(chave);
    this.validos.delete(chave);
    return passe && passe.ate >= performance.now() ? { contaId: passe.contaId, personagemId: passe.personagemId } : null;
  }
}
