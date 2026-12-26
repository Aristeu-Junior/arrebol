import type { Classe } from "../aparencia.ts";
import { ARVORES, type Passivas, type Talento } from "./arvore.ts";
import { habilidade, type NomeDeHabilidade } from "./habilidades.ts";
import { NOVAS_DO_CAMINHO, SUPREMA } from "./novas.ts";

/**
 * A árvore de habilidades, em forma de floco de neve. Seis pontas saem do centro, duas por caminho.
 * Aprende-se de dentro para fora, sempre ligado a algo que já se sabe, e nada se desaprende.
 * O nível máximo paga menos da metade do floco: quem quer tudo escolhe por onde começar, ajuda os
 * moradores, que é o que abre as pontas, e continua lutando depois do último nível.
 *
 * Em cada ponta há um tronco de cinco e dois pares de galhos. Os galhos de dentro encostam nos da
 * ponta vizinha: dá para passar de um caminho a outro sem voltar ao centro.
 */
export const PONTAS = 6;
export const NOS_POR_PONTA = 9;
export const CENTRO = PONTAS * NOS_POR_PONTA;
export const TOTAL_DE_NOS = CENTRO + 1;

/** Lugar de um nó dentro da ponta: os cinco do tronco e, depois, os galhos. */
const [TRONCO_3, TRONCO_4, DENTRO_ESQ, DENTRO_DIR, FORA_ESQ, FORA_DIR] = [2, 3, 5, 6, 7, 8];

/** O que se sabe: um bit por nó, em dois números, porque um só não chega para 55. */
export type Caminhos = readonly [number, number];
export const SEM_CAMINHO: Caminhos = [0, 0];
const BITS = 28;
const palavra = (no: number) => (no < BITS ? 0 : 1);
const bit = (no: number) => 1 << (no % BITS);
export const sabeNo = (caminhos: Caminhos, no: number): boolean => (caminhos[palavra(no)] & bit(no)) !== 0;
export const comNo = ([a, b]: Caminhos, no: number): Caminhos => (palavra(no) === 0 ? [a | bit(no), b] : [a, b | bit(no)]);
export const nosDe = (caminhos: Caminhos): number[] => Array.from({ length: TOTAL_DE_NOS }, (_, no) => no).filter((no) => sabeNo(caminhos, no));

export type TamanhoDoNo = "pequeno" | "talento" | "combo" | "habilidade" | "ponta" | "suprema";
export interface No {
  id: number;
  talento: Talento;
  tamanho: TamanhoDoNo;
  /** 0, 1 ou 2; null no centro. */
  caminho: 0 | 1 | 2 | null;
  custo: number;
  /** Nível em que pode ser aprendido. */
  nivel: number;
  /** Basta saber um destes. Vazio: encosta no centro. */
  vizinhos: readonly number[];
  /** Lugar no desenho: distância do centro, de 0 a 1, e ângulo em graus. */
  raio: number;
  angulo: number;
}

// ------------------------------------------------------------------ o que cada nó pequeno dá

const pequeno = (nome: string, descricao: string, sempre: Partial<Passivas>): Talento => ({ nome, descricao, sempre });
const PEQUENOS = {
  vida: pequeno("Fôlego largo", "4% mais vida.", { vida: 1.04 }),
  couro: pequeno("Couro curtido", "Sofre 2% menos.", { sofre: 0.98 }),
  forca: pequeno("Braço firme", "2% mais dano.", { dano: 1.02 }),
  critico: pequeno("Olho treinado", "2% mais crítico.", { critico: 0.02 }),
  fundo: pequeno("Corte fundo", "O crítico causa mais 8% de dano.", { danoCritico: 0.08 }),
  ritmo: pequeno("Mão ligeira", "Bate 3% mais rápido.", { ritmo: 1.03 }),
  passo: pequeno("Pé leve", "Anda 2% mais rápido.", { passo: 1.02 }),
  cura: pequeno("Mão que cura", "Curas e escudos 4% mais fortes.", { cura: 1.04 }),
  marcas: pequeno("Marca funda", "Suas marcas duram 6% mais.", { marcas: 1.06 }),
  dor: pequeno("Dor lenta", "Veneno e fogo doem 6% mais.", { dor: 1.06 }),
  pressa: pequeno("Cabeça fria", "Habilidades voltam 2% mais cedo.", { recarga: 0.98 }),
  sede: pequeno("Gota a gota", "Recupera 1% do dano que causa.", { rouba: 0.01 }),
  espinho: pequeno("Farpa", "Devolve mais 5% de cada golpe recebido.", { devolve: 0.05 }),
} as const;
type Pequeno = keyof typeof PEQUENOS;

/** Um combo: usar uma habilidade logo depois de outra. */
export interface Combo {
  nome: string;
  depois: NomeDeHabilidade;
  usa: NomeDeHabilidade;
  /** Multiplica o dano da segunda. */
  dano: number;
  /** Parte da vida inteira que volta ao completar. */
  cura?: number;
}
export const JANELA_DO_COMBO_MS = 3200;
const combo = (nome: string, depois: NomeDeHabilidade, usa: NomeDeHabilidade, dano = 1.5, cura?: number): Combo => ({ nome, depois, usa, dano, ...(cura ? { cura } : {}) });

interface Miolo {
  /** Um pequeno do tronco da segunda ponta e os sete dos galhos. */
  pequenos: readonly [Pequeno, Pequeno, Pequeno, Pequeno, Pequeno, Pequeno, Pequeno, Pequeno];
  combos: readonly [Combo, Combo];
}
const MIOLO: Readonly<Record<Classe, readonly [Miolo, Miolo, Miolo]>> = {
  guardiao: [
    { pequenos: ["vida", "couro", "vida", "couro", "vida", "cura", "couro", "vida"], combos: [combo("Laço e pancada", "corrente-de-ferro", "golpe-de-escudo"), combo("Muro que gira", "muralha", "redemoinho", 1.6)] },
    { pequenos: ["forca", "forca", "ritmo", "fundo", "forca", "critico", "marcas", "forca"], combos: [combo("Martelo e bigorna", "golpe-de-escudo", "bigorna"), combo("Avalanche", "investida", "fenda")] },
    { pequenos: ["espinho", "sede", "vida", "espinho", "forca", "sede", "pressa", "couro"], combos: [combo("Carga jurada", "investida", "lanca-do-juramento", 1.5, 0.06), combo("Palavra dada", "sangue-de-ferro", "vinganca", 1.6)] },
  ],
  lamina: [
    { pequenos: ["dor", "marcas", "dor", "forca", "dor", "ritmo", "marcas", "dor"], combos: [combo("Picada dupla", "beijo-da-vibora", "leque-de-facas"), combo("Veia aberta", "nuvem-toxica", "chuva-de-agulhas")] },
    { pequenos: ["sede", "ritmo", "sede", "forca", "vida", "sede", "ritmo", "forca"], combos: [combo("Moinho rubro", "roda-rubra", "corte-rubro", 1.5, 0.06), combo("Sem respirar", "sede-de-sangue", "mil-cortes")] },
    { pequenos: ["critico", "passo", "fundo", "critico", "passo", "fundo", "pressa", "critico"], combos: [combo("Golpe traiçoeiro", "passo-sombrio", "execucao", 1.6), combo("Cortina", "fumaca", "danca-das-sombras")] },
  ],
  cacador: [
    { pequenos: ["dor", "dor", "marcas", "ritmo", "dor", "marcas", "forca", "dor"], combos: [combo("Ferrão", "enxame", "flecha-serpente"), combo("Raiz e espinho", "jardim-de-espinhos", "chuva-de-espinhos", 1.6)] },
    { pequenos: ["sede", "critico", "forca", "fundo", "sede", "critico", "forca", "fundo"], combos: [combo("Olho na presa", "olho-de-aguia", "flecha-rubra"), combo("Recuar e furar", "salto-de-tres-flechas", "saraivada")] },
    { pequenos: ["marcas", "passo", "pressa", "marcas", "vida", "passo", "pressa", "marcas"], combos: [combo("Fisgada", "arpao", "salto-de-tres-flechas", 1.7), combo("Chão falso", "rede", "campo-minado")] },
  ],
  mago: [
    { pequenos: ["forca", "dor", "forca", "dor", "critico", "dor", "forca", "pressa"], combos: [combo("Rastro de pólvora", "serpente-de-fogo", "bola-de-fogo"), combo("Forno", "anel-de-brasas", "meteoro")] },
    { pequenos: ["marcas", "vida", "couro", "marcas", "pressa", "vida", "marcas", "couro"], combos: [combo("Estilhaço", "espinhos-de-gelo", "lanca-de-gelo"), combo("Quebra-cristal", "prisao-de-cristal", "clarao", 1.8)] },
    { pequenos: ["critico", "ritmo", "critico", "pressa", "fundo", "ritmo", "critico", "pressa"], combos: [combo("Para-raios", "orbe-de-raios", "corrente-de-raios"), combo("Céu fechado", "nuvem-de-trovao", "teia-eletrica")] },
  ],
  sacerdote: [
    { pequenos: ["cura", "vida", "cura", "pressa", "cura", "vida", "couro", "cura"], combos: [combo("Pouso de anjo", "asas-de-serafim", "lanca-de-luz", 1.5, 0.05), combo("Terra e luz", "chao-sagrado", "julgamento", 1.4, 0.05)] },
    { pequenos: ["forca", "critico", "forca", "fundo", "pressa", "forca", "critico", "forca"], combos: [combo("Sinal da cruz", "cruz-sagrada", "martelo-celeste"), combo("Sentença dada", "espadas-do-ceu", "julgamento")] },
    { pequenos: ["marcas", "sede", "dor", "marcas", "dor", "sede", "forca", "dor"], combos: [combo("Mau-olhado", "olho-maldito", "praga"), combo("Fundo do poço", "correntes-do-abismo", "julgamento", 1.6)] },
  ],
  bardo: [
    { pequenos: ["passo", "ritmo", "passo", "ritmo", "critico", "passo", "ritmo", "forca"], combos: [combo("Entrada triunfal", "passo-de-cometa", "acorde-cortante"), combo("Crescendo", "ritmo-frenetico", "grande-final")] },
    { pequenos: ["cura", "forca", "pressa", "cura", "vida", "forca", "cura", "pressa"], combos: [combo("Grave e agudo", "canhao-de-som", "acorde-cortante"), combo("Bis", "balada", "chuva-de-notas", 1.5, 0.05)] },
    { pequenos: ["marcas", "couro", "marcas", "pressa", "marcas", "couro", "forca", "marcas"], combos: [combo("Canto do afogado", "canto-de-sereia", "lamento"), combo("Silêncio", "acalanto", "eco-partido")] },
  ],
};

// ------------------------------------------------------------------ montar o floco

const TRONCO = [
  { custo: 1, nivel: 1, raio: 0.265 }, { custo: 1, nivel: 3, raio: 0.43 }, { custo: 3, nivel: 6, raio: 0.6 }, { custo: 4, nivel: 12, raio: 0.785 }, { custo: 7, nivel: 18, raio: 0.98 },
] as const;
const GALHOS = [
  { custo: 2, nivel: 7, raio: 0.65, desvio: -18 }, { custo: 2, nivel: 7, raio: 0.65, desvio: 18 }, { custo: 4, nivel: 14, raio: 0.88, desvio: -14 }, { custo: 4, nivel: 14, raio: 0.88, desvio: 14 },
] as const;
const CUSTO_DO_CENTRO = 20;
const NIVEL_DO_CENTRO = 25;
/** Quantas pontas completas acendem o centro. */
export const PONTAS_PARA_O_CENTRO = 3;
/** Quantos objetivos dos moradores já é preciso ter cumprido para a primeira ponta, a segunda, e assim por diante. */
export const OBJETIVOS_POR_PONTA = [8, 12, 16, 20, 24, 28] as const;

const deHabilidade = (nome: NomeDeHabilidade): Talento => ({ nome: habilidade(nome).nome, descricao: habilidade(nome).descricao, abre: nome });
const porcento = (vezes: number) => Math.round((vezes - 1) * 100);
const deCombo = (c: Combo): Talento => ({
  nome: c.nome, combo: c,
  descricao: `Combo: ${habilidade(c.usa).nome} logo depois de ${habilidade(c.depois).nome} causa ${porcento(c.dano)}% mais dano${c.cura ? " e cura um pouco" : ""}.`,
});

function montar(classe: Classe): readonly No[] {
  const nos: No[] = [];
  for (let ponta = 0; ponta < PONTAS; ponta++) {
    const caminho = (ponta >> 1) as 0 | 1 | 2;
    const primeira = ponta % 2 === 0;
    const { talentos } = ARVORES[classe][caminho];
    const [n1, n2, n3] = NOVAS_DO_CAMINHO[classe][caminho] ?? expirar();
    const { pequenos, combos } = MIOLO[classe][caminho];
    const p = (i: number): [TamanhoDoNo, Talento] => ["pequeno", PEQUENOS[pequenos[i] ?? "vida"]];
    const conteudo: readonly [TamanhoDoNo, Talento][] = primeira
      ? [
          ...talentos.map((t, i): [TamanhoDoNo, Talento] => [i === 4 ? "ponta" : t.abre ? "habilidade" : "talento", t]),
          p(1), p(2), p(3), ["combo", deCombo(combos[0])],
        ]
      : [
          p(0), ["habilidade", deHabilidade(n1)], ["combo", deCombo(combos[1])], ["habilidade", deHabilidade(n2)], ["ponta", deHabilidade(n3)],
          p(4), p(5), p(6), p(7),
        ];
    const base = ponta * NOS_POR_PONTA;
    const outra = (n: number) => ((ponta + n + PONTAS) % PONTAS) * NOS_POR_PONTA;
    conteudo.forEach(([tamanho, talento], i) => {
      const galho = GALHOS[i - 5];
      const { custo, nivel, raio } = galho ?? TRONCO[i as 0] ?? expirar();
      const vizinhos =
        i === 0 ? []
        : i < 5 ? [base + i - 1, ...(i < 4 ? [base + i + 1] : []), ...(i === TRONCO_3 ? [base + DENTRO_ESQ, base + DENTRO_DIR] : []), ...(i === TRONCO_4 ? [base + FORA_ESQ, base + FORA_DIR] : [])]
        : i === DENTRO_ESQ ? [base + TRONCO_3, outra(-1) + DENTRO_DIR]
        : i === DENTRO_DIR ? [base + TRONCO_3, outra(1) + DENTRO_ESQ]
        : [base + TRONCO_4];
      nos.push({ id: base + i, talento, tamanho, caminho, custo, nivel, vizinhos, raio, angulo: ponta * 60 - 90 + (galho?.desvio ?? 0) });
    });
  }
  nos.push({ id: CENTRO, talento: deHabilidade(SUPREMA[classe]), tamanho: "suprema", caminho: null, custo: CUSTO_DO_CENTRO, nivel: NIVEL_DO_CENTRO, vizinhos: [], raio: 0, angulo: 0 });
  return nos;
}
function expirar(): never {
  throw new Error("floco mal desenhado");
}

const prontos = new Map<Classe, readonly No[]>();
export function floco(classe: Classe): readonly No[] {
  let pronto = prontos.get(classe);
  if (!pronto) prontos.set(classe, (pronto = montar(classe)));
  return pronto;
}

export const pontasCompletas = (caminhos: Caminhos): number => Array.from({ length: PONTAS }, (_, i) => i * NOS_POR_PONTA + 4).filter((no) => sabeNo(caminhos, no)).length;
export const centelhasGastas = (classe: Classe, caminhos: Caminhos): number => floco(classe).reduce((total, { id, custo }) => total + (sabeNo(caminhos, id) ? custo : 0), 0);
export const CUSTO_DO_FLOCO = TRONCO.reduce((t, { custo }) => t + custo, 0) * PONTAS + GALHOS.reduce((t, { custo }) => t + custo, 0) * PONTAS + CUSTO_DO_CENTRO;

/** Já encosta no que a pessoa sabe? */
export function ligado(classe: Classe, caminhos: Caminhos, id: number): boolean {
  if (id === CENTRO) return pontasCompletas(caminhos) >= PONTAS_PARA_O_CENTRO;
  const { vizinhos } = floco(classe)[id] ?? expirar();
  return vizinhos.length === 0 || vizinhos.some((v) => sabeNo(caminhos, v));
}

/** Quantos objetivos cumpridos este nó pede agora. Só as pontas pedem, e cada uma pede mais que a anterior. */
export const provaDe = (classe: Classe, caminhos: Caminhos, id: number): number =>
  floco(classe)[id]?.tamanho === "ponta" ? (OBJETIVOS_POR_PONTA[Math.min(pontasCompletas(caminhos), PONTAS - 1)] ?? 0) : 0;

/** Por que um nó ainda não pode ser aprendido, ou null se pode. */
export function impedimento(classe: Classe, caminhos: Caminhos, id: number, nivel: number, centelhas: number, feitos: number): "sabe" | "longe" | "nivel" | "prova" | "centelhas" | null {
  const no = floco(classe)[id];
  if (!no || sabeNo(caminhos, id)) return "sabe";
  if (!ligado(classe, caminhos, id)) return "longe";
  if (nivel < no.nivel) return "nivel";
  if (feitos < provaDe(classe, caminhos, id)) return "prova";
  return centelhas < no.custo ? "centelhas" : null;
}

/** Os combos que a pessoa sabe. */
export const combosDe = (classe: Classe, caminhos: Caminhos): Combo[] => floco(classe).flatMap(({ id, talento }) => (talento.combo && sabeNo(caminhos, id) ? talento.combo : []));
