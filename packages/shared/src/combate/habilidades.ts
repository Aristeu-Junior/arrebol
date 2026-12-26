import type { NomeDeBencao } from "./bencaos.ts";
import type { Elemento } from "./elementos.ts";
import type { Forma } from "./formas.ts";
import { NOVAS } from "./novas.ts";

export type Animacao = "corte" | "estocada" | "disparo";

export type Alcance =
  /** Sai de quem bate, na hora. */
  | { tipo: "area"; forma: Forma }
  /** Tudo o que estiver no caminho da investida. */
  | { tipo: "rastro"; largura: number }
  | { tipo: "projetil"; velocidade: number; distancia: number; raio: number; atravessa?: true; quantos?: number; leque?: number; /** Ao acertar ou no fim do voo, fere todos até esta distância. */ explode?: number }
  /** Cai no lugar da mira, um pouco depois. */
  | { tipo: "alvo"; raio: number; distancia: number; demora: number; /** Caem várias, espalhadas até esta distância da mira, uma a cada tantos segundos. */ chuva?: { quantas: number; espalha: number; cada: number } }
  /** Só mexe com quem usa e, conforme o `efeito`, com os amigos em volta. */
  | { tipo: "mim" }
  /** Fica no chão até alguém pisar. */
  | { tipo: "armadilha"; raio: number; gatilho: number; dura: number }
  /** Área que fica ali agindo a cada tanto: em volta de quem usa ou, com `distancia`, onde se mira. */
  | { tipo: "campo"; raio: number; dura: number; cada: number; distancia?: number }
  /** Pega o inimigo mais perto da mira e salta para os vizinhos. */
  | { tipo: "corrente"; distancia: number; salto: number; alvos: number };

/** O que uma habilidade faz de bom. */
export interface Efeito {
  em: "mim" | "aliados";
  /** Até onde os aliados recebem, em pixels. */
  raio?: number;
  cura?: number;
  /** Absorve este tanto de dano antes da vida. */
  escudo?: number;
  bencao?: NomeDeBencao;
}

/** Tempos em passos de 1/60 de segundo. */
export interface Habilidade {
  nome: string;
  descricao: string;
  elemento: Elemento;
  dano: number;
  animacao: Animacao;
  duracao: number;
  /** Passo em que o golpe acontece. */
  acerto: number;
  recarga: number;
  /** Quanto dá para andar durante o golpe: 1 é normal, 0 é parado. */
  andando: number;
  /** Pixels que empurra quem é atingido. Negativo puxa. */
  empurrao: number;
  alcance: Alcance;
  /** Impulso no começo do golpe. Velocidade negativa vai para trás; `protege` atravessa sem ser atingido. */
  avanco?: { passos: number; velocidade: number; protege?: true };
  /** Golpe comum: não deixa a marca do elemento. */
  semMarca?: true;
  /** Deixa a marca de outro elemento, como um golpe físico que atordoa. */
  marca?: Elemento;
  /** Uma segunda marca, junto com a primeira. */
  tambem?: Elemento;
  /** Parte do dano desta habilidade que volta como vida. */
  rouba?: number;
  /** Quanto o dano cresce, no máximo, conforme quem usa perde vida. */
  desespero?: number;
  /** Enche o fôlego de quem usa. */
  folego?: true;
  /** Segundos em que os inimigos atingidos fogem de quem usou. */
  assusta?: number;
  /** Bate de novo no mesmo lugar, tantas vezes, a cada tantos segundos. Só para áreas. */
  ecos?: { vezes: number; cada: number };
  efeito?: Efeito;
  /** Chama para si os inimigos até esta distância. */
  provoca?: number;
  /** Multiplica o dano em quem está com menos que esta parte da vida. */
  executa?: { abaixo: number; vezes: number };
}

const corte = (dano: number, duracao: number, acerto: number, recarga: number, empurrao: number, nome = "Corte"): Habilidade => ({
  nome, descricao: "Golpe rápido em arco.", elemento: "fisico", dano, animacao: "corte", duracao, acerto, recarga, andando: 0.45, empurrao,
  alcance: { tipo: "area", forma: { tipo: "cone", alcance: 50, abertura: 120 } }, avanco: { passos: 5, velocidade: 130 },
});

export const HABILIDADES = {
  soco: corte(8, 20, 8, 21, 6, "Soco"),
  "corte-de-espada": corte(16, 24, 10, 25, 9),
  "corte-de-cimitarra": corte(13, 19, 8, 19, 6),
  "golpe-de-maca": corte(21, 33, 16, 35, 18, "Pancada"),
  investida: {
    nome: "Investida", descricao: "Atravessa o inimigo e corta tudo no caminho.", elemento: "fisico", dano: 24, animacao: "corte",
    duracao: 20, acerto: 15, recarga: 5 * 60, andando: 0, empurrao: 8, alcance: { tipo: "rastro", largura: 34 },
    avanco: { passos: 14, velocidade: 480 },
  },
  redemoinho: {
    nome: "Redemoinho", descricao: "Gira a arma e afasta quem está em volta.", elemento: "fisico", dano: 26, animacao: "corte",
    duracao: 26, acerto: 10, recarga: 7 * 60, andando: 0.5, empurrao: 34, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 62 } },
  },
  "golpe-de-brasa": {
    nome: "Golpe de brasa", descricao: "Um corte pesado que põe fogo.", elemento: "fogo", dano: 38, animacao: "corte",
    duracao: 38, acerto: 20, recarga: 10 * 60, andando: 0.2, empurrao: 16,
    alcance: { tipo: "area", forma: { tipo: "cone", alcance: 72, abertura: 90 } }, avanco: { passos: 8, velocidade: 150 },
  },
  flecha: {
    nome: "Flecha", descricao: "Tiro reto e rápido.", elemento: "fisico", dano: 12, animacao: "disparo", duracao: 28, acerto: 15, recarga: 30,
    andando: 0.5, empurrao: 5, alcance: { tipo: "projetil", velocidade: 430, distancia: 300, raio: 5 },
  },
  "flecha-de-gelo": {
    nome: "Flecha de gelo", descricao: "Deixa o inimigo lento.", elemento: "gelo", dano: 22, animacao: "disparo", duracao: 30, acerto: 16,
    recarga: 5 * 60, andando: 0.4, empurrao: 5, alcance: { tipo: "projetil", velocidade: 390, distancia: 320, raio: 7 },
  },
  "salto-de-tres-flechas": {
    nome: "Salto e leque", descricao: "Salta para trás soltando um leque de flechas.", elemento: "fisico", dano: 12, animacao: "disparo", duracao: 22,
    acerto: 4, recarga: 7 * 60, andando: 0, empurrao: 12,
    alcance: { tipo: "projetil", velocidade: 430, distancia: 220, raio: 5, quantos: 3, leque: 36 }, avanco: { passos: 12, velocidade: -420 },
  },
  "chuva-de-espinhos": {
    nome: "Chuva de espinhos", descricao: "Cai onde você mira e envenena.", elemento: "natureza", dano: 34, animacao: "disparo", duracao: 34,
    acerto: 16, recarga: 10 * 60, andando: 0.2, empurrao: 0, alcance: { tipo: "alvo", raio: 60, distancia: 260, demora: 0.55 },
  },
  faisca: {
    nome: "Faísca", descricao: "Um raio pequeno e ligeiro.", elemento: "raio", dano: 12, animacao: "estocada", duracao: 26, acerto: 12, recarga: 29,
    andando: 0.5, empurrao: 3, alcance: { tipo: "projetil", velocidade: 350, distancia: 260, raio: 7 }, semMarca: true,
  },
  "lanca-de-gelo": {
    nome: "Lança de gelo", descricao: "Atravessa todos em linha e deixa lento.", elemento: "gelo", dano: 24, animacao: "estocada", duracao: 30,
    acerto: 14, recarga: 6 * 60, andando: 0.3, empurrao: 6, alcance: { tipo: "projetil", velocidade: 370, distancia: 300, raio: 10, atravessa: true },
  },
  clarao: {
    nome: "Clarão", descricao: "Afasta quem chegou perto e o deixa exposto.", elemento: "luz", dano: 18, animacao: "estocada", duracao: 26,
    acerto: 9, recarga: 8 * 60, andando: 0.3, empurrao: 46, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 72 } },
  },
  meteoro: {
    nome: "Meteoro", descricao: "Cai onde você mira e queima.", elemento: "fogo", dano: 44, animacao: "estocada", duracao: 36, acerto: 18,
    recarga: 11 * 60, andando: 0.15, empurrao: 14, alcance: { tipo: "alvo", raio: 64, distancia: 260, demora: 0.7 },
  },
  "golpe-de-escudo": {
    nome: "Golpe de escudo", descricao: "Atordoa quem está na frente e interrompe o golpe dele.", elemento: "fisico", dano: 25, animacao: "corte",
    duracao: 24, acerto: 9, recarga: 6 * 60, andando: 0.3, empurrao: 12, marca: "raio",
    alcance: { tipo: "area", forma: { tipo: "cone", alcance: 58, abertura: 110 } }, avanco: { passos: 6, velocidade: 170 },
  },
  muralha: {
    nome: "Muralha", descricao: "Sofre bem menos dano e chama os inimigos para você.", elemento: "fisico", dano: 0, animacao: "corte",
    duracao: 14, acerto: 4, recarga: 12 * 60, andando: 0.6, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "muralha" }, provoca: 170,
  },
  "grito-de-guerra": {
    nome: "Grito de guerra", descricao: "Escudo e mais dano para você e os amigos em volta.", elemento: "fisico", dano: 0, animacao: "corte",
    duracao: 20, acerto: 8, recarga: 15 * 60, andando: 0.5, empurrao: 0, alcance: { tipo: "mim" },
    efeito: { em: "aliados", raio: 150, escudo: 30, bencao: "coragem" },
  },
  "passo-sombrio": {
    nome: "Passo sombrio", descricao: "Atravessa os inimigos sem ser atingido e os enfraquece.", elemento: "sombra", dano: 25, animacao: "corte",
    duracao: 18, acerto: 13, recarga: 5 * 60, andando: 0, empurrao: 0, alcance: { tipo: "rastro", largura: 36 },
    avanco: { passos: 12, velocidade: 560, protege: true },
  },
  "leque-de-facas": {
    nome: "Leque de facas", descricao: "Cinco facas de uma vez; de perto, várias acertam.", elemento: "fisico", dano: 10, animacao: "corte", duracao: 24,
    acerto: 9, recarga: 7 * 60, andando: 0.5, empurrao: 4,
    alcance: { tipo: "projetil", velocidade: 420, distancia: 170, raio: 7, quantos: 5, leque: 56 },
  },
  "lamina-envenenada": {
    nome: "Lâmina envenenada", descricao: "Por 8 segundos, o golpe comum envenena e bate mais.", elemento: "natureza", dano: 0, animacao: "corte",
    duracao: 14, acerto: 5, recarga: 14 * 60, andando: 0.7, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "veneno" },
  },
  "sede-de-sangue": {
    nome: "Sede de sangue", descricao: "Por 6 segundos, bate mais rápido e rouba vida.", elemento: "sombra", dano: 0, animacao: "corte", duracao: 14,
    acerto: 5, recarga: 16 * 60, andando: 0.7, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "sede" },
  },
  execucao: {
    nome: "Execução", descricao: "Causa o dobro em quem está com pouca vida.", elemento: "fisico", dano: 34, animacao: "corte", duracao: 32, acerto: 17,
    recarga: 10 * 60, andando: 0.2, empurrao: 10, executa: { abaixo: 0.35, vezes: 2 },
    alcance: { tipo: "area", forma: { tipo: "cone", alcance: 60, abertura: 80 } }, avanco: { passos: 7, velocidade: 190 },
  },
  armadilha: {
    nome: "Armadilha", descricao: "Prende e fere o primeiro que pisar. Dura 20 segundos.", elemento: "fisico", dano: 26, animacao: "disparo", duracao: 24,
    acerto: 10, recarga: 9 * 60, andando: 0.4, empurrao: 0, marca: "raio", alcance: { tipo: "armadilha", raio: 44, gatilho: 18, dura: 20 },
  },
  "olho-de-aguia": {
    nome: "Olho de águia", descricao: "Por 7 segundos, muito mais crítico e passo leve.", elemento: "fisico", dano: 0, animacao: "disparo", duracao: 14,
    acerto: 5, recarga: 16 * 60, andando: 0.7, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "olho" },
  },
  "corrente-de-raios": {
    nome: "Corrente de raios", descricao: "O raio salta por até quatro inimigos e os atordoa.", elemento: "raio", dano: 24, animacao: "estocada", duracao: 28,
    acerto: 13, recarga: 9 * 60, andando: 0.3, empurrao: 0, alcance: { tipo: "corrente", distancia: 260, salto: 120, alvos: 4 },
  },
  "passo-do-vento": {
    nome: "Passo do vento", descricao: "Some e reaparece mais adiante, com um pequeno escudo.", elemento: "luz", dano: 0, animacao: "estocada", duracao: 12,
    acerto: 2, recarga: 8 * 60, andando: 0, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", escudo: 18 },
    avanco: { passos: 7, velocidade: 1000, protege: true },
  },
  "lanca-de-luz": {
    nome: "Lança de luz", descricao: "Atravessa em linha e deixa exposto.", elemento: "luz", dano: 25, animacao: "corte", duracao: 28, acerto: 13,
    recarga: 5 * 60, andando: 0.35, empurrao: 6, alcance: { tipo: "projetil", velocidade: 380, distancia: 270, raio: 9, atravessa: true },
  },
  prece: {
    nome: "Prece", descricao: "Cura você e os amigos em volta.", elemento: "luz", dano: 0, animacao: "corte", duracao: 30, acerto: 14, recarga: 10 * 60,
    andando: 0.4, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 160, cura: 32 },
  },
  "escudo-de-fe": {
    nome: "Escudo de fé", descricao: "Absorve dano por você e pelos amigos em volta.", elemento: "luz", dano: 0, animacao: "corte", duracao: 20, acerto: 8,
    recarga: 13 * 60, andando: 0.5, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 160, escudo: 38 },
  },
  "chao-sagrado": {
    nome: "Chão sagrado", descricao: "Por 6 segundos, fere os inimigos e cura os amigos ali dentro.", elemento: "luz", dano: 9, animacao: "corte",
    duracao: 28, acerto: 14, recarga: 12 * 60, andando: 0.3, empurrao: 0, semMarca: true, alcance: { tipo: "campo", raio: 78, dura: 6, cada: 1 },
    efeito: { em: "aliados", raio: 78, cura: 4 },
  },
  julgamento: {
    nome: "Julgamento", descricao: "Um pilar de luz cai onde você mira.", elemento: "luz", dano: 42, animacao: "corte", duracao: 34, acerto: 17,
    recarga: 11 * 60, andando: 0.2, empurrao: 8, alcance: { tipo: "alvo", raio: 50, distancia: 240, demora: 0.6 },
  },
  nota: {
    nome: "Nota", descricao: "Uma nota que voa reto e fere.", elemento: "raio", dano: 13, animacao: "estocada", duracao: 25, acerto: 11, recarga: 27,
    andando: 0.65, empurrao: 4, alcance: { tipo: "projetil", velocidade: 330, distancia: 220, raio: 9 }, semMarca: true,
  },
  "acorde-cortante": {
    nome: "Acorde cortante", descricao: "Uma onda de som em leque que empurra.", elemento: "raio", dano: 27, animacao: "estocada", duracao: 28, acerto: 12,
    recarga: 5 * 60, andando: 0.4, empurrao: 32, semMarca: true, alcance: { tipo: "area", forma: { tipo: "cone", alcance: 120, abertura: 80 } },
  },
  marcha: {
    nome: "Marcha", descricao: "Você e os amigos andam e batem mais rápido.", elemento: "raio", dano: 0, animacao: "estocada", duracao: 16, acerto: 6,
    recarga: 13 * 60, andando: 0.8, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 180, bencao: "marcha" },
  },
  acalanto: {
    nome: "Acalanto", descricao: "Uma canção que fere e deixa lento quem está em volta da mira.", elemento: "raio", dano: 25, animacao: "estocada",
    duracao: 30, acerto: 14, recarga: 8 * 60, andando: 0.4, empurrao: 0, marca: "gelo", alcance: { tipo: "alvo", raio: 66, distancia: 220, demora: 0.45 },
  },
  balada: {
    nome: "Balada", descricao: "Cura aos poucos e dá mais dano a você e aos amigos.", elemento: "natureza", dano: 0, animacao: "estocada", duracao: 20,
    acerto: 8, recarga: 15 * 60, andando: 0.7, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 180, bencao: "balada" },
  },
  "grande-final": {
    nome: "Grande final", descricao: "Um estrondo em volta de você, que atordoa.", elemento: "raio", dano: 38, animacao: "estocada", duracao: 36, acerto: 18,
    recarga: 12 * 60, andando: 0.2, empurrao: 26, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 92 } },
  },
  // ---- Abertas pela árvore (ver `arvore.ts`).
  estandarte: {
    nome: "Estandarte", descricao: "Por 7 segundos, quem é amigo e fica perto dele sofre menos e se cura.", elemento: "fisico", dano: 0, animacao: "corte", duracao: 24,
    acerto: 12, recarga: 15 * 60, andando: 0.4, empurrao: 0, alcance: { tipo: "campo", raio: 96, dura: 7, cada: 1 },
    efeito: { em: "aliados", raio: 96, cura: 4, bencao: "abrigo" },
  },
  terremoto: {
    nome: "Terremoto", descricao: "Racha o chão à frente e atordoa todos.", elemento: "fisico", dano: 30, animacao: "corte", duracao: 34, acerto: 17,
    recarga: 10 * 60, andando: 0.15, empurrao: 8, marca: "raio", alcance: { tipo: "area", forma: { tipo: "cone", alcance: 136, abertura: 48 } },
  },
  vinganca: {
    nome: "Vingança", descricao: "Quanto menos vida você tem, mais forte: até o dobro.", elemento: "luz", dano: 32, animacao: "corte", duracao: 30, acerto: 15,
    recarga: 9 * 60, andando: 0.25, empurrao: 14, desespero: 1, alcance: { tipo: "area", forma: { tipo: "cone", alcance: 74, abertura: 130 } },
    avanco: { passos: 7, velocidade: 170 },
  },
  "nuvem-toxica": {
    nome: "Nuvem tóxica", descricao: "Um frasco que quebra onde você mira e envenena por 5 segundos.", elemento: "natureza", dano: 8, animacao: "corte", duracao: 24,
    acerto: 11, recarga: 11 * 60, andando: 0.5, empurrao: 0, alcance: { tipo: "campo", raio: 58, dura: 5, cada: 0.8, distancia: 170 },
  },
  "corte-rubro": {
    nome: "Corte rubro", descricao: "Gira a lâmina em volta e cura metade do dano.", elemento: "fisico", dano: 36, animacao: "corte", duracao: 26, acerto: 11,
    recarga: 9 * 60, andando: 0.5, empurrao: 6, rouba: 0.5, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 60 } },
  },
  fumaca: {
    nome: "Fumaça", descricao: "Atordoa quem está em volta e deixa você oculto.", elemento: "sombra", dano: 16, animacao: "corte", duracao: 18, acerto: 7,
    recarga: 12 * 60, andando: 0.6, empurrao: 0, marca: "raio", tambem: "sombra", alcance: { tipo: "area", forma: { tipo: "circulo", raio: 74 } },
    efeito: { em: "mim", bencao: "oculto" },
  },
  "flecha-serpente": {
    nome: "Flecha-serpente", descricao: "Atravessa todos em linha e envenena.", elemento: "natureza", dano: 28, animacao: "disparo", duracao: 30, acerto: 15,
    recarga: 8 * 60, andando: 0.4, empurrao: 0, alcance: { tipo: "projetil", velocidade: 330, distancia: 320, raio: 11, atravessa: true },
  },
  "flecha-rubra": {
    nome: "Flecha rubra", descricao: "Um tiro pesado e longo que cura metade do dano.", elemento: "fisico", dano: 42, animacao: "disparo", duracao: 40, acerto: 24,
    recarga: 9 * 60, andando: 0.2, empurrao: 14, rouba: 0.5, alcance: { tipo: "projetil", velocidade: 520, distancia: 360, raio: 7 },
  },
  rede: {
    nome: "Rede", descricao: "Prende o primeiro que pegar e o deixa lento.", elemento: "fisico", dano: 20, animacao: "disparo", duracao: 26, acerto: 12,
    recarga: 9 * 60, andando: 0.5, empurrao: 0, marca: "raio", tambem: "gelo", alcance: { tipo: "projetil", velocidade: 280, distancia: 240, raio: 15 },
  },
  "bola-de-fogo": {
    nome: "Bola de fogo", descricao: "Explode onde acertar e queima.", elemento: "fogo", dano: 32, animacao: "estocada", duracao: 30, acerto: 14, recarga: 7 * 60,
    andando: 0.3, empurrao: 10, alcance: { tipo: "projetil", velocidade: 300, distancia: 280, raio: 10, explode: 50 },
  },
  "nova-de-gelo": {
    nome: "Nova de gelo", descricao: "Congela todos em volta por um instante e os deixa lentos.", elemento: "gelo", dano: 28, animacao: "estocada", duracao: 28, acerto: 12,
    recarga: 11 * 60, andando: 0.3, empurrao: 0, marca: "raio", tambem: "gelo", alcance: { tipo: "area", forma: { tipo: "circulo", raio: 88 } },
  },
  "nuvem-de-trovao": {
    nome: "Nuvem de trovão", descricao: "Raios caem onde você mira por 5 segundos.", elemento: "raio", dano: 9, animacao: "estocada", duracao: 30, acerto: 14,
    recarga: 12 * 60, andando: 0.3, empurrao: 0, semMarca: true, alcance: { tipo: "campo", raio: 64, dura: 5, cada: 0.7, distancia: 240 },
  },
  aurora: {
    nome: "Aurora", descricao: "Por 8 segundos, você e os amigos recuperam vida e batem mais forte.", elemento: "luz", dano: 0, animacao: "corte", duracao: 24, acerto: 10,
    recarga: 14 * 60, andando: 0.5, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 180, bencao: "aurora" },
  },
  "martelo-celeste": {
    nome: "Martelo celeste", descricao: "Cai depressa onde você mira e atordoa.", elemento: "luz", dano: 28, animacao: "corte", duracao: 28, acerto: 13,
    recarga: 8 * 60, andando: 0.3, empurrao: 0, marca: "raio", alcance: { tipo: "alvo", raio: 38, distancia: 220, demora: 0.3 },
  },
  praga: {
    nome: "Praga", descricao: "Salta por até quatro inimigos, envenena e enfraquece.", elemento: "sombra", dano: 22, animacao: "corte", duracao: 28, acerto: 13,
    recarga: 9 * 60, andando: 0.35, empurrao: 0, marca: "natureza", tambem: "sombra", alcance: { tipo: "corrente", distancia: 220, salto: 130, alvos: 4 },
  },
  "passo-de-danca": {
    nome: "Passo de dança", descricao: "Atravessa os inimigos sem ser atingido e fere no caminho.", elemento: "raio", dano: 25, animacao: "estocada", duracao: 18, acerto: 13,
    recarga: 6 * 60, andando: 0, empurrao: 0, semMarca: true, alcance: { tipo: "rastro", largura: 38 }, avanco: { passos: 12, velocidade: 500, protege: true },
  },
  hino: {
    nome: "Hino", descricao: "Escudo e coragem para você e os amigos em volta.", elemento: "natureza", dano: 0, animacao: "estocada", duracao: 20, acerto: 8,
    recarga: 13 * 60, andando: 0.7, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 180, escudo: 28, bencao: "coragem" },
  },
  lamento: {
    nome: "Lamento", descricao: "Assusta quem está em volta, que se afasta lento e fraco.", elemento: "sombra", dano: 34, animacao: "estocada", duracao: 28, acerto: 13,
    recarga: 10 * 60, andando: 0.3, empurrao: 56, tambem: "gelo", alcance: { tipo: "area", forma: { tipo: "circulo", raio: 100 } },
  },
  // ---- Das raças (ver `racas.ts`).
  "segundo-folego": {
    nome: "Segundo fôlego", descricao: "Enche o fôlego na hora e cura um pouco.", elemento: "natureza", dano: 0, animacao: "corte", duracao: 14, acerto: 5,
    recarga: 24 * 60, andando: 0.9, empurrao: 0, folego: true, alcance: { tipo: "mim" }, efeito: { em: "mim", cura: 22 },
  },
  "passo-leve": {
    nome: "Passo leve", descricao: "Você some por 2 segundos e meio e corre mais. Usar outra habilidade desfaz.", elemento: "sombra", dano: 0, animacao: "corte",
    duracao: 8, acerto: 3, recarga: 22 * 60, andando: 1, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "sumido" },
  },
  "pele-de-pedra": {
    nome: "Pele de pedra", descricao: "O próximo golpe que acertar você não faz nada. Espera até 6 segundos.", elemento: "fisico", dano: 0, animacao: "corte",
    duracao: 8, acerto: 3, recarga: 20 * 60, andando: 1, empurrao: 0, alcance: { tipo: "mim" }, efeito: { em: "mim", bencao: "pedra" },
  },
  urro: {
    nome: "Urro", descricao: "Quem está em volta foge assustado por um instante, enfraquecido.", elemento: "fisico", dano: 12, animacao: "corte", duracao: 24, acerto: 9,
    recarga: 20 * 60, andando: 0.4, empurrao: 0, marca: "sombra", assusta: 1.6, alcance: { tipo: "area", forma: { tipo: "circulo", raio: 104 } },
  },
  "sopro-de-fogo": {
    nome: "Sopro de fogo", descricao: "Um leque de chamas à frente, que deixa queimando.", elemento: "fogo", dano: 18, animacao: "corte", duracao: 34, acerto: 14,
    recarga: 18 * 60, andando: 0.3, empurrao: 8, alcance: { tipo: "area", forma: { tipo: "cone", alcance: 120, abertura: 64 } },
  },
  bomba: {
    nome: "Bomba", descricao: "Voa até onde você mira, explode e joga todo mundo para longe.", elemento: "fisico", dano: 40, animacao: "corte", duracao: 24, acerto: 9,
    recarga: 16 * 60, andando: 0.5, empurrao: 54, alcance: { tipo: "alvo", raio: 52, distancia: 200, demora: 0.55 },
  },
  // ---- As dez de cada classe nas pontas do floco (ver `novas.ts`).
  ...NOVAS,
} as const satisfies Record<string, Habilidade>;

export type NomeDeHabilidade = keyof typeof HABILIDADES;
export const NOMES_DE_HABILIDADE = Object.keys(HABILIDADES) as NomeDeHabilidade[];
/** A habilidade como ela é para todos. Para a de uma pessoa, com os talentos dela, use `habilidadeDe`. */
export const habilidade = (nome: NomeDeHabilidade): Habilidade => HABILIDADES[nome];
