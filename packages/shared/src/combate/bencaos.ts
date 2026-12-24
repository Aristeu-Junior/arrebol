/** Efeitos bons, dados por habilidades. As marcas dos elementos são os efeitos ruins. */
export interface Bencao {
  nome: string;
  descricao: string;
  segundos: number;
  /** Quanto o dano que a pessoa causa muda. */
  causa?: number;
  /** Quanto o dano que ela sofre muda. */
  sofre?: number;
  passo?: number;
  ritmo?: number;
  /** Parte do dano causado que volta como vida. */
  rouba?: number;
  /** Somado à chance de crítico. */
  critico?: number;
  /** Vida por segundo. */
  regenera?: number;
  /** Parte do golpe recebido que volta para quem bateu. */
  devolve?: number;
  /** O golpe comum deixa a marca deste elemento. */
  marca?: "natureza" | "fogo";
}

export const BENCAOS = {
  muralha: { nome: "Muralha", descricao: "Sofre menos da metade do dano", segundos: 3.5, sofre: 0.4 },
  coragem: { nome: "Coragem", descricao: "Causa 15% mais dano", segundos: 7, causa: 1.15 },
  veneno: { nome: "Lâmina envenenada", descricao: "O golpe comum envenena e bate 20% mais", segundos: 8, causa: 1.2, marca: "natureza" },
  sede: { nome: "Sede de sangue", descricao: "Bate mais rápido e recupera 30% do dano", segundos: 6, rouba: 0.3, ritmo: 1.25 },
  olho: { nome: "Olho de águia", descricao: "35% mais crítico e passo leve", segundos: 7, critico: 0.35, passo: 1.15 },
  marcha: { nome: "Marcha", descricao: "Anda e bate mais rápido", segundos: 8, passo: 1.25, ritmo: 1.2 },
  balada: { nome: "Balada", descricao: "Recupera vida e causa 15% mais dano", segundos: 8, causa: 1.15, regenera: 5 },
  furia: { nome: "Fúria de sangue", descricao: "Causa 25% mais dano e recupera 10% dele", segundos: 0.6, causa: 1.25, rouba: 0.1 },
  abrigo: { nome: "Abrigo", descricao: "Sofre 30% menos e causa 12% mais dano", segundos: 1.6, sofre: 0.7, causa: 1.12 },
  juramento: { nome: "Juramento", descricao: "Sofre menos da metade e devolve 80% do golpe", segundos: 3.5, sofre: 0.4, devolve: 0.8 },
  oculto: { nome: "Oculto", descricao: "50% mais crítico e passo leve", segundos: 3, critico: 0.5, passo: 1.2 },
  aurora: { nome: "Aurora", descricao: "Recupera vida e causa 12% mais dano", segundos: 8, causa: 1.12, regenera: 6 },
  sumido: { nome: "Sumido", descricao: "Os inimigos não veem você, que anda 30% mais rápido", segundos: 2.5, passo: 1.3 },
  pedra: { nome: "Pele de pedra", descricao: "O próximo golpe não faz nada", segundos: 6 },
  alimentado: { nome: "Alimentado", descricao: "Recupera vida aos poucos", segundos: 8, regenera: 9 },
  afiada: { nome: "Arma afiada", descricao: "Causa 8% mais dano, até você cair", segundos: 600, causa: 1.08 },
} as const satisfies Record<string, Bencao>;

export type NomeDeBencao = keyof typeof BENCAOS;
export const NOMES_DE_BENCAO = Object.keys(BENCAOS) as NomeDeBencao[];
export const bencao = (nome: NomeDeBencao): Bencao => BENCAOS[nome];

/** Na rede, um bit por bênção. */
export const bencaosDe = (bits: number): NomeDeBencao[] => NOMES_DE_BENCAO.filter((_, i) => bits & (1 << i));
