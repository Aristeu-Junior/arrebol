import type { Raca } from "../aparencia.ts";
import type { NomeDeBencao } from "../combate/bencaos.ts";
import type { TipoDeBicho } from "../combate/bichos.ts";
import type { Ponto } from "../mundo/movimento.ts";
import { DESPOJO, item, ITENS, type NomeDeItem, NOMES_DE_ITEM, PRECO_DE_AMOLAR, TAMANHO_DA_PILHA, type UsoDoItem } from "./itens.ts";
import { morador, MORADORES, type NomeDeMorador } from "./moradores.ts";
import { type NomeDeObjetivo, NOMES_DE_OBJETIVO, objetivo, OBJETIVOS } from "./objetivos.ts";

/** Ouro, coisas e o que a pessoa já fez pelos moradores. Tudo aqui é decidido no servidor. */
export interface Bolsa {
  ouro: number;
  itens: Partial<Record<NomeDeItem, number>>;
  feitos: readonly NomeDeObjetivo[];
  /** O que está em andamento, com a contagem. */
  ativos: Partial<Record<NomeDeObjetivo, number>>;
}

const OURO_MAXIMO = 9_999_999;
/** O dom do Goblin. */
const FARO = { ouro: 1.25, coisas: 1.3 } as const;

export const bolsaNova = (): Bolsa => ({ ouro: 0, itens: {}, feitos: [], ativos: { "boas-vindas": 0 } });

const ehInteiro = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);
const tem = <T extends object>(tabela: T, chave: unknown): chave is Extract<keyof T, string> => typeof chave === "string" && Object.hasOwn(tabela, chave);
const objetoDe = (bruto: unknown) => (typeof bruto === "object" && bruto !== null && !Array.isArray(bruto) ? bruto : {}) as Record<string, unknown>;

/** Serve para o que vem do banco e da rede: o que não existir some, o que passar do limite é cortado. */
export function limparBolsa(bruto: unknown): Bolsa {
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto) || Object.keys(bruto).length === 0) return bolsaNova();
  const { ouro, itens, feitos, ativos } = bruto as Record<string, unknown>;
  const lista = Array.isArray(feitos) ? feitos : [];
  const prontos = NOMES_DE_OBJETIVO.filter((o) => lista.includes(o));
  const [coisas, andando] = [objetoDe(itens), objetoDe(ativos)];
  return {
    ouro: ehInteiro(ouro) ? Math.max(0, Math.min(OURO_MAXIMO, ouro)) : 0,
    itens: Object.fromEntries(NOMES_DE_ITEM.flatMap((nome) => (ehInteiro(coisas[nome]) && coisas[nome] > 0 ? [[nome, Math.min(TAMANHO_DA_PILHA, coisas[nome])]] : []))),
    feitos: prontos,
    ativos: Object.fromEntries(NOMES_DE_OBJETIVO.flatMap((o) => (!prontos.includes(o) && ehInteiro(andando[o]) && andando[o] >= 0 ? [[o, andando[o]]] : []))),
  };
}

export const codificarBolsa = (bolsa: Bolsa): string => JSON.stringify(bolsa);
export function lerBolsa(texto: unknown): Bolsa {
  try {
    return limparBolsa(typeof texto === "string" ? JSON.parse(texto) : null);
  } catch {
    return bolsaNova();
  }
}

// ---------------------------------------------------------------- objetivos

export function progresso(bolsa: Bolsa, nome: NomeDeObjetivo): { feito: number; de: number } {
  const { meta } = objetivo(nome);
  if (meta.tipo === "falar") return { feito: 1, de: 1 };
  const de = meta.tipo === "visitar" ? 1 : meta.quantos;
  const contado = meta.tipo === "juntar" ? (bolsa.itens[meta.item] ?? 0) : (bolsa.ativos[nome] ?? 0);
  return { feito: Math.min(de, contado), de };
}
export const cumprido = (bolsa: Bolsa, nome: NomeDeObjetivo): boolean => {
  const { feito, de } = progresso(bolsa, nome);
  return feito >= de;
};

export const emAndamento = (bolsa: Bolsa): NomeDeObjetivo[] => NOMES_DE_OBJETIVO.filter((o) => bolsa.ativos[o] !== undefined);

/** O que este morador tem a pedir agora. */
export const disponiveis = (bolsa: Bolsa, nivel: number, quem: NomeDeMorador): NomeDeObjetivo[] =>
  NOMES_DE_OBJETIVO.filter((nome) => {
    const o = objetivo(nome);
    return o.de === quem && nivel >= o.nivel && bolsa.ativos[nome] === undefined && !bolsa.feitos.includes(nome) && o.depois.every((d) => (bolsa.feitos as readonly string[]).includes(d));
  });

/** O que já dá para entregar a ele. */
export const entregaveis = (bolsa: Bolsa, quem: NomeDeMorador): NomeDeObjetivo[] => emAndamento(bolsa).filter((o) => objetivo(o).para === quem && cumprido(bolsa, o));

/** Para onde a pessoa deve ir agora por causa de um objetivo. */
export function destinoDe(bolsa: Bolsa, nome: NomeDeObjetivo): { onde: Ponto; nome: string } {
  const { meta, para } = objetivo(nome);
  if (meta.tipo === "falar" || cumprido(bolsa, nome)) return { onde: morador(para).onde, nome: morador(para).nome };
  return { onde: meta.onde, nome: meta.lugar };
}

// ---------------------------------------------------------------- o que acontece no mundo

const guardarItem = (bolsa: Bolsa, nome: NomeDeItem, quantos: number): Bolsa => {
  const total = Math.min(TAMANHO_DA_PILHA, (bolsa.itens[nome] ?? 0) + quantos);
  const { [nome]: _antes, ...resto } = bolsa.itens;
  return { ...bolsa, itens: total > 0 ? { ...resto, [nome]: total } : resto };
};
const pagar = (bolsa: Bolsa, quanto: number): Bolsa => ({ ...bolsa, ouro: Math.min(OURO_MAXIMO, bolsa.ouro + quanto) });

export function aoDerrotar(bolsa: Bolsa, tipo: TipoDeBicho, nivel: number, nivelDaPessoa: number, raca: Raca, acaso: () => number): { bolsa: Bolsa; ouro: number; item: NomeDeItem | null } {
  const despojo = DESPOJO[tipo];
  if (!despojo) return { bolsa, ouro: 0, item: null };
  const goblin = raca === "goblin";
  // Bicho fraco demais para a pessoa rende pouco, como já é com a experiência.
  const vale = nivelDaPessoa - nivel >= 6 ? 0.25 : 1;
  const ouro = Math.max(1, Math.round((2 + nivel * 1.4) * (0.8 + acaso() * 0.5) * vale * (goblin ? FARO.ouro : 1)));
  const [coisa, chance] = despojo;
  const achou = acaso() < chance * (goblin ? FARO.coisas : 1) ? coisa : null;
  const ativos = { ...bolsa.ativos };
  for (const nome of emAndamento(bolsa)) {
    const { meta } = objetivo(nome);
    if (meta.tipo === "derrotar" && meta.bicho === tipo) ativos[nome] = Math.min(meta.quantos, (ativos[nome] ?? 0) + 1);
  }
  const com = pagar({ ...bolsa, ativos }, ouro);
  return { bolsa: achou ? guardarItem(com, achou, 1) : com, ouro, item: achou };
}

/** Devolve a bolsa nova se este lugar era o que algum objetivo pedia para ver. */
export function aoPisar(bolsa: Bolsa, { x, y }: Ponto): Bolsa | null {
  const visto = emAndamento(bolsa).find((nome) => {
    const { meta } = objetivo(nome);
    return meta.tipo === "visitar" && !cumprido(bolsa, nome) && Math.hypot(meta.onde.x - x, meta.onde.y - y) <= meta.raio;
  });
  return visto ? { ...bolsa, ativos: { ...bolsa.ativos, [visto]: 1 } } : null;
}

// ---------------------------------------------------------------- conversa e comércio

export type Pedido = { com: NomeDeMorador } & (
  | { acao: "aceitar" | "entregar"; objetivo: NomeDeObjetivo }
  | { acao: "comprar" | "vender"; item: NomeDeItem; quantos: number }
  | { acao: "amolar" }
);

/** Confere um pedido que chegou de fora. */
export function lerPedido(bruto: unknown): Pedido | null {
  const { com, acao, objetivo: qual, item: coisa, quantos } = objetoDe(bruto);
  if (!tem(MORADORES, com)) return null;
  if (acao === "amolar") return { com, acao };
  if ((acao === "aceitar" || acao === "entregar") && tem(OBJETIVOS, qual)) return { com, acao, objetivo: qual };
  if ((acao === "comprar" || acao === "vender") && tem(ITENS, coisa) && ehInteiro(quantos) && quantos >= 1 && quantos <= TAMANHO_DA_PILHA) return { com, acao, item: coisa, quantos };
  return null;
}

export type Trato = { bolsa: Bolsa; experiencia?: number; bencao?: NomeDeBencao } | { recusa: string };

/** Tudo o que se combina com um morador. Quem chama já conferiu que a pessoa está perto dele. */
export function tratar(bolsa: Bolsa, nivel: number, pedido: Pedido): Trato {
  const quem = morador(pedido.com);
  switch (pedido.acao) {
    case "aceitar": {
      if (!disponiveis(bolsa, nivel, pedido.com).includes(pedido.objetivo)) return { recusa: `${quem.nome} não tem isso a pedir agora.` };
      return { bolsa: { ...bolsa, ativos: { ...bolsa.ativos, [pedido.objetivo]: 0 } } };
    }
    case "entregar": {
      const nome = pedido.objetivo;
      if (!entregaveis(bolsa, pedido.com).includes(nome)) return { recusa: "Ainda falta alguma coisa." };
      const { meta, premio } = objetivo(nome);
      const { [nome]: _feito, ...ativos } = bolsa.ativos;
      let nova = pagar({ ...bolsa, ativos, feitos: [...bolsa.feitos, nome] }, premio.ouro);
      if (meta.tipo === "juntar") nova = guardarItem(nova, meta.item, -meta.quantos);
      for (const [coisa, quantos] of Object.entries(premio.itens ?? {})) nova = guardarItem(nova, coisa as NomeDeItem, quantos);
      return { bolsa: nova, experiencia: premio.experiencia };
    }
    case "comprar": {
      const { compra, nome } = item(pedido.item);
      if (!compra || !quem.vende?.includes(pedido.item)) return { recusa: `${quem.nome} não vende isso.` };
      if (bolsa.ouro < compra * pedido.quantos) return { recusa: "O ouro não dá." };
      if ((bolsa.itens[pedido.item] ?? 0) + pedido.quantos > TAMANHO_DA_PILHA) return { recusa: `Não cabe mais: ${nome}.` };
      return { bolsa: guardarItem(pagar(bolsa, -compra * pedido.quantos), pedido.item, pedido.quantos) };
    }
    case "vender": {
      const { venda } = item(pedido.item);
      if (!venda || !quem.compra?.includes(pedido.item)) return { recusa: `${quem.nome} não compra isso.` };
      if ((bolsa.itens[pedido.item] ?? 0) < pedido.quantos) return { recusa: "Você não tem tantos." };
      return { bolsa: guardarItem(pagar(bolsa, venda * pedido.quantos), pedido.item, -pedido.quantos) };
    }
    case "amolar": {
      if (!quem.amola) return { recusa: `${quem.nome} não mexe com armas.` };
      if (bolsa.ouro < PRECO_DE_AMOLAR) return { recusa: "O ouro não dá." };
      return { bolsa: pagar(bolsa, -PRECO_DE_AMOLAR), bencao: "afiada" };
    }
  }
}

export function usarItem(bolsa: Bolsa, bruto: unknown): { bolsa: Bolsa; uso: UsoDoItem } | { recusa: string } {
  if (!tem(ITENS, bruto) || (bolsa.itens[bruto] ?? 0) < 1) return { recusa: "Você não tem isso." };
  const { uso } = item(bruto);
  return uso ? { bolsa: guardarItem(bolsa, bruto, -1), uso } : { recusa: "Isso não serve para usar. Talvez alguém compre." };
}
