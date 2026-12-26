import type { Raca } from "../aparencia.ts";
import type { Classe } from "../aparencia.ts";
import type { NomeDeBencao } from "../combate/bencaos.ts";
import { fichaDe, type TipoDeBicho } from "../combate/bichos.ts";
import {
  codificarPeca, CUSTO_NA_LOJA, fazerPeca, limparPeca, type Lugar, LUGARES, moldeDe, moldesDe, NOMES_DE_LUGAR, type Peca, PECAS_NA_MOCHILA, podeUsar, precoDaPeca, sortearDespojo, type Vestido,
} from "../equipamento/index.ts";
import { BLOCO } from "../mundo/mapa.ts";
import type { Ponto } from "../mundo/movimento.ts";
import { REGIOES } from "../mundo/regioes.ts";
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
  /** Armas e roupas guardadas. */
  pecas: readonly Peca[];
  vestido: Vestido;
  /** Regiões onde já se pisou: para elas se viaja pelo mapa. */
  marcos: readonly string[];
}

const OURO_MAXIMO = 9_999_999;
/** O dom do Goblin. */
const FARO = { ouro: 1.25, coisas: 1.3 } as const;

export const bolsaNova = (): Bolsa => ({ ouro: 0, itens: {}, feitos: [], ativos: { "boas-vindas": 0 }, pecas: [], vestido: {}, marcos: [] });

const ehInteiro = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);
const tem = <T extends object>(tabela: T, chave: unknown): chave is Extract<keyof T, string> => typeof chave === "string" && Object.hasOwn(tabela, chave);
const objetoDe = (bruto: unknown) => (typeof bruto === "object" && bruto !== null && !Array.isArray(bruto) ? bruto : {}) as Record<string, unknown>;

/** Serve para o que vem do banco e da rede: o que não existir some, o que passar do limite é cortado. */
export function limparBolsa(bruto: unknown): Bolsa {
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto) || Object.keys(bruto).length === 0) return bolsaNova();
  const { ouro, itens, feitos, ativos, pecas, vestido, marcos } = bruto as Record<string, unknown>;
  const lista = Array.isArray(feitos) ? feitos : [];
  const prontos = NOMES_DE_OBJETIVO.filter((o) => lista.includes(o));
  const [coisas, andando] = [objetoDe(itens), objetoDe(ativos)];
  return {
    ouro: ehInteiro(ouro) ? Math.max(0, Math.min(OURO_MAXIMO, ouro)) : 0,
    itens: Object.fromEntries(NOMES_DE_ITEM.flatMap((nome) => (ehInteiro(coisas[nome]) && coisas[nome] > 0 ? [[nome, Math.min(TAMANHO_DA_PILHA, coisas[nome])]] : []))),
    feitos: prontos,
    ativos: Object.fromEntries(NOMES_DE_OBJETIVO.flatMap((o) => (!prontos.includes(o) && ehInteiro(andando[o]) && andando[o] >= 0 ? [[o, andando[o]]] : []))),
    marcos: REGIOES.flatMap(({ id }) => (Array.isArray(marcos) && marcos.includes(id) ? [id] : [])),
    pecas: (Array.isArray(pecas) ? pecas : []).slice(0, PECAS_NA_MOCHILA).flatMap((p) => limparPeca(p) ?? []),
    vestido: Object.fromEntries((Array.isArray(vestido) ? vestido : []).flatMap((p) => {
      const peca = limparPeca(p);
      const lugar = peca && moldeDe(peca.molde)?.lugar;
      return peca && lugar ? [[lugar, peca]] : [];
    })),
  };
}

/** Do jeito que se guarda e viaja: cada peça vira uma listinha. É também o que `limparBolsa` sabe ler. */
export const enxugarBolsa = ({ pecas, vestido, ...resto }: Bolsa): Record<string, unknown> => ({
  ...resto, pecas: pecas.map(codificarPeca), vestido: NOMES_DE_LUGAR.flatMap((l) => (vestido[l] ? [codificarPeca(vestido[l])] : [])),
});
export const codificarBolsa = (bolsa: Bolsa): string => JSON.stringify(enxugarBolsa(bolsa));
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

export interface Achado {
  bolsa: Bolsa;
  ouro: number;
  item: NomeDeItem | null;
  peca: Peca | null;
}
/** Quem ainda não tem nada encontra a primeira peça mais cedo. */
const SORTE_DE_PRINCIPIANTE = 4;

export function aoDerrotar(bolsa: Bolsa, tipo: TipoDeBicho, nivel: number, quem: { nivel: number; raca: Raca; classe: Classe }, acaso: () => number): Achado {
  const ficha = fichaDe(tipo);
  if (ficha.experiencia === 0) return { bolsa, ouro: 0, item: null, peca: null };
  const goblin = quem.raca === "goblin";
  // Bicho fraco demais para a pessoa rende pouco, como já é com a experiência.
  const fraco = quem.nivel - nivel >= 6;
  const chefe = ficha.chefe === true;
  const ouro = Math.max(1, Math.round((2 + nivel * 1.4) * (chefe ? 9 : 1) * (0.8 + acaso() * 0.5) * (fraco ? 0.25 : 1) * (goblin ? FARO.ouro : 1)));
  const [coisa, chance] = DESPOJO[tipo] ?? [null, 0];
  const achou = coisa && acaso() < chance * (goblin ? FARO.coisas : 1) ? coisa : null;
  const vazio = bolsa.pecas.length === 0 && Object.keys(bolsa.vestido).length === 0;
  const sorte = (goblin ? FARO.coisas : 1) * (fraco ? 0.35 : 1) * (vazio ? SORTE_DE_PRINCIPIANTE : 1);
  const peca = sortearDespojo(tipo, nivel, chefe, quem.classe, vazio && !chefe ? sorte : Math.min(sorte, 1.3), acaso);
  const ativos = { ...bolsa.ativos };
  for (const nome of emAndamento(bolsa)) {
    const { meta } = objetivo(nome);
    if (meta.tipo === "derrotar" && meta.bicho === tipo) ativos[nome] = Math.min(meta.quantos, (ativos[nome] ?? 0) + 1);
  }
  let com = pagar({ ...bolsa, ativos }, ouro);
  if (achou) com = guardarItem(com, achou, 1);
  // Mochila cheia: a peça vira ouro na hora, para nada se perder no chão.
  if (peca) com = com.pecas.length < PECAS_NA_MOCHILA ? { ...com, pecas: [...com.pecas, peca] } : pagar(com, precoDaPeca(peca));
  return { bolsa: com, ouro, item: achou, peca };
}

// ---------------------------------------------------------------- vestir

export type Troca = { acao: "vestir" | "largar"; semente: number } | { acao: "tirar"; lugar: Lugar };

export function lerTroca(bruto: unknown): Troca | null {
  const { acao, semente, lugar } = objetoDe(bruto);
  if ((acao === "vestir" || acao === "largar") && ehInteiro(semente)) return { acao, semente };
  return acao === "tirar" && tem(LUGARES, lugar) ? { acao, lugar } : null;
}

/** Veste, tira ou joga fora uma peça. */
export function trocarPeca(bolsa: Bolsa, quem: { nivel: number; classe: Classe }, troca: Troca): { bolsa: Bolsa } | { recusa: string } {
  if (troca.acao === "tirar") {
    const { [troca.lugar]: peca, ...vestido } = bolsa.vestido;
    if (!peca) return { recusa: "Não há nada aí." };
    if (bolsa.pecas.length >= PECAS_NA_MOCHILA) return { recusa: "A mochila está cheia." };
    return { bolsa: { ...bolsa, vestido, pecas: [...bolsa.pecas, peca] } };
  }
  const qual = bolsa.pecas.findIndex((p) => p.semente === troca.semente);
  const peca = bolsa.pecas[qual];
  const molde = peca && moldeDe(peca.molde);
  if (!peca || !molde) return { recusa: "Você não tem isso." };
  const resto = bolsa.pecas.filter((_, i) => i !== qual);
  if (troca.acao === "largar") return { bolsa: { ...bolsa, pecas: resto } };
  if (!podeUsar(quem.classe, molde)) return { recusa: "Sua classe não luta com isso." };
  if (quem.nivel < peca.nivel) return { recusa: `Pede nível ${peca.nivel}.` };
  const antes = bolsa.vestido[molde.lugar];
  return { bolsa: { ...bolsa, vestido: { ...bolsa.vestido, [molde.lugar]: peca }, pecas: antes ? [...resto, antes] : resto } };
}

/** Trocou de classe: a arma que não serve mais volta para a mochila. */
export function acertarVestido(bolsa: Bolsa, classe: Classe): Bolsa {
  const { arma, ...resto } = bolsa.vestido;
  const molde = arma && moldeDe(arma.molde);
  return !arma || (molde && podeUsar(classe, molde)) ? bolsa : { ...bolsa, vestido: resto, pecas: [...bolsa.pecas, arma].slice(-PECAS_NA_MOCHILA) };
}

/** Comprada na feira: sempre comum, sempre no nível do molde. */
export const pecaDaFeira = (molde: string, semente: number): Peca | null => {
  const m = moldesDe("vila").find(({ id }) => id === molde);
  return m ? fazerPeca(m, m.nivel, 0, () => semente) : null;
};

/** Devolve a bolsa nova se este lugar era o que algum objetivo pedia para ver. */
export function aoPisar(bolsa: Bolsa, { x, y }: Ponto): Bolsa | null {
  const visto = emAndamento(bolsa).find((nome) => {
    const { meta } = objetivo(nome);
    return meta.tipo === "visitar" && !cumprido(bolsa, nome) && Math.hypot(meta.onde.x - x, meta.onde.y - y) <= meta.raio;
  });
  return visto ? { ...bolsa, ativos: { ...bolsa.ativos, [visto]: 1 } } : null;
}

// ---------------------------------------------------------------- viagem

/** Quantos blocos para dentro da região é preciso andar para o marco acender. */
const DENTRO = 2;
/** Devolve a bolsa nova se a pessoa acabou de entrar numa região em que nunca tinha pisado. */
export function aoChegar(bolsa: Bolsa, { x, y }: Ponto): Bolsa | null {
  const [bx, by] = [x / BLOCO, y / BLOCO];
  const nova = REGIOES.find((r) => bx > r.x + DENTRO && by > r.y + DENTRO && bx < r.x + r.largura - DENTRO && by < r.y + r.altura - DENTRO);
  return nova && !bolsa.marcos.includes(nova.id) ? { ...bolsa, marcos: [...bolsa.marcos, nova.id] } : null;
}
/** De onde se entra na região: a ponta do primeiro caminho dela. */
export function entradaDe(id: string): Ponto | null {
  const r = REGIOES.find((regiao) => regiao.id === id);
  if (!r) return null;
  const [x, y] = r.trilhas[0]?.[0] ?? [r.largura / 2, 2];
  return { x: (r.x + x + 0.5) * BLOCO, y: (r.y + y + 2.5) * BLOCO };
}

// ---------------------------------------------------------------- conversa e comércio

export type Pedido = { com: NomeDeMorador } & (
  | { acao: "aceitar" | "entregar"; objetivo: NomeDeObjetivo }
  | { acao: "comprar" | "vender"; item: NomeDeItem; quantos: number }
  | { acao: "amolar" }
  | { acao: "comprar-peca"; molde: string }
  | { acao: "vender-pecas"; sementes: readonly number[] }
);

/** Confere um pedido que chegou de fora. */
export function lerPedido(bruto: unknown): Pedido | null {
  const { com, acao, objetivo: qual, item: coisa, quantos, molde, sementes } = objetoDe(bruto);
  if (!tem(MORADORES, com)) return null;
  if (acao === "amolar") return { com, acao };
  if (acao === "comprar-peca" && typeof molde === "string" && moldeDe(molde)) return { com, acao, molde };
  if (acao === "vender-pecas" && Array.isArray(sementes) && sementes.length > 0 && sementes.length <= PECAS_NA_MOCHILA && sementes.every(ehInteiro)) return { com, acao, sementes };
  if ((acao === "aceitar" || acao === "entregar") && tem(OBJETIVOS, qual)) return { com, acao, objetivo: qual };
  if ((acao === "comprar" || acao === "vender") && tem(ITENS, coisa) && ehInteiro(quantos) && quantos >= 1 && quantos <= TAMANHO_DA_PILHA) return { com, acao, item: coisa, quantos };
  return null;
}

export type Trato = { bolsa: Bolsa; experiencia?: number; bencao?: NomeDeBencao } | { recusa: string };

/** Tudo o que se combina com um morador. Quem chama já conferiu que a pessoa está perto dele. */
export function tratar(bolsa: Bolsa, nivel: number, pedido: Pedido, acaso: () => number = Math.random): Trato {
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
    case "comprar-peca": {
      const peca = quem.arma ? pecaDaFeira(pedido.molde, acaso()) : null;
      if (!peca) return { recusa: `${quem.nome} não vende isso.` };
      const custo = precoDaPeca(peca) * CUSTO_NA_LOJA;
      if (bolsa.ouro < custo) return { recusa: "O ouro não dá." };
      if (bolsa.pecas.length >= PECAS_NA_MOCHILA) return { recusa: "A mochila está cheia." };
      return { bolsa: { ...pagar(bolsa, -custo), pecas: [...bolsa.pecas, peca] } };
    }
    case "vender-pecas": {
      if (!quem.arma) return { recusa: `${quem.nome} não compra armas nem roupas.` };
      const vai = bolsa.pecas.filter((p) => pedido.sementes.includes(p.semente));
      if (vai.length === 0) return { recusa: "Você não tem isso." };
      return { bolsa: { ...pagar(bolsa, vai.reduce((total, p) => total + precoDaPeca(p), 0)), pecas: bolsa.pecas.filter((p) => !vai.includes(p)) } };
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
