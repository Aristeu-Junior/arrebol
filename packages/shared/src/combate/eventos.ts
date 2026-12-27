import type { Ponto } from "../mundo/movimento.ts";
import type { NomeDeItem } from "../gente/itens.ts";
import type { Elemento } from "./elementos.ts";
import type { Forma } from "./formas.ts";
import type { NomeDeHabilidade } from "./habilidades.ts";
import type { JeitoDoGolpe } from "./bichos.ts";
import type { NomeDeBencao } from "./bencaos.ts";

/** O que só o aviso de um inimigo diz. */
export interface GolpeDeInimigo {
  golpe: string;
  jeito: JeitoDoGolpe;
  pesado: boolean;
  /** Contra quem ele mirou. */
  em: string;
}

/**
 * O que acontece na luta e precisa aparecer na tela. Vai só para quem está perto.
 * Os tempos são do relógio do servidor, em milissegundos.
 */
export type Evento = Ponto &
  (
    | { t: "golpe"; de: string; qual: number; habilidade: NomeDeHabilidade | null; mx: number; my: number }
    /** Área que vai valer em `fim`. `amigo` é de um jogador, e não machuca ninguém daqui. */
    | ({ t: "aviso"; id: string; de: string; forma: Forma; mx: number; my: number; inicio: number; fim: number; elemento: Elemento; amigo: boolean; habilidade?: NomeDeHabilidade } & Partial<GolpeDeInimigo>)
    /** O golpe não vem mais: alguém interrompeu ou o inimigo caiu. */
    | { t: "cancela"; id: string; de: string; interrompido: boolean }
    /** O golpe pegaria nesta pessoa, mas ela saiu a tempo ou o atravessou. */
    | { t: "esquivou"; em: string; de: string; golpe: string }
    /** Aparou no instante certo. `tiro`: o golpe era um tiro e voltou para quem atirou. */
    | { t: "aparou"; em: string; de: string; golpe: string; tiro: boolean }
    | { t: "projetil"; id: string; de: string; vx: number; vy: number; distancia: number; elemento: Elemento; inicio: number; amigo: boolean; habilidade?: NomeDeHabilidade }
    | { t: "some"; id: string }
    | { t: "dano"; em: string; de: string; quanto: number; elemento: Elemento; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean; golpe?: string }
    | { t: "cura"; em: string; quanto: number }
    | { t: "morte"; quem: string; de: string }
    /** O escudo segurou este tanto. */
    | { t: "segurou"; em: string; quanto: number }
    | { t: "escudo"; em: string; quanto: number }
    | { t: "bencao"; em: string; qual: NomeDeBencao }
    /** Um raio que salta de ponto em ponto. */
    | { t: "corrente"; de: string; habilidade: NomeDeHabilidade; pontos: Ponto[] }
    /** Armadilha ou chão sagrado: fica até `fim` ou até o `some` com o mesmo id. */
    | { t: "campo"; id: string; de: string; tipo: "armadilha" | "campo"; raio: number; inicio: number; fim: number; elemento: Elemento; habilidade: NomeDeHabilidade }
    /** Parte do golpe voltou para quem bateu. */
    | { t: "devolveu"; de: string; em: string }
    /** Um tiro que explode chegou ao fim. */
    | { t: "explodiu"; de: string; raio: number; habilidade: NomeDeHabilidade }
    /** Uma habilidade logo depois de outra completou um combo. */
    | { t: "combo"; de: string; nome: string }
    /** Só a própria pessoa recebe. */
    | { t: "experiencia"; em: string; quanto: number }
    /** Ouro e coisas que o inimigo deixou. Só a própria pessoa recebe. */
    | { t: "achou"; em: string; ouro: number; item: NomeDeItem | null; peca: { molde: string; raridade: number } | null }
    | { t: "nivel"; em: string; nivel: number }
  );
