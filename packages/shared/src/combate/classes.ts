import { CLASSES, type Classe, type Raca } from "../aparencia.ts";
import type { Elemento } from "./elementos.ts";
import { type Habilidade, habilidade, type NomeDeHabilidade } from "./habilidades.ts";

export const ATRIBUTOS = ["forca", "destreza", "vigor", "saber", "fe", "instinto"] as const;
export type Atributo = (typeof ATRIBUTOS)[number];
export type Atributos = Record<Atributo, number>;

export const NOME_DO_ATRIBUTO: Readonly<Record<Atributo, string>> = {
  forca: "Força", destreza: "Destreza", vigor: "Vigor", saber: "Saber", fe: "Fé", instinto: "Instinto",
};
/** O que o atributo dá a qualquer classe, além do dano de quem o usa como principal. */
export const PARA_QUE_SERVE: Readonly<Record<Atributo, string>> = {
  forca: "Protege de golpes físicos",
  destreza: "Golpe mais rápido, mais crítico e mais fôlego",
  vigor: "Mais vida",
  saber: "Habilidades voltam mais cedo",
  fe: "Protege de elementos; cura e escudos mais fortes",
  instinto: "Crítico mais forte e marcas mais longas",
};

export interface FichaDaClasse {
  nome: string;
  papel: string;
  /** De que jeito ela luta, numa frase. */
  jeito: string;
  /** O atributo que aumenta o dano dela. */
  principal: Atributo;
  vida: number;
  base: Atributos;
  /** Golpe comum e as cinco habilidades, na ordem da barra. */
  kit: readonly NomeDeHabilidade[];
}

const base = (forca: number, destreza: number, vigor: number, saber: number, fe: number, instinto: number): Atributos => ({
  forca, destreza, vigor, saber, fe, instinto,
});

export const FICHAS: Readonly<Record<Classe, FichaDaClasse>> = {
  guardiao: {
    nome: "Guardião", papel: "Protege", jeito: "Aguenta firme na frente e atordoa.", principal: "forca", vida: 86, base: base(6, 2, 6, 1, 3, 2),
    kit: ["corte-de-espada", "investida", "golpe-de-escudo", "muralha", "redemoinho", "grito-de-guerra"],
  },
  lamina: {
    nome: "Lâmina", papel: "Dano de perto", jeito: "Rápida, envenena e rouba vida.", principal: "destreza", vida: 76, base: base(3, 6, 4, 1, 1, 5),
    kit: ["corte-de-cimitarra", "passo-sombrio", "leque-de-facas", "lamina-envenenada", "execucao", "sede-de-sangue"],
  },
  cacador: {
    nome: "Caçador", papel: "Dano de longe", jeito: "Mantém distância com gelo e armadilhas.", principal: "destreza", vida: 66, base: base(2, 6, 4, 2, 1, 5),
    kit: ["flecha", "flecha-de-gelo", "salto-de-tres-flechas", "armadilha", "chuva-de-espinhos", "olho-de-aguia"],
  },
  mago: {
    nome: "Mago", papel: "Dano em área", jeito: "Frágil, mas acerta muitos de uma vez.", principal: "saber", vida: 62, base: base(1, 3, 3, 6, 4, 3),
    kit: ["faisca", "lanca-de-gelo", "clarao", "corrente-de-raios", "passo-do-vento", "meteoro"],
  },
  sacerdote: {
    nome: "Sacerdote", papel: "Cura", jeito: "Cura, protege e pune com luz.", principal: "fe", vida: 72, base: base(3, 2, 5, 3, 6, 1),
    kit: ["golpe-de-maca", "lanca-de-luz", "prece", "chao-sagrado", "escudo-de-fe", "julgamento"],
  },
  bardo: {
    nome: "Bardo", papel: "Ajuda e controle", jeito: "Fortalece o grupo e deixa os inimigos lentos.", principal: "instinto", vida: 66, base: base(1, 5, 4, 2, 2, 6),
    kit: ["nota", "acorde-cortante", "acalanto", "marcha", "balada", "grande-final"],
  },
};

export const ehClasse = (bruto: unknown): bruto is Classe => CLASSES.some((c) => c === bruto);
export const kitDaClasse = (classe: Classe): readonly NomeDeHabilidade[] => FICHAS[classe].kit;
/** Nível em que cada espaço da barra se abre. */
export const NIVEL_DO_ESPACO = [1, 1, 1, 2, 4, 6] as const;
export const espacosAbertos = (nivel: number): number => NIVEL_DO_ESPACO.filter((n) => nivel >= n).length;

/** Até onde o golpe comum alcança, para saber quando parar de correr atrás. */
export function alcanceDaClasse(classe: Classe): number {
  const { alcance }: Habilidade = habilidade(FICHAS[classe].kit[0] ?? "soco");
  if (alcance.tipo === "projetil") return alcance.distancia * 0.8;
  return alcance.tipo === "area" && alcance.forma.tipo === "cone" ? alcance.forma.alcance : 40;
}

// ------------------------------------------------------------------ raças

export interface Dom {
  nome: string;
  descricao: string;
}
export const DONS: Readonly<Record<Raca, Dom>> = {
  humano: { nome: "Versátil", descricao: "Ganha 10% mais experiência e tem 1 ponto a mais em cada atributo." },
  elfo: { nome: "Olhar aguçado", descricao: "7% mais chance de crítico e anda 5% mais rápido." },
  anao: { nome: "Pedra viva", descricao: "15% mais vida, sofre 8% menos dano e nunca fica atordoado." },
  orc: { nome: "Fúria de sangue", descricao: "Com menos de 40% da vida, causa 25% mais dano e recupera 10% dele." },
  draconico: { nome: "Sangue de brasa", descricao: "25% mais dano de fogo, resiste a fogo, e o quarto golpe comum seguido incendeia." },
};
export const FURIA_ABAIXO_DE = 0.4;
export const GOLPES_ATE_A_BRASA = 4;

// ------------------------------------------------------------------ níveis

export const NIVEL_MAXIMO = 10;
export const PONTOS_POR_NIVEL = 3;

/** Experiência para sair deste nível. */
export const experienciaPara = (nivel: number): number => (nivel >= NIVEL_MAXIMO ? Infinity : Math.round(50 * nivel ** 1.6));

export interface Ficha {
  classe: Classe;
  raca: Raca;
  nivel: number;
  /** Já juntada dentro do nível. */
  experiencia: number;
  /** Só os pontos que a pessoa pôs, sem os da classe. */
  pontos: Atributos;
}

export const SEM_PONTOS: Atributos = base(0, 0, 0, 0, 0, 0);
export const fichaNova = (classe: Classe, raca: Raca): Ficha => ({ classe, raca, nivel: 1, experiencia: 0, pontos: SEM_PONTOS });

const soma = (pontos: Atributos) => ATRIBUTOS.reduce((total, a) => total + pontos[a], 0);
export const pontosLivres = ({ nivel, pontos }: Ficha): number => (nivel - 1) * PONTOS_POR_NIVEL - soma(pontos);

/** Ficha válida a partir de qualquer coisa: do banco, da rede ou de outra versão do jogo. */
export function limparFicha(bruto: { classe?: unknown; nivel?: unknown; experiencia?: unknown; pontos?: unknown }, raca: Raca): Ficha {
  const inteiro = (n: unknown, maximo: number) => (Number.isInteger(n) ? Math.max(0, Math.min(maximo, n as number)) : 0);
  const nivel = Math.max(1, inteiro(bruto.nivel, NIVEL_MAXIMO));
  const dados = (typeof bruto.pontos === "object" && bruto.pontos !== null ? bruto.pontos : {}) as Record<string, unknown>;
  const pontos = Object.fromEntries(ATRIBUTOS.map((a) => [a, inteiro(dados[a], 1000)])) as Atributos;
  const ficha: Ficha = {
    classe: ehClasse(bruto.classe) ? bruto.classe : "guardiao", raca, nivel, pontos,
    experiencia: nivel >= NIVEL_MAXIMO ? 0 : inteiro(bruto.experiencia, experienciaPara(nivel) - 1),
  };
  // Mais pontos do que o nível dá: devolve todos, para a pessoa distribuir de novo.
  return pontosLivres(ficha) < 0 ? { ...ficha, pontos: SEM_PONTOS } : ficha;
}

/** Junta experiência e sobe quantos níveis couber. */
export function ganharExperiencia(ficha: Ficha, quanto: number): Ficha {
  let { nivel, experiencia } = ficha;
  if (nivel >= NIVEL_MAXIMO) return ficha;
  experiencia += Math.max(0, Math.round(quanto));
  while (nivel < NIVEL_MAXIMO && experiencia >= experienciaPara(nivel)) {
    experiencia -= experienciaPara(nivel);
    nivel += 1;
  }
  return { ...ficha, nivel, experiencia: nivel >= NIVEL_MAXIMO ? 0 : experiencia };
}

/** Distribui pontos livres. Devolve null se o pedido não fizer sentido ou não couber. */
export function distribuir(ficha: Ficha, pedido: unknown): Ficha | null {
  if (typeof pedido !== "object" || pedido === null) return null;
  const novos = { ...ficha.pontos };
  for (const [chave, quanto] of Object.entries(pedido)) {
    if (!ATRIBUTOS.some((a) => a === chave) || !Number.isInteger(quanto) || (quanto as number) < 0) return null;
    novos[chave as Atributo] += quanto as number;
  }
  const depois = { ...ficha, pontos: novos };
  return pontosLivres(depois) < 0 ? null : depois;
}

/** Os atributos já somados: classe, raça e pontos. */
export function atributosDe({ classe, raca, pontos }: Ficha): Atributos {
  const extra = raca === "humano" ? 1 : 0;
  return Object.fromEntries(ATRIBUTOS.map((a) => [a, FICHAS[classe].base[a] + pontos[a] + extra])) as Atributos;
}

/** Tudo o que os atributos viram na luta. */
export interface Numeros {
  vida: number;
  /** Multiplica o dano das habilidades. */
  dano: number;
  /** Multiplica curas e escudos. */
  cura: number;
  /** De 0 a 1. */
  critico: number;
  danoCritico: number;
  /** Velocidade do golpe comum. */
  ritmo: number;
  /** Quanto o fôlego volta mais depressa. */
  alento: number;
  /** Multiplica o tempo de recarga: menor é melhor. */
  recarga: number;
  passo: number;
  /** Quanto do dano passa. */
  sofreFisico: number;
  sofreElemento: number;
  /** Multiplica a duração das marcas que deixa. */
  marcas: number;
  poder: number;
}

export function numerosDe(ficha: Ficha): Numeros {
  const { classe, raca, nivel } = ficha;
  const a = atributosDe(ficha);
  const { principal, vida } = FICHAS[classe];
  const anao = raca === "anao";
  const elfo = raca === "elfo";
  const couro = anao ? 0.92 : 1;
  return {
    vida: Math.round((vida + a.vigor * 7 + (nivel - 1) * 7) * (anao ? 1.15 : 1)),
    dano: 0.79 + a[principal] * 0.035,
    cura: 0.85 + a.fe * 0.03,
    critico: 0.05 + a.destreza * 0.006 + (elfo ? 0.07 : 0),
    danoCritico: 1.5 + a.instinto * 0.02,
    ritmo: 0.96 + a.destreza * 0.01,
    alento: 0.94 + a.destreza * 0.02,
    recarga: 1 / (0.985 + a.saber * 0.012),
    passo: elfo ? 1.05 : 1,
    sofreFisico: couro / (0.98 + a.forca * 0.012),
    sofreElemento: couro / (0.98 + a.fe * 0.012),
    marcas: 0.96 + a.instinto * 0.015,
    poder: nivel * 20 + (soma(FICHAS[classe].base) + soma(ficha.pontos)) * 5,
  };
}

/** Raça muda o dano de um elemento. */
export const danoDaRaca = (raca: Raca, elemento: Elemento): number => (raca === "draconico" && elemento === "fogo" ? 1.25 : 1);
export const resisteDaRaca = (raca: Raca, elemento: Elemento): number => (raca === "draconico" && elemento === "fogo" ? 0.6 : 1);

/** Experiência e pontos num texto curto, só para o dono. Classe, raça e nível já viajam à vista de todos. */
export const codificarFicha = ({ experiencia, pontos }: Ficha): string => JSON.stringify([experiencia, ...ATRIBUTOS.map((a) => pontos[a])]);
export function lerFicha(texto: string | undefined, classe: Classe, raca: Raca, nivel: number): Ficha {
  const [experiencia, ...valores] = texto ? (JSON.parse(texto) as number[]) : [0];
  return limparFicha({ classe, nivel, experiencia, pontos: Object.fromEntries(ATRIBUTOS.map((a, i) => [a, valores[i] ?? 0])) }, raca);
}
