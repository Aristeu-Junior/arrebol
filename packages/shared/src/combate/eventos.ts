import type { Ponto } from "../mundo/movimento.ts";
import type { Elemento } from "./elementos.ts";
import type { Forma } from "./formas.ts";
import type { NomeDeHabilidade } from "./habilidades.ts";
import type { Classe } from "../aparencia.ts";
import type { NomeDeBencao } from "./bencaos.ts";

/**
 * O que acontece na luta e precisa aparecer na tela. Vai só para quem está perto.
 * Os tempos são do relógio do servidor, em milissegundos.
 */
export type Evento = Ponto &
  (
    | { t: "golpe"; de: string; qual: number; classe: Classe; mx: number; my: number }
    /** Área que vai valer em `fim`. `amigo` é de um jogador, e não machuca ninguém daqui. */
    | { t: "aviso"; id: string; de: string; forma: Forma; mx: number; my: number; inicio: number; fim: number; elemento: Elemento; amigo: boolean }
    | { t: "cancela"; id: string }
    | { t: "projetil"; id: string; de: string; vx: number; vy: number; distancia: number; elemento: Elemento; inicio: number; amigo: boolean; habilidade?: NomeDeHabilidade }
    | { t: "some"; id: string }
    | { t: "dano"; em: string; de: string; quanto: number; elemento: Elemento; critico: boolean; relacao: -1 | 0 | 1; continuo: boolean }
    | { t: "cura"; em: string; quanto: number }
    | { t: "morte"; quem: string; de: string }
    /** O escudo segurou este tanto. */
    | { t: "segurou"; em: string; quanto: number }
    | { t: "escudo"; em: string; quanto: number }
    | { t: "bencao"; em: string; qual: NomeDeBencao }
    /** Um raio que salta de ponto em ponto. */
    | { t: "corrente"; de: string; pontos: Ponto[] }
    /** Armadilha ou chão sagrado: fica até `fim` ou até o `some` com o mesmo id. */
    | { t: "campo"; id: string; de: string; tipo: "armadilha" | "campo"; raio: number; inicio: number; fim: number; elemento: Elemento }
    /** Só a própria pessoa recebe. */
    | { t: "experiencia"; em: string; quanto: number }
    | { t: "nivel"; em: string; nivel: number }
  );
