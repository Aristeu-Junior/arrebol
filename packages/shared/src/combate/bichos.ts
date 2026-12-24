import type { Elemento, Relacoes } from "./elementos.ts";
import type { Forma } from "./formas.ts";

/** Tempos em segundos. Todo golpe aparece no chão durante o `preparo`, antes de valer. */
export interface Ataque {
  nome: string;
  forma: Forma;
  /** Onde a área nasce: no bicho, virada para o alvo, ou embaixo do alvo. */
  onde: "em-mim" | "no-alvo";
  /** Em vez de atingir a área, solta um projétil na direção dela. */
  projetil?: { velocidade: number; distancia: number; raio: number };
  /** Atravessa a linha ao golpear. */
  avanca?: true;
  dano: number;
  elemento: Elemento;
  preparo: number;
  /** Fica vulnerável depois de golpear. */
  descanso: number;
  recarga: number;
  /** Distância do alvo em que vale a pena usar. */
  de: number;
  ate: number;
}

/** Que tipo de cuidado o golpe pede. Cada um tem um desenho próprio no aviso. */
export type JeitoDoGolpe = "corte" | "investida" | "area" | "tiro";
export const jeitoDoAtaque = ({ projetil, avanca, forma }: Ataque): JeitoDoGolpe =>
  projetil ? "tiro" : avanca ? "investida" : forma.tipo === "circulo" ? "area" : "corte";
/** Dano a partir do qual vale largar tudo para sair da frente. */
const PESADO = 18;
export const ataquePesado = ({ dano }: Ataque): boolean => dano >= PESADO;

export interface FichaDeBicho extends Relacoes {
  nome: string;
  origem: string;
  vida: number;
  /** Pixels por segundo. Zero não sai do lugar. */
  velocidade: number;
  raio: number;
  /** 1 é empurrado por inteiro; 0 não se mexe. */
  leveza: number;
  /** Distância em que percebe alguém, e até onde persegue a partir de casa. */
  visao: number;
  desiste: number;
  /** Prefere lutar a esta distância. */
  distancia: number;
  /** Experiência no nível 1. */
  experiencia: number;
  /** Segundos até renascer. */
  renasce: number;
  ataques: readonly Ataque[];
  /** Um só por lugar, maior, e sempre deixa uma peça boa. */
  chefe?: true;
}

export const BICHOS = {
  boneco: {
    nome: "Boneco de treino", origem: "Vila", vida: 1000, velocidade: 0, raio: 11, leveza: 0, visao: 0, desiste: 0, distancia: 0, experiencia: 0, renasce: 0,
    fraquezas: [], resistencias: [], ataques: [],
  },
  javali: {
    nome: "Javali de Erimanto", origem: "Grécia", vida: 110, velocidade: 98, raio: 12, leveza: 0.8, visao: 150, desiste: 330, distancia: 26, experiencia: 16, renasce: 14,
    fraquezas: ["fogo", "gelo"], resistencias: ["natureza"],
    ataques: [
      {
        nome: "Investida", forma: { tipo: "linha", comprimento: 140, largura: 30 }, onde: "em-mim", avanca: true, dano: 24, elemento: "fisico",
        preparo: 0.8, descanso: 0.9, recarga: 5.5, de: 50, ate: 135,
      },
      {
        nome: "Presas", forma: { tipo: "cone", alcance: 40, abertura: 100 }, onde: "em-mim", dano: 11, elemento: "fisico", preparo: 0.45,
        descanso: 0.45, recarga: 1.3, de: 0, ate: 36,
      },
    ],
  },
  draugr: {
    nome: "Draugr", origem: "Escandinávia", vida: 170, velocidade: 56, raio: 12, leveza: 0.35, visao: 130, desiste: 280, distancia: 36, experiencia: 30, renasce: 18,
    fraquezas: ["fogo", "luz"], resistencias: ["gelo", "sombra"],
    ataques: [
      {
        nome: "Grito do túmulo", forma: { tipo: "circulo", raio: 76 }, onde: "em-mim", dano: 28, elemento: "sombra", preparo: 1.1, descanso: 1.1,
        recarga: 8, de: 0, ate: 64,
      },
      {
        nome: "Corte velho", forma: { tipo: "cone", alcance: 62, abertura: 110 }, onde: "em-mim", dano: 19, elemento: "fisico", preparo: 0.7,
        descanso: 0.6, recarga: 1.6, de: 0, ate: 50,
      },
    ],
  },
  "fogo-fatuo": {
    nome: "Fogo-fátuo", origem: "Europa e sertão", vida: 84, velocidade: 76, raio: 10, leveza: 1, visao: 190, desiste: 330, distancia: 135, experiencia: 18, renasce: 14,
    fraquezas: ["gelo", "luz"], resistencias: ["fogo"],
    ataques: [
      {
        nome: "Brasa no chão", forma: { tipo: "circulo", raio: 40 }, onde: "no-alvo", dano: 22, elemento: "fogo", preparo: 1, descanso: 0.5,
        recarga: 6, de: 0, ate: 210,
      },
      {
        nome: "Chama solta", forma: { tipo: "linha", comprimento: 60, largura: 10 }, onde: "em-mim", projetil: { velocidade: 155, distancia: 250, raio: 7 },
        dano: 12, elemento: "fogo", preparo: 0.5, descanso: 0.4, recarga: 2.2, de: 0, ate: 200,
      },
    ],
  },
} as const satisfies Record<string, FichaDeBicho>;

export type TipoDeBicho = keyof typeof BICHOS;
export const TIPOS_DE_BICHO = Object.keys(BICHOS) as TipoDeBicho[];
export const fichaDe = (tipo: TipoDeBicho): FichaDeBicho => BICHOS[tipo];

/** Cada nível deixa o bicho mais duro e mais forte. */
export const vidaDoBicho = (tipo: TipoDeBicho, nivel: number): number => Math.round(BICHOS[tipo].vida * (tipo === "boneco" ? 1 : 1 + 0.2 * (nivel - 1)));
export const forcaDoBicho = (nivel: number): number => 1 + 0.09 * (nivel - 1);

/** Quanto se ganha por derrubar um bicho. Muito mais fraco que a pessoa, ensina pouco. */
export function experienciaDoBicho(tipo: TipoDeBicho, nivel: number, nivelDaPessoa: number): number {
  const folga = nivelDaPessoa - nivel;
  const ensina = folga >= 6 ? 0.1 : folga >= 4 ? 0.4 : folga >= 3 ? 0.7 : 1;
  return Math.max(1, Math.round(BICHOS[tipo].experiencia * (1 + 0.3 * (nivel - 1)) * ensina));
}
