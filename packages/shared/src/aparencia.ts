/** Aparência do personagem: o que existe, o que combina e como limpar o que chega de fora. */

export const RACAS = {
  humano: { nome: "Humano", peles: ["light", "amber", "olive", "taupe", "bronze", "brown", "black"], cabelo: true },
  elfo: { nome: "Elfo", peles: ["light", "amber", "bronze", "brown", "lavender", "blue"], cabelo: true },
  anao: { nome: "Anão", peles: ["light", "amber", "olive", "bronze", "brown"], cabelo: true },
  orc: { nome: "Orc", peles: ["green", "pale_green", "dark_green", "fur_grey", "taupe"], cabelo: true },
  draconico: { nome: "Dracônico", peles: ["fur_copper", "green", "blue", "fur_gold", "fur_black", "lavender"], cabelo: false },
  goblin: { nome: "Goblin", peles: ["green", "bright_green", "pale_green", "dark_green", "zombie_green", "olive"], cabelo: true },
} as const;

export const CORPOS = { m: "Masculino", f: "Feminino" } as const;

export const CORES_DE_CABELO = [
  "chestnut", "black", "dark_brown", "light_brown", "blonde", "ginger", "redhead", "gray", "white", "navy", "purple", "green",
] as const;

export const CORES_DE_TECIDO = [
  "maroon", "blue", "forest", "purple", "teal", "yellow", "white", "black", "brown", "sky", "orange", "slate",
] as const;

export const OPCOES = {
  cabelo: {
    nada: "Careca", partido: "Partido", revolto: "Revolto", longo: "Longo", tranca: "Trança", princesa: "Ondulado",
    pajem: "Pajem", cacheado: "Cacheado", espetado: "Espetado", raspado: "Raspado",
  },
  barba: { nada: "Sem barba", aparada: "Aparada", media: "Média", longa: "Longa", bigode: "Bigode" },
  cabeca: {
    nada: "Nada", capuz: "Capuz", elmo: "Elmo", "elmo-fechado": "Elmo fechado", "elmo-de-chifres": "Elmo de chifres",
    "chapeu-de-mago": "Chapéu de mago",
  },
  tronco: { camisa: "Camisa", couro: "Couro", malha: "Cota de malha", placas: "Placas" },
  pernas: { calca: "Calça", saia: "Saia longa", grevas: "Grevas" },
  pes: { nada: "Descalço", botas: "Botas", placas: "Botas de placas" },
  capa: { nada: "Sem capa", lisa: "Capa", rasgada: "Capa rasgada" },
  arma: { nada: "Mãos livres", espada: "Espada", cimitarra: "Cimitarra", arco: "Arco", cajado: "Cajado", maca: "Maça" },
  escudo: { nada: "Sem escudo", escudo: "Escudo" },
} as const;

type Chave<T> = Extract<keyof T, string>;
export type Raca = Chave<typeof RACAS>;
export type Porte = Chave<typeof CORPOS>;
export type Parte = Chave<typeof OPCOES>;

export type Aparencia = {
  raca: Raca;
  corpo: Porte;
  pele: string;
  corDoCabelo: (typeof CORES_DE_CABELO)[number];
  corDoTecido: (typeof CORES_DE_TECIDO)[number];
} & { [P in Parte]: Chave<(typeof OPCOES)[P]> };

export const PARTES = Object.keys(OPCOES) as Parte[];

type Traje = Pick<Aparencia, "cabeca" | "tronco" | "pernas" | "pes" | "capa" | "arma" | "escudo" | "corDoTecido">;

export const CLASSES = ["guardiao", "lamina", "cacador", "mago", "sacerdote", "bardo"] as const;
export type Classe = (typeof CLASSES)[number];

/** Traje inicial de cada classe. */
export const TRAJES: Readonly<Record<Classe, { nome: string; traje: Traje }>> = {
  guardiao: {
    nome: "Guardião",
    traje: { cabeca: "elmo", tronco: "placas", pernas: "grevas", pes: "placas", capa: "lisa", arma: "espada", escudo: "escudo", corDoTecido: "maroon" },
  },
  lamina: {
    nome: "Lâmina",
    traje: { cabeca: "capuz", tronco: "couro", pernas: "calca", pes: "botas", capa: "rasgada", arma: "cimitarra", escudo: "nada", corDoTecido: "black" },
  },
  cacador: {
    nome: "Caçador",
    traje: { cabeca: "capuz", tronco: "couro", pernas: "calca", pes: "botas", capa: "nada", arma: "arco", escudo: "nada", corDoTecido: "forest" },
  },
  mago: {
    nome: "Mago",
    traje: { cabeca: "chapeu-de-mago", tronco: "camisa", pernas: "saia", pes: "botas", capa: "lisa", arma: "cajado", escudo: "nada", corDoTecido: "blue" },
  },
  sacerdote: {
    nome: "Sacerdote",
    traje: { cabeca: "nada", tronco: "malha", pernas: "saia", pes: "botas", capa: "lisa", arma: "maca", escudo: "nada", corDoTecido: "white" },
  },
  bardo: {
    nome: "Bardo",
    traje: { cabeca: "nada", tronco: "couro", pernas: "calca", pes: "botas", capa: "lisa", arma: "nada", escudo: "nada", corDoTecido: "purple" },
  },
};

export const APARENCIA_PADRAO: Aparencia = {
  raca: "humano",
  corpo: "m",
  pele: "light",
  cabelo: "partido",
  corDoCabelo: "chestnut",
  barba: "nada",
  cabeca: "nada",
  tronco: "couro",
  pernas: "calca",
  pes: "botas",
  capa: "lisa",
  arma: "espada",
  escudo: "nada",
  corDoTecido: "maroon",
};

const tem = <T extends object>(objeto: T, chave: unknown): chave is Chave<T> =>
  typeof chave === "string" && Object.hasOwn(objeto, chave);

/**
 * Transforma qualquer coisa numa aparência válida. Serve para o que vem do
 * navegador, do banco ou da rede: o que não existir vira o padrão.
 */
export function limparAparencia(bruto: unknown): Aparencia {
  const dado = (typeof bruto === "object" && bruto !== null ? bruto : {}) as Record<string, unknown>;
  const padrao = APARENCIA_PADRAO;
  const raca = tem(RACAS, dado.raca) ? dado.raca : padrao.raca;
  const peles: readonly string[] = RACAS[raca].peles;
  const limpa: Record<string, string> = {
    raca,
    corpo: tem(CORPOS, dado.corpo) ? dado.corpo : padrao.corpo,
    pele: typeof dado.pele === "string" && peles.includes(dado.pele) ? dado.pele : (peles[0] ?? padrao.pele),
    corDoCabelo: CORES_DE_CABELO.find((c) => c === dado.corDoCabelo) ?? padrao.corDoCabelo,
    corDoTecido: CORES_DE_TECIDO.find((c) => c === dado.corDoTecido) ?? padrao.corDoTecido,
  };
  for (const parte of PARTES) {
    const escolha = dado[parte];
    limpa[parte] = tem(OPCOES[parte], escolha) ? escolha : padrao[parte];
  }
  if (!RACAS[raca].cabelo) {
    limpa.cabelo = "nada";
    limpa.barba = "nada";
  }
  return limpa as Aparencia;
}

/** A arma e o escudo vêm da classe; o resto da roupa é gosto de cada um. */
export function vestirClasse(aparencia: Aparencia, classe: Classe): Aparencia {
  const { arma, escudo } = TRAJES[classe].traje;
  return { ...aparencia, arma, escudo };
}

const ORDEM = ["raca", "corpo", "pele", "corDoCabelo", "corDoTecido", ...PARTES] as const;

/** Aparência num texto curto, para viajar pela rede. */
export function codificarAparencia(aparencia: Aparencia): string {
  return ORDEM.map((chave) => aparencia[chave]).join(".");
}

/** Aceita qualquer coisa: o que não for uma aparência válida vira o padrão. */
export function decodificarAparencia(texto: unknown): Aparencia {
  if (typeof texto !== "string" || texto.length > 400) return limparAparencia(null);
  const valores = texto.split(".");
  return limparAparencia(Object.fromEntries(ORDEM.map((chave, i) => [chave, valores[i]])));
}

/** Um personagem ao acaso, com o traje da classe pedida ou de qualquer uma. */
export function sortearAparencia(acaso: () => number = Math.random, classe?: Classe): Aparencia {
  const um = <T>(lista: readonly T[]): T => lista[Math.floor(acaso() * lista.length)] as T;
  const raca = um(Object.keys(RACAS)) as Raca;
  return limparAparencia({
    ...TRAJES[classe ?? um(CLASSES)].traje,
    raca,
    corpo: um(Object.keys(CORPOS)),
    pele: um<string>(RACAS[raca].peles),
    cabelo: um(Object.keys(OPCOES.cabelo)),
    barba: um(["nada", "nada", ...Object.keys(OPCOES.barba)]),
    corDoCabelo: um(CORES_DE_CABELO),
    corDoTecido: um(CORES_DE_TECIDO),
  });
}
