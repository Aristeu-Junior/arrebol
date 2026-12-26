import { CLASSES, type Classe, type Raca } from "../aparencia.ts";
import { efeitosDoVestido, NOMES_DE_LUGAR, poderDaPeca, type Vestido } from "../equipamento/index.ts";
import { aprendidos, habilidadeDe, juntarPassivas, type Passivas, passivasDe } from "./arvore.ts";
import { type Caminhos, centelhasGastas, comNo, CUSTO_DO_FLOCO, floco, impedimento, SEM_CAMINHO, TOTAL_DE_NOS } from "./floco.ts";
import type { NomeDeHabilidade } from "./habilidades.ts";
import { RACA } from "./racas.ts";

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
/** Cinco botões por página. A segunda página abre mais tarde, para quem já sabe mais do que cabe na primeira. */
export const POR_PAGINA = 5;
export const TAMANHO_DA_BARRA = 1 + POR_PAGINA * 2;
/** Nível em que cada espaço da barra se abre: o golpe comum e as duas páginas. */
export const NIVEL_DO_ESPACO = [1, 1, 1, 2, 4, 6, 7, 8, 10, 12, 14] as const;
export const espacosAbertos = (nivel: number): number => NIVEL_DO_ESPACO.filter((n) => nivel >= n).length;

/** Até onde o golpe comum alcança, para saber quando parar de correr atrás. */
export function alcanceDaClasse(classe: Classe): number {
  const { alcance } = habilidadeDe(classe, SEM_CAMINHO, FICHAS[classe].kit[0] ?? "soco");
  if (alcance.tipo === "projetil") return alcance.distancia * 0.8;
  return alcance.tipo === "area" && alcance.forma.tipo === "cone" ? alcance.forma.alcance : 40;
}

// ------------------------------------------------------------------ níveis

export const NIVEL_MAXIMO = 30;
export const PONTOS_POR_NIVEL = 3;
/** Centelhas acendem os nós do floco. */
export const CENTELHAS_POR_NIVEL = 3;
/** No nível máximo a experiência continua valendo: cada tanto vira uma centelha, até o floco se completar. */
export const EXPERIENCIA_POR_MAESTRIA = 6000;
export const MAESTRIA_MAXIMA = CUSTO_DO_FLOCO - (NIVEL_MAXIMO - 1) * CENTELHAS_POR_NIVEL;

/** Experiência para sair deste nível. */
export const experienciaPara = (nivel: number): number => (nivel >= NIVEL_MAXIMO ? EXPERIENCIA_POR_MAESTRIA : Math.round(50 * nivel ** 1.6));

export type Barra = readonly (NomeDeHabilidade | null)[];

export interface Ficha {
  classe: Classe;
  raca: Raca;
  nivel: number;
  /** Já juntada dentro do nível. */
  experiencia: number;
  /** Só os pontos que a pessoa pôs, sem os da classe. */
  pontos: Atributos;
  /** Os nós do floco que a pessoa já sabe. */
  caminhos: Caminhos;
  /** Centelhas ganhas depois do nível máximo. */
  maestria: number;
  /** O golpe comum e as habilidades das duas páginas, na ordem dos botões. Espaço vazio é null. */
  barra: Barra;
  /** O que está vestido. Quem guarda é a bolsa; aqui é só o reflexo dela, para as contas da luta. */
  vestido?: Vestido;
}

export const SEM_PONTOS: Atributos = base(0, 0, 0, 0, 0, 0);
export const fichaNova = (classe: Classe, raca: Raca): Ficha => ({ classe, raca, nivel: 1, experiencia: 0, maestria: 0, pontos: SEM_PONTOS, caminhos: SEM_CAMINHO, barra: barraDoKit(classe) });

const soma = (pontos: Atributos) => ATRIBUTOS.reduce((total, a) => total + pontos[a], 0);
export const pontosLivres = ({ nivel, pontos }: Ficha): number => (nivel - 1) * PONTOS_POR_NIVEL - soma(pontos);

/** As que ainda não acenderam nada. */
export const centelhasLivres = ({ classe, nivel, maestria, caminhos }: Pick<Ficha, "classe" | "nivel" | "maestria" | "caminhos">): number =>
  (nivel - 1) * CENTELHAS_POR_NIVEL + maestria - centelhasGastas(classe, caminhos);

/** As habilidades que a pessoa já pode pôr na barra, sem o golpe comum. */
export function conhecidas({ classe, nivel, caminhos }: Pick<Ficha, "classe" | "nivel" | "caminhos">): NomeDeHabilidade[] {
  const daClasse = kitDaClasse(classe).filter((_, i) => i > 0 && nivel >= (NIVEL_DO_ESPACO[i] ?? 1));
  return [...daClasse, ...aprendidos(classe, caminhos).flatMap(({ abre }) => abre ?? [])];
}

/**
 * Barra que funciona a partir de qualquer pedido: nada repetido, nada que a pessoa não conheça.
 * Na primeira página, os espaços que o nível ainda não abriu guardam a habilidade da classe que vai
 * estreá-los. Na segunda, o que faltar fica vazio, a não ser que `encher` peça para pôr ali o que sobrou.
 */
export function arrumarBarra(ficha: Pick<Ficha, "classe" | "nivel" | "caminhos">, pedida: unknown, encher = false): Barra {
  const kit = kitDaClasse(ficha.classe);
  const abertos = espacosAbertos(ficha.nivel);
  const sabe = conhecidas(ficha);
  const lista: readonly unknown[] = Array.isArray(pedida) ? pedida : kit;
  const barra = Array.from({ length: TAMANHO_DA_BARRA }, (_, i): NomeDeHabilidade | null => {
    if (i === 0 || (i >= abertos && i < kit.length)) return kit[i] ?? null;
    return i >= abertos ? null : (sabe.find((s) => s === lista[i] && lista.indexOf(s) === i) ?? null);
  });
  const sobram = sabe.filter((s) => !barra.includes(s));
  return barra.map((nome, i) => nome ?? (i >= abertos || (i >= kit.length && !encher) ? null : (sobram.shift() ?? null)));
}
const barraDoKit = (classe: Classe): Barra => arrumarBarra({ classe, nivel: 1, caminhos: SEM_CAMINHO }, null);

/** Troca a barra. Devolve null se o pedido tiver algo que a pessoa não pode usar. */
export function montarBarra(ficha: Ficha, pedida: unknown): Ficha | null {
  const barra = arrumarBarra(ficha, pedida);
  if (!Array.isArray(pedida) || pedida.length !== barra.length || barra.some((nome, i) => nome !== pedida[i])) return null;
  return { ...ficha, barra };
}

/** Acende um nó do floco. `feitos` é quantos objetivos a pessoa já cumpriu. Devolve null se ainda não dá. */
export function aprender(ficha: Ficha, no: unknown, feitos: number): Ficha | null {
  if (!Number.isInteger(no) || (no as number) < 0 || (no as number) >= TOTAL_DE_NOS) return null;
  if (impedimento(ficha.classe, ficha.caminhos, no as number, ficha.nivel, centelhasLivres(ficha), feitos) !== null) return null;
  const depois = { ...ficha, caminhos: comNo(ficha.caminhos, no as number) };
  // A habilidade nova já entra no primeiro espaço vago.
  const nova = floco(ficha.classe)[no as number]?.talento.abre;
  const vago = ficha.barra.findIndex((nome, i) => nome === null && i < espacosAbertos(ficha.nivel));
  const pedida = nova && vago > 0 ? ficha.barra.map((nome, i) => (i === vago ? nova : nome)) : ficha.barra;
  return { ...depois, barra: arrumarBarra(depois, pedida) };
}

/** Ficha válida a partir de qualquer coisa: do banco, da rede ou de outra versão do jogo. */
export function limparFicha(bruto: { classe?: unknown; nivel?: unknown; experiencia?: unknown; pontos?: unknown; caminhos?: unknown; maestria?: unknown; barra?: unknown }, raca: Raca): Ficha {
  const inteiro = (n: unknown, maximo: number) => (Number.isInteger(n) ? Math.max(0, Math.min(maximo, n as number)) : 0);
  const nivel = Math.max(1, inteiro(bruto.nivel, NIVEL_MAXIMO));
  const dados = (typeof bruto.pontos === "object" && bruto.pontos !== null ? bruto.pontos : {}) as Record<string, unknown>;
  const pontos = Object.fromEntries(ATRIBUTOS.map((a) => [a, inteiro(dados[a], 1000)])) as Atributos;
  const classe = ehClasse(bruto.classe) ? bruto.classe : "guardiao";
  const andado: readonly unknown[] = Array.isArray(bruto.caminhos) ? bruto.caminhos : [];
  // Três números são a árvore antiga: devolve tudo em centelhas.
  const lidos: Caminhos = andado.length === 2 ? [inteiro(andado[0], 2 ** 28 - 1), inteiro(andado[1], 2 ** 28 - 1)] : SEM_CAMINHO;
  const maestria = nivel >= NIVEL_MAXIMO ? inteiro(bruto.maestria, MAESTRIA_MAXIMA) : 0;
  const caminhos = centelhasLivres({ classe, nivel, maestria, caminhos: lidos }) < 0 ? SEM_CAMINHO : lidos;
  const ficha: Ficha = {
    classe, raca, nivel, maestria, pontos, caminhos, barra: arrumarBarra({ classe, nivel, caminhos }, bruto.barra, !Array.isArray(bruto.barra) || bruto.barra.length < TAMANHO_DA_BARRA),
    experiencia: inteiro(bruto.experiencia, experienciaPara(nivel) - 1),
  };
  // Mais pontos do que o nível dá: devolve todos, para a pessoa distribuir de novo.
  return pontosLivres(ficha) < 0 ? { ...ficha, pontos: SEM_PONTOS } : ficha;
}

/** Junta experiência e sobe quantos níveis couber. */
export function ganharExperiencia(ficha: Ficha, quanto: number): Ficha {
  let { nivel, experiencia, maestria } = ficha;
  if (nivel >= NIVEL_MAXIMO && maestria >= MAESTRIA_MAXIMA) return ficha;
  experiencia += Math.max(0, Math.round(quanto));
  while (experiencia >= experienciaPara(nivel) && maestria < MAESTRIA_MAXIMA) {
    experiencia -= experienciaPara(nivel);
    if (nivel < NIVEL_MAXIMO) nivel += 1;
    else maestria += 1;
  }
  const depois = { ...ficha, nivel, maestria, experiencia: maestria >= MAESTRIA_MAXIMA ? 0 : experiencia };
  return nivel === ficha.nivel ? depois : { ...depois, barra: arrumarBarra(depois, ficha.barra, true) };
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
  const extra = RACA[raca].atributos ?? 0;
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

/** Os talentos e o que se veste, tudo somado. */
export const passivasDaFicha = ({ classe, caminhos, vestido }: Ficha): Passivas => {
  const daArvore = passivasDe(classe, caminhos);
  return vestido ? juntarPassivas(daArvore, efeitosDoVestido(vestido)) : daArvore;
};

export function numerosDe(ficha: Ficha): Numeros {
  const { classe, raca, nivel } = ficha;
  const a = atributosDe(ficha);
  const { principal, vida } = FICHAS[classe];
  const t = passivasDaFicha(ficha);
  const r = RACA[raca];
  const couro = (r.sofre ?? 1) * t.sofre;
  return {
    vida: Math.round((vida + a.vigor * 7 + (nivel - 1) * 7) * (r.vida ?? 1) * t.vida),
    dano: (0.79 + a[principal] * 0.035) * (r.dano ?? 1) * t.dano,
    cura: (0.85 + a.fe * 0.03) * t.cura,
    critico: 0.05 + a.destreza * 0.006 + (r.critico ?? 0) + t.critico,
    danoCritico: 1.5 + a.instinto * 0.02 + t.danoCritico,
    ritmo: (0.96 + a.destreza * 0.01) * t.ritmo,
    alento: 0.94 + a.destreza * 0.02,
    recarga: t.recarga / (0.985 + a.saber * 0.012),
    passo: (r.passo ?? 1) * t.passo,
    sofreFisico: couro / (0.98 + a.forca * 0.012),
    sofreElemento: couro / (0.98 + a.fe * 0.012),
    marcas: (0.96 + a.instinto * 0.015) * t.marcas,
    poder: nivel * 20 + (soma(FICHAS[classe].base) + soma(ficha.pontos)) * 5 + centelhasGastas(classe, ficha.caminhos) * 4
      + NOMES_DE_LUGAR.reduce((total, l) => total + (ficha.vestido?.[l] ? poderDaPeca(ficha.vestido[l]) : 0), 0),
  };
}

/** Experiência, pontos e árvore num texto curto, só para o dono. Classe, raça e nível já viajam à vista de todos. */
export const codificarFicha = ({ experiencia, pontos, caminhos, barra, maestria }: Ficha): string => JSON.stringify([experiencia, ATRIBUTOS.map((a) => pontos[a]), caminhos, barra, maestria]);
export function lerFicha(texto: string | undefined, classe: Classe, raca: Raca, nivel: number): Ficha {
  const [experiencia, valores, caminhos, barra, maestria] = texto ? (JSON.parse(texto) as [number, number[], number[], (string | null)[], number]) : [0, [], [], null, 0];
  return limparFicha({ classe, nivel, experiencia, caminhos, barra, maestria, pontos: Object.fromEntries(ATRIBUTOS.map((a, i) => [a, valores[i] ?? 0])) }, raca);
}
