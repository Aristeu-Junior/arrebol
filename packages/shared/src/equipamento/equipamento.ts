import { type Classe, CLASSES } from "../aparencia.ts";
import type { Passivas } from "../combate/arvore.ts";
import type { Elemento } from "../combate/elementos.ts";
import { sorteio } from "../sorteio.ts";
import { ARSENAL, type TipoDeArma } from "./armas.ts";
import { type Feitio, GUARDA_ROUPA, type Lugar, NOMES_DE_LUGAR } from "./vestes.ts";

// ------------------------------------------------------------------ raridades

/** `vezes` aumenta o que a peça dá; `linhas` são os bônus a mais; `peso` é a chance relativa ao cair. */
export const RARIDADES = [
  { nome: "Comum", cor: 0xc9c0d0, vezes: 1, linhas: 0, peso: 520, preco: 1 },
  { nome: "Incomum", cor: 0x6fd66a, vezes: 1.18, linhas: 1, peso: 280, preco: 2.2 },
  { nome: "Raro", cor: 0x5aa9ff, vezes: 1.38, linhas: 2, peso: 130, preco: 5 },
  { nome: "Épico", cor: 0xc07bff, vezes: 1.6, linhas: 3, peso: 50, preco: 12 },
  { nome: "Lendário", cor: 0xffa52e, vezes: 1.86, linhas: 4, peso: 16, preco: 30 },
  { nome: "Mítico", cor: 0xff4f6d, vezes: 2.15, linhas: 5, peso: 4, preco: 80 },
] as const;
export type Raridade = 0 | 1 | 2 | 3 | 4 | 5;
const [RARO, LENDARIO, MITICO] = [2, 4, 5] as const;

// ------------------------------------------------------------------ doms: o que só algumas peças fazem

export interface Dom {
  nome: string;
  descricao: string;
  sempre: Partial<Passivas>;
}
const doElemento = (nome: string, de: string, elemento: Elemento, verbo: string): Dom => ({
  nome, descricao: `Um em cada quatro golpes comuns ${verbo}, e o dano ${de} aumenta 10%.`, sempre: { comum: [{ marca: elemento, cada: 4 }], elemento: { [elemento]: 1.1 } },
});
export const DONS = {
  brasa: doElemento("Brasa viva", "de fogo", "fogo", "queima"),
  geada: doElemento("Fio de geada", "de gelo", "gelo", "deixa lento"),
  trovao: { nome: "Voz do trovão", descricao: "Um em cada seis golpes comuns atordoa, e o dano de raio aumenta 10%.", sempre: { comum: [{ marca: "raio", cada: 6 }], elemento: { raio: 1.1 } } },
  peste: doElemento("Peçonha", "de natureza", "natureza", "envenena"),
  sombra: doElemento("Toque da sombra", "de sombra", "sombra", "enfraquece"),
  aurora: doElemento("Primeira luz", "de luz", "luz", "expõe o inimigo"),
  sol: { nome: "Meio-dia", descricao: "O dano de luz e de fogo aumenta 9%.", sempre: { elemento: { luz: 1.09, fogo: 1.09 } } },
  sede: { nome: "Sede", descricao: "Recupera 4% do dano que causa.", sempre: { rouba: 0.04 } },
  sangria: { nome: "Sangria", descricao: "Veneno e fogo doem 20% mais e se acumulam.", sempre: { dor: 1.2, acumula: true } },
  gume: { nome: "Gume perfeito", descricao: "O crítico causa mais 25% de dano.", sempre: { danoCritico: 0.25 } },
  falcao: { nome: "Olho de falcão", descricao: "5% mais crítico.", sempre: { critico: 0.05 } },
  vento: { nome: "Leveza", descricao: "Bate 7% mais rápido.", sempre: { ritmo: 1.07 } },
  andarilho: { nome: "Pés de vento", descricao: "Anda 8% mais rápido.", sempre: { passo: 1.08 } },
  carrasco: { nome: "Carrasco", descricao: "20% mais dano em quem tem menos de 30% da vida.", sempre: { finaliza: [{ abaixo: 0.3, vezes: 1.2 }] } },
  emboscada: { nome: "Emboscada", descricao: "15% mais crítico pelas costas ou em quem está atordoado.", sempre: { costas: 0.15 } },
  furia: { nome: "Encurralado", descricao: "Com menos de 40% da vida, causa 18% mais dano.", sempre: { acuado: [{ abaixo: 0.4, causa: 1.18, sofre: 1 }] } },
  coragem: { nome: "Coragem", descricao: "Derrubar um inimigo dá Coragem por alguns segundos.", sempre: { aoDerrubar: [{ bencao: "coragem", cura: 0 }] } },
  coletor: { nome: "Colheita", descricao: "Derrubar um inimigo devolve 6% da vida.", sempre: { aoDerrubar: [{ bencao: "alimentado", cura: 0.06 }] } },
  espinhos: { nome: "Espinhos", descricao: "Devolve 12% de cada golpe recebido.", sempre: { devolve: 0.12 } },
  sabio: { nome: "Mente clara", descricao: "Habilidades voltam 6% mais cedo.", sempre: { recarga: 0.94 } },
  bencao: { nome: "Bênção", descricao: "Curas e escudos 12% mais fortes.", sempre: { cura: 1.12 } },
  muralha: { nome: "Pedra viva", descricao: "Sofre 6% menos.", sempre: { sofre: 0.94 } },
  gigante: { nome: "Sangue de gigante", descricao: "8% mais vida.", sempre: { vida: 1.08 } },
} as const satisfies Record<string, Dom>;
export type NomeDeDom = keyof typeof DONS;

// ------------------------------------------------------------------ catálogo

export interface Molde {
  id: string;
  nome: string;
  lugar: Lugar;
  /** Só nas armas. */
  tipo: TipoDeArma | null;
  /** Só no que se veste. */
  feitio: Feitio | null;
  nivel: number;
  /** Quem deixa cair. `vila` quer dizer que os mercadores vendem. */
  de: readonly string[];
  dom: NomeDeDom | null;
  /** Única: só existe lendária ou mítica. */
  unica: boolean;
  desenho: string;
  conto: string;
}

export const emSlug = (nome: string): string => nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function lerLinhas(texto: string, lugar: Lugar, tipo: TipoDeArma | null): Molde[] {
  return texto.trim().split("\n").map((linha) => {
    const partes = linha.split("|");
    const [bruto = "", nivel = "1", de = "", dom = ""] = partes;
    const [feitio, desenho = "", conto = ""] = tipo ? [null, partes[4], partes[5]] : [partes[4] as Feitio, partes[5], partes[6]];
    const unica = bruto.startsWith("*");
    const nome = unica ? bruto.slice(1) : bruto;
    return { id: emSlug(nome), nome, lugar, tipo, feitio, nivel: Number(nivel), de: de.split(","), dom: dom === "" ? null : (dom as NomeDeDom), unica, desenho, conto };
  });
}

export const MOLDES: readonly Molde[] = [
  ...(Object.entries(ARSENAL) as [TipoDeArma, string][]).flatMap(([tipo, texto]) => lerLinhas(texto, "arma", tipo)),
  ...(Object.entries(GUARDA_ROUPA) as [Exclude<Lugar, "arma">, string][]).flatMap(([lugar, texto]) => lerLinhas(texto, lugar, null)),
];
const porId = new Map(MOLDES.map((m) => [m.id, m]));
export const moldeDe = (id: string): Molde | undefined => porId.get(id);

/** Os tipos de arma que cada classe sabe usar. O que se veste serve em qualquer um. */
export const ARMAS_QUE_USA: Readonly<Record<Classe, readonly TipoDeArma[]>> = {
  guardiao: ["reta", "machado", "lanca", "martelo"],
  lamina: ["curva", "katana", "adaga", "foice"],
  cacador: ["arco", "besta", "adaga"],
  mago: ["cajado", "baculo", "adaga"],
  sacerdote: ["maca", "martelo", "baculo"],
  bardo: ["instrumento", "fina", "adaga"],
};
export const quemUsa = (tipo: TipoDeArma): Classe[] => CLASSES.filter((c) => ARMAS_QUE_USA[c].includes(tipo));

// ------------------------------------------------------------------ peças de verdade

/** Uma peça que alguém tem. Tudo o que ela dá sai destes quatro números. */
export interface Peca {
  molde: string;
  raridade: Raridade;
  nivel: number;
  /** Decide quais bônus vieram e quanto valem. */
  semente: number;
}
export type Vestido = Partial<Record<Lugar, Peca>>;
export const PECAS_NA_MOCHILA = 40;
/** Uma peça pode cair até tantos níveis acima do molde dela. */
const FOLGA_DE_NIVEL = 8;
const SEMENTES = 1_000_000;

const pisoDe = (m: Molde): Raridade => (m.unica ? LENDARIO : m.dom ? RARO : 0);

/** Lê uma peça vinda do banco ou da rede. O que não existir vira null. */
export function limparPeca(bruto: unknown): Peca | null {
  const [molde, raridade, nivel, semente] = Array.isArray(bruto) ? (bruto as unknown[]) : [];
  const m = typeof molde === "string" ? porId.get(molde) : undefined;
  if (!m || ![raridade, nivel, semente].every(Number.isInteger)) return null;
  return {
    molde: m.id,
    raridade: Math.max(pisoDe(m), Math.min(MITICO, raridade as number)) as Raridade,
    nivel: Math.max(m.nivel, Math.min(m.nivel + FOLGA_DE_NIVEL, nivel as number)),
    semente: Math.max(0, Math.min(SEMENTES, semente as number)),
  };
}
export const codificarPeca = ({ molde, raridade, nivel, semente }: Peca): readonly [string, number, number, number] => [molde, raridade, nivel, semente];

export const podeUsar = (classe: Classe, m: Molde): boolean => m.tipo === null || ARMAS_QUE_USA[classe].includes(m.tipo);

// ------------------------------------------------------------------ o que ela dá

export interface Linha {
  texto: string;
  sempre: Partial<Passivas>;
}
const porcento = (n: number) => `${(Math.round(n * 1000) / 10).toLocaleString("pt-BR")}%`;

/** Cada bônus possível, com o valor no nível 1 e quanto cresce por nível. */
const BONUS: readonly { nome: string; de: number; mais: number; faz: (v: number) => Linha }[] = [
  { nome: "vida", de: 0.02, mais: 0.0012, faz: (v) => ({ texto: `+${porcento(v)} de vida`, sempre: { vida: 1 + v } }) },
  { nome: "dano", de: 0.012, mais: 0.0009, faz: (v) => ({ texto: `+${porcento(v)} de dano`, sempre: { dano: 1 + v } }) },
  { nome: "critico", de: 0.008, mais: 0.0006, faz: (v) => ({ texto: `+${porcento(v)} de crítico`, sempre: { critico: v } }) },
  { nome: "danoCritico", de: 0.04, mais: 0.0025, faz: (v) => ({ texto: `+${porcento(v)} de dano crítico`, sempre: { danoCritico: v } }) },
  { nome: "cura", de: 0.02, mais: 0.0014, faz: (v) => ({ texto: `Curas e escudos +${porcento(v)}`, sempre: { cura: 1 + v } }) },
  { nome: "ritmo", de: 0.01, mais: 0.0007, faz: (v) => ({ texto: `Golpe comum ${porcento(v)} mais rápido`, sempre: { ritmo: 1 + v } }) },
  { nome: "passo", de: 0.006, mais: 0.0004, faz: (v) => ({ texto: `Anda ${porcento(v)} mais rápido`, sempre: { passo: 1 + v } }) },
  { nome: "marcas", de: 0.03, mais: 0.002, faz: (v) => ({ texto: `Marcas duram ${porcento(v)} mais`, sempre: { marcas: 1 + v } }) },
  { nome: "dor", de: 0.03, mais: 0.002, faz: (v) => ({ texto: `Veneno e fogo doem ${porcento(v)} mais`, sempre: { dor: 1 + v } }) },
  { nome: "recarga", de: 0.008, mais: 0.0006, faz: (v) => ({ texto: `Habilidades voltam ${porcento(v)} mais cedo`, sempre: { recarga: 1 - v } }) },
  { nome: "rouba", de: 0.005, mais: 0.0003, faz: (v) => ({ texto: `Recupera ${porcento(v)} do dano`, sempre: { rouba: v } }) },
  { nome: "sofre", de: 0.008, mais: 0.0005, faz: (v) => ({ texto: `Sofre ${porcento(v)} menos`, sempre: { sofre: 1 - v } }) },
  { nome: "devolve", de: 0.02, mais: 0.0014, faz: (v) => ({ texto: `Devolve ${porcento(v)} do golpe`, sempre: { devolve: v } }) },
];

/** O que cada lugar dá sempre: parte do total por nível, em vida, dano e proteção. */
const BASE: Readonly<Record<Lugar, { vida?: number; dano?: number; sofre?: number; passo?: number; recarga?: number; critico?: number }>> = {
  arma: { dano: 1 },
  elmo: { vida: 0.28 }, ombros: { vida: 0.16, sofre: 0.12 }, armadura: { vida: 0.4, sofre: 0.3 }, botas: { vida: 0.12, sofre: 0.08, passo: 0.01 }, capa: { sofre: 0.18, vida: 0.06 },
  amuleto: { recarga: 0.35 }, anel: { critico: 0.35 },
};
/** Metal protege, couro acerta melhor, tecido faz a magia voltar mais cedo. */
const DO_FEITIO: Readonly<Record<Feitio, { sofre: number; critico: number; recarga: number }>> = {
  metal: { sofre: 0.12, critico: 0, recarga: 0 }, couro: { sofre: 0, critico: 0.14, recarga: 0 }, tecido: { sofre: 0, critico: 0, recarga: 0.16 },
};
const NO_CORPO: readonly Lugar[] = ["elmo", "ombros", "armadura", "botas", "capa"];

const prontas = new Map<string, readonly Linha[]>();
const LIMITE_DE_PRONTAS = 4000;

/** Todas as linhas da peça: a base, os bônus sorteados e o dom. */
export function linhasDe(peca: Peca): readonly Linha[] {
  const chave = codificarPeca(peca).join();
  let linhas = prontas.get(chave);
  if (!linhas) {
    if (prontas.size > LIMITE_DE_PRONTAS) prontas.clear();
    prontas.set(chave, (linhas = calcularLinhas(peca)));
  }
  return linhas;
}

function calcularLinhas({ molde, raridade, nivel, semente }: Peca): Linha[] {
  const m = porId.get(molde);
  if (!m) return [];
  const { vezes, linhas } = RARIDADES[raridade];
  const b = BASE[m.lugar];
  const forca = (0.03 + nivel * 0.006) * vezes;
  const f = m.feitio && NO_CORPO.includes(m.lugar) ? DO_FEITIO[m.feitio] : null;
  const acaso = sorteio(semente * 7919 + nivel);
  const saida: Linha[] = [];
  const por = (v: number | undefined, faz: (v: number) => Linha) => v && saida.push(faz(Math.round(v * 1000) / 1000));
  por((b.dano ?? 0) * forca, (v) => ({ texto: `+${porcento(v)} de dano`, sempre: { dano: 1 + v } }));
  por((b.vida ?? 0) * forca, (v) => ({ texto: `+${porcento(v)} de vida`, sempre: { vida: 1 + v } }));
  por(((b.sofre ?? 0) + (f?.sofre ?? 0)) * forca * 0.6, (v) => ({ texto: `Sofre ${porcento(v)} menos`, sempre: { sofre: 1 - v } }));
  por(((b.critico ?? 0) + (f?.critico ?? 0)) * forca * 0.6, (v) => ({ texto: `+${porcento(v)} de crítico`, sempre: { critico: v } }));
  por(((b.recarga ?? 0) + (f?.recarga ?? 0)) * forca * 0.6, (v) => ({ texto: `Habilidades voltam ${porcento(v)} mais cedo`, sempre: { recarga: 1 - v } }));
  por(b.passo && b.passo * vezes, (v) => ({ texto: `Anda ${porcento(v)} mais rápido`, sempre: { passo: 1 + v } }));
  const livres = [...BONUS];
  for (let i = 0; i < linhas; i++) {
    const [sorteado] = livres.splice(Math.floor(acaso() * livres.length), 1);
    if (!sorteado) break;
    const v = (sorteado.de + sorteado.mais * nivel) * (0.75 + acaso() * 0.5) * (0.8 + vezes * 0.2);
    saida.push(sorteado.faz(Math.round(v * 1000) / 1000));
  }
  return saida;
}

export const domDe = ({ molde }: Peca): Dom | null => {
  const dom = porId.get(molde)?.dom;
  return dom ? DONS[dom] : null;
};

/** Tudo o que o que se veste liga, para juntar com os talentos. */
export function efeitosDoVestido(vestido: Vestido): Partial<Passivas>[] {
  return NOMES_DE_LUGAR.flatMap((lugar) => {
    const peca = vestido[lugar];
    if (!peca) return [];
    const dom = domDe(peca);
    return [...linhasDe(peca).map((l) => l.sempre), ...(dom ? [dom.sempre] : [])];
  });
}

/** Um número só, para comparar duas peças num relance. */
export function poderDaPeca(peca: Peca): number {
  const { vezes, linhas } = RARIDADES[peca.raridade];
  return Math.round((8 + peca.nivel * 3) * vezes + linhas * 4 + (domDe(peca) ? 12 : 0));
}
export const precoDaPeca = (peca: Peca): number => Math.max(2, Math.round((4 + peca.nivel * 3) * RARIDADES[peca.raridade].preco));
/** Quanto os mercadores cobram: bem mais do que pagam. */
export const CUSTO_NA_LOJA = 5;

// ------------------------------------------------------------------ o que cai

const doBicho = new Map<string, Molde[]>();
for (const m of MOLDES) for (const de of m.de) doBicho.set(de, [...(doBicho.get(de) ?? []), m]);
export const moldesDe = (quem: string): readonly Molde[] => doBicho.get(quem) ?? [];

/** Sorteia uma raridade a partir de um piso. A `sorte` puxa para cima. */
export function sortearRaridade(acaso: () => number, sorte = 1, piso: Raridade = 0): Raridade {
  const pesos = RARIDADES.map(({ peso }, i) => (i < piso ? 0 : peso * sorte ** i));
  let resto = acaso() * pesos.reduce((a, b) => a + b, 0);
  for (const [i, peso] of pesos.entries()) if ((resto -= peso) < 0) return i as Raridade;
  return piso;
}

export function fazerPeca(m: Molde, nivel: number, raridade: Raridade, acaso: () => number): Peca {
  return { molde: m.id, raridade: Math.max(pisoDe(m), raridade) as Raridade, nivel: Math.max(m.nivel, Math.min(m.nivel + FOLGA_DE_NIVEL, nivel)), semente: Math.floor(acaso() * SEMENTES) };
}

const CHANCE = { comum: 0.085, chefe: 1 } as const;
const [SORTE_DO_CHEFE, CHANCE_DE_SERVIR] = [2.1, 0.55];

/** O que um bicho deixa. O chefe sempre deixa alguma coisa, e melhor. */
export function sortearDespojo(tipo: string, nivel: number, chefe: boolean, classe: Classe, sorte: number, acaso: () => number): Peca | null {
  if (acaso() >= (chefe ? CHANCE.chefe : CHANCE.comum * sorte)) return null;
  const dele = moldesDe(tipo).filter((m) => m.nivel <= nivel + 2);
  const piso = chefe ? (Math.min(...dele.map(pisoDe), LENDARIO) as Raridade) : 0;
  const raridade = sortearRaridade(acaso, (chefe ? SORTE_DO_CHEFE : 1) * sorte, piso);
  // A raridade vem primeiro: peça com dom só entra no sorteio quando sai rara, e a única só quando sai lendária.
  let podem = dele.filter((m) => pisoDe(m) <= raridade);
  if (podem.length === 0) return null;
  // Mais da metade das vezes, algo que a pessoa consegue usar.
  const servem = podem.filter((m) => podeUsar(classe, m));
  if (servem.length > 0 && acaso() < CHANCE_DE_SERVIR) podem = servem;
  // Entre as que podem cair, as mais especiais têm preferência quando a raridade permite.
  const especiais = podem.filter((m) => pisoDe(m) === Math.max(...podem.map(pisoDe)));
  const lista = raridade >= LENDARIO && acaso() < 0.6 ? especiais : podem;
  const m = lista[Math.floor(acaso() * lista.length)];
  return m ? fazerPeca(m, nivel, raridade, acaso) : null;
}

// ------------------------------------------------------------------ o que os outros veem

/** O que aparece no corpo, num texto curto: `molde:raridade`, separados por vírgula. */
export const mostrar = (vestido: Vestido): string =>
  (["arma", "elmo", "ombros", "armadura", "botas", "capa"] as const).flatMap((l) => (vestido[l] ? `${vestido[l].molde}:${vestido[l].raridade}` : [])).join(",");

export function lerMostra(texto: unknown): { molde: Molde; raridade: Raridade }[] {
  if (typeof texto !== "string" || texto.length > 400) return [];
  const vistos = new Set<Lugar>();
  return texto.split(",").flatMap((parte) => {
    const [id = "", r = "0"] = parte.split(":");
    const molde = porId.get(id);
    if (!molde || vistos.has(molde.lugar)) return [];
    vistos.add(molde.lugar);
    return [{ molde, raridade: Math.max(0, Math.min(MITICO, Number.parseInt(r, 10) || 0)) as Raridade }];
  });
}
/** Só o que faz sentido passa. */
export const limparMostra = (texto: unknown): string => lerMostra(texto).map(({ molde, raridade }) => `${molde.id}:${raridade}`).join(",");
