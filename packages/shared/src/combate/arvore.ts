import type { Classe } from "../aparencia.ts";
import type { NomeDeBencao } from "./bencaos.ts";
import { type Caminhos, type Combo, floco, sabeNo } from "./floco.ts";
import type { Elemento } from "./elementos.ts";
import { type Alcance, type Efeito, type Habilidade, habilidade, type NomeDeHabilidade } from "./habilidades.ts";

/**
 * Os três caminhos de cada classe e os cinco talentos do tronco principal de cada um.
 * O desenho da árvore, com o resto dos nós, está em `floco.ts`.
 */
export const TALENTOS_POR_CAMINHO = 5;

/** O que os talentos ligam para sempre. Tudo se soma: nada que se aprende apaga o que já se sabia. */
export interface Passivas {
  /** Multiplica. */
  vida: number;
  dano: number;
  cura: number;
  ritmo: number;
  passo: number;
  sofre: number;
  recarga: number;
  /** Multiplica a duração das marcas. */
  marcas: number;
  /** Multiplica o dano que continua: fogo e veneno. */
  dor: number;
  critico: number;
  danoCritico: number;
  /** Parte do dano causado que volta como vida. */
  rouba: number;
  /** Parte do golpe recebido que volta para quem bateu. */
  devolve: number;
  /** Chance de crítico a mais pelas costas ou em quem está atordoado. */
  costas: number;
  /** O veneno e o fogo se somam, em vez de só recomeçar. */
  acumula: boolean;
  /** Multiplica o dano de um elemento. */
  elemento: Partial<Record<Elemento, number>>;
  /** Multiplica o dano em quem está com a marca de um elemento. */
  contra: Partial<Record<Elemento, number>>;
  /** De tantos em tantos golpes comuns, um deixa esta marca. */
  comum: readonly { marca: Elemento; cada: number }[];
  /** Com menos que esta parte da vida, muda o que causa e o que sofre. */
  acuado: readonly { abaixo: number; causa: number; sofre: number }[];
  /** Mais dano em quem já está com menos que esta parte da vida. */
  finaliza: readonly { abaixo: number; vezes: number }[];
  aoEsquivar: readonly NomeDeBencao[];
  aoDerrubar: readonly { bencao: NomeDeBencao; cura: number }[];
}

/** Como um talento mexe numa habilidade. `dano`, `recarga`, `raio`, `cura` e `escudo` multiplicam. */
export interface Mudanca {
  dano?: number;
  recarga?: number;
  raio?: number;
  cura?: number;
  escudo?: number;
  /** Passa a soltar esta quantidade, neste leque. */
  quantos?: number;
  leque?: number;
  /** Alvos a mais para o que salta. */
  alvos?: number;
  marca?: Elemento;
  tambem?: Elemento;
  /** Ganha este efeito, além do que já faz. */
  efeito?: Partial<Efeito>;
}

export interface Talento {
  nome: string;
  descricao: string;
  abre?: NomeDeHabilidade;
  sempre?: Partial<Passivas>;
  muda?: Partial<Record<NomeDeHabilidade, Mudanca>>;
  combo?: Combo;
}

export interface Caminho {
  nome: string;
  resumo: string;
  cor: number;
  talentos: readonly [Talento, Talento, Talento, Talento, Talento];
}

export const ARVORES: Readonly<Record<Classe, readonly [Caminho, Caminho, Caminho]>> = {
  guardiao: [
    {
      nome: "Muralha", resumo: "Aguenta quase tudo e protege o grupo.", cor: 0x8fb4ff,
      talentos: [
        { nome: "Couro grosso", descricao: "10% mais vida.", sempre: { vida: 1.1 } },
        { nome: "Pedra firme", descricao: "Muralha volta 30% mais cedo.", muda: { muralha: { recarga: 0.7 } } },
        { nome: "Estandarte", descricao: "Abre Estandarte: uma área onde você e os amigos sofrem menos e se curam.", abre: "estandarte" },
        { nome: "Escudo vivo", descricao: "Golpe de escudo também dá escudo a você e causa 40% mais dano.", muda: { "golpe-de-escudo": { dano: 1.4, efeito: { em: "mim", escudo: 24 } } } },
        { nome: "Inabalável", descricao: "Com menos de 40% da vida, sofre 35% menos. Grito de guerra dá 50% mais escudo.", sempre: { acuado: [{ abaixo: 0.4, causa: 1.1, sofre: 0.65 }] }, muda: { "grito-de-guerra": { escudo: 1.5 } } },
      ],
    },
    {
      nome: "Quebra-ossos", resumo: "Bate pesado e não deixa o inimigo agir.", cor: 0xffb347,
      talentos: [
        { nome: "Mão pesada", descricao: "4% mais dano.", sempre: { dano: 1.04 } },
        { nome: "Bordoada", descricao: "Golpe de escudo volta 25% mais cedo e causa 10% mais dano.", muda: { "golpe-de-escudo": { recarga: 0.75, dano: 1.1 } } },
        { nome: "Terremoto", descricao: "Abre Terremoto: racha o chão à frente e atordoa todos.", abre: "terremoto" },
        { nome: "Sem defesa", descricao: "20% mais dano em quem está atordoado.", sempre: { contra: { raio: 1.2 } } },
        { nome: "Tornado de aço", descricao: "Redemoinho fica maior, mais forte e deixa o inimigo exposto.", muda: { redemoinho: { raio: 1.3, dano: 1.1, marca: "luz" } } },
      ],
    },
    {
      nome: "Juramento", resumo: "Quem bate em você se arrepende.", cor: 0xff7a6b,
      talentos: [
        { nome: "Espinhos", descricao: "Devolve 25% de cada golpe recebido.", sempre: { devolve: 0.25 } },
        { nome: "Voto de sangue", descricao: "Durante a Muralha, devolve também 80% do golpe.", muda: { muralha: { efeito: { bencao: "juramento" } } } },
        { nome: "Vingança", descricao: "Abre Vingança: um golpe que cresce com a vida que você perdeu.", abre: "vinganca" },
        { nome: "Sangue por sangue", descricao: "Recupera 6% do dano que causa.", sempre: { rouba: 0.06 } },
        { nome: "Juramento eterno", descricao: "Devolve mais 25%. Com menos da metade da vida, causa 20% mais dano.", sempre: { devolve: 0.25, acuado: [{ abaixo: 0.5, causa: 1.2, sofre: 1 }] } },
      ],
    },
  ],
  lamina: [
    {
      nome: "Veneno", resumo: "Dano que continua doendo.", cor: 0x9be86a,
      talentos: [
        { nome: "Toxina", descricao: "Um em cada três golpes comuns envenena.", sempre: { comum: [{ marca: "natureza", cada: 3 }] } },
        { nome: "Veneno forte", descricao: "Veneno e fogo doem 30% mais.", sempre: { dor: 1.3 } },
        { nome: "Nuvem tóxica", descricao: "Abre Nuvem tóxica: um frasco que envenena quem ficar na área.", abre: "nuvem-toxica" },
        { nome: "Dose dupla", descricao: "O veneno se acumula até três vezes.", sempre: { acumula: true } },
        { nome: "Colapso", descricao: "18% mais dano em quem está envenenado.", sempre: { contra: { natureza: 1.18 } } },
      ],
    },
    {
      nome: "Sangue", resumo: "Rouba vida a cada golpe.", cor: 0xff5a6e,
      talentos: [
        { nome: "Gosto de sangue", descricao: "Recupera 6% do dano que causa. 8% mais dano.", sempre: { rouba: 0.06, dano: 1.08 } },
        { nome: "Sede funda", descricao: "Sede de sangue volta 30% mais cedo.", muda: { "sede-de-sangue": { recarga: 0.7 } } },
        { nome: "Corte rubro", descricao: "Abre Corte rubro: gira a lâmina e cura metade do dano.", abre: "corte-rubro" },
        { nome: "Frenesi", descricao: "Derrubar um inimigo ativa a Sede de sangue. 10% mais dano.", sempre: { dano: 1.1, aoDerrubar: [{ bencao: "sede", cura: 0.05 }] } },
        { nome: "Vida por vida", descricao: "Com menos de 60% da vida, causa 25% mais dano. Recupera mais 4%.", sempre: { rouba: 0.04, acuado: [{ abaixo: 0.6, causa: 1.25, sofre: 1 }] } },
      ],
    },
    {
      nome: "Sombra", resumo: "Some, aparece atrás e acerta onde dói.", cor: 0xc79aff,
      talentos: [
        { nome: "Pelas costas", descricao: "25% mais crítico pelas costas ou em quem está atordoado.", sempre: { costas: 0.25 } },
        { nome: "Passo duplo", descricao: "Passo sombrio volta 30% mais cedo.", muda: { "passo-sombrio": { recarga: 0.7 } } },
        { nome: "Fumaça", descricao: "Abre Fumaça: atordoa em volta e deixa você oculto, com muito crítico.", abre: "fumaca" },
        { nome: "Reflexo", descricao: "Esquivar de um golpe deixa você oculto.", sempre: { aoEsquivar: ["oculto"] } },
        { nome: "Assassino", descricao: "O crítico causa mais 40% de dano.", sempre: { danoCritico: 0.4 } },
      ],
    },
  ],
  cacador: [
    {
      nome: "Flecha venenosa", resumo: "Envenena de longe e espera cair.", cor: 0x9be86a,
      talentos: [
        { nome: "Ponta suja", descricao: "Uma em cada duas flechas comuns envenena.", sempre: { comum: [{ marca: "natureza", cada: 2 }] } },
        { nome: "Espinheiro", descricao: "Chuva de espinhos fica maior e volta 25% mais cedo.", muda: { "chuva-de-espinhos": { raio: 1.25, recarga: 0.75 } } },
        { nome: "Flecha-serpente", descricao: "Abre Flecha-serpente: atravessa todos em linha e envenena.", abre: "flecha-serpente" },
        { nome: "Dose dupla", descricao: "O veneno se acumula até três vezes.", sempre: { acumula: true } },
        { nome: "Presa fraca", descricao: "15% mais dano em quem está envenenado, e o veneno dói 20% mais.", sempre: { contra: { natureza: 1.15 }, dor: 1.2 } },
      ],
    },
    {
      nome: "Flecha sedenta", resumo: "Cada flecha devolve um pouco de vida.", cor: 0xff5a6e,
      talentos: [
        { nome: "Ponta sedenta", descricao: "Recupera 7% do dano que causa.", sempre: { rouba: 0.07 } },
        { nome: "Leque cheio", descricao: "Salto e leque solta cinco flechas.", muda: { "salto-de-tres-flechas": { quantos: 5, leque: 52 } } },
        { nome: "Flecha rubra", descricao: "Abre Flecha rubra: um tiro pesado que cura metade do dano.", abre: "flecha-rubra" },
        { nome: "Troféu", descricao: "Derrubar um inimigo cura e ativa o Olho de águia. 5% mais dano.", sempre: { dano: 1.05, aoDerrubar: [{ bencao: "olho", cura: 0.12 }] } },
        { nome: "Fim da caçada", descricao: "25% mais dano em quem está com menos da metade da vida.", sempre: { finaliza: [{ abaixo: 0.5, vezes: 1.25 }] } },
      ],
    },
    {
      nome: "Armadilheiro", resumo: "Prende, deixa lento e escolhe onde lutar.", cor: 0x7fd4ff,
      talentos: [
        { nome: "Mola nova", descricao: "Armadilha volta 30% mais cedo e fere 30% mais.", muda: { armadilha: { recarga: 0.7, dano: 1.3 } } },
        { nome: "Três pontas", descricao: "Flecha de gelo vira três, em leque.", muda: { "flecha-de-gelo": { quantos: 3, leque: 26, dano: 0.85 } } },
        { nome: "Rede", descricao: "Abre Rede: prende o primeiro que pegar e o deixa lento.", abre: "rede" },
        { nome: "Presa fácil", descricao: "25% mais dano em quem está lento. Suas marcas duram 25% mais.", sempre: { contra: { gelo: 1.25 }, marcas: 1.25 } },
        { nome: "Estouro", descricao: "Armadilha pega uma área maior, fere mais e deixa exposto.", muda: { armadilha: { raio: 1.6, dano: 1.5, tambem: "luz" } } },
      ],
    },
  ],
  mago: [
    {
      nome: "Fogo", resumo: "Explode e deixa queimando.", cor: 0xff8a3c,
      talentos: [
        { nome: "Brasa viva", descricao: "15% mais dano de fogo. Uma em cada três faíscas incendeia.", sempre: { elemento: { fogo: 1.15 }, comum: [{ marca: "fogo", cada: 3 }] } },
        { nome: "Céu em chamas", descricao: "Meteoro volta 25% mais cedo.", muda: { meteoro: { recarga: 0.75 } } },
        { nome: "Bola de fogo", descricao: "Abre Bola de fogo: explode onde acertar.", abre: "bola-de-fogo" },
        { nome: "Fogo teimoso", descricao: "Fogo e veneno doem 40% mais.", sempre: { dor: 1.4 } },
        { nome: "Incêndio", descricao: "15% mais dano em quem está queimando.", sempre: { contra: { fogo: 1.15 } } },
      ],
    },
    {
      nome: "Gelo", resumo: "Ninguém chega perto de você.", cor: 0x7fd4ff,
      talentos: [
        { nome: "Toque frio", descricao: "Uma em cada três faíscas deixa lento.", sempre: { comum: [{ marca: "gelo", cada: 3 }] } },
        { nome: "Lança funda", descricao: "Lança de gelo causa 40% mais dano e volta 20% mais cedo.", muda: { "lanca-de-gelo": { dano: 1.4, recarga: 0.8 } } },
        { nome: "Nova de gelo", descricao: "Abre Nova de gelo: congela todos em volta.", abre: "nova-de-gelo" },
        { nome: "Casca de gelo", descricao: "Passo do vento dá o dobro de escudo.", muda: { "passo-do-vento": { escudo: 2 } } },
        { nome: "Quebra-gelo", descricao: "22% mais dano em quem está lento.", sempre: { contra: { gelo: 1.22 } } },
      ],
    },
    {
      nome: "Tempestade", resumo: "Raios que saltam de um para o outro.", cor: 0xffe45e,
      talentos: [
        { nome: "Carga", descricao: "10% mais dano de raio.", sempre: { elemento: { raio: 1.1 } } },
        { nome: "Longo alcance", descricao: "Corrente de raios salta para mais três e volta 20% mais cedo.", muda: { "corrente-de-raios": { alvos: 3, recarga: 0.8 } } },
        { nome: "Nuvem de trovão", descricao: "Abre Nuvem de trovão: raios caem sem parar onde você mirar.", abre: "nuvem-de-trovao" },
        { nome: "Faísca dupla", descricao: "A Faísca vira duas.", muda: { faisca: { quantos: 2, leque: 9, dano: 0.57 } } },
        { nome: "Olho da tempestade", descricao: "10% mais crítico e 15% mais dano em quem está atordoado.", sempre: { critico: 0.1, contra: { raio: 1.15 } } },
      ],
    },
  ],
  sacerdote: [
    {
      nome: "Luz", resumo: "Cura mais e melhor.", cor: 0x8fe388,
      talentos: [
        { nome: "Mãos quentes", descricao: "Curas e escudos 15% mais fortes.", sempre: { cura: 1.15 } },
        { nome: "Prece constante", descricao: "Prece volta 25% mais cedo.", muda: { prece: { recarga: 0.75 } } },
        { nome: "Aurora", descricao: "Abre Aurora: você e os amigos recuperam vida por 8 segundos e batem mais forte.", abre: "aurora" },
        { nome: "Fé que cura", descricao: "Escudo de fé também cura.", muda: { "escudo-de-fe": { efeito: { cura: 14 } } } },
        { nome: "Solo bendito", descricao: "Chão sagrado fica maior, fere mais e cura o dobro.", muda: { "chao-sagrado": { raio: 1.25, cura: 2, dano: 1.6 } } },
      ],
    },
    {
      nome: "Julgamento", resumo: "A luz também pune.", cor: 0xffd84a,
      talentos: [
        { nome: "Zelo", descricao: "8% mais dano de luz.", sempre: { elemento: { luz: 1.08 } } },
        { nome: "Lança certeira", descricao: "Lança de luz volta 25% mais cedo.", muda: { "lanca-de-luz": { recarga: 0.75 } } },
        { nome: "Martelo celeste", descricao: "Abre Martelo celeste: cai depressa e atordoa.", abre: "martelo-celeste" },
        { nome: "Sem perdão", descricao: "8% mais dano em quem está exposto.", sempre: { contra: { luz: 1.08 } } },
        { nome: "Sentença", descricao: "Julgamento fica maior e volta 15% mais cedo.", muda: { julgamento: { raio: 1.3, recarga: 0.85 } } },
      ],
    },
    {
      nome: "Maldição", resumo: "Enfraquece e consome os inimigos.", cor: 0xb98aff,
      talentos: [
        { nome: "Mau agouro", descricao: "Uma em cada três pancadas enfraquece.", sempre: { comum: [{ marca: "sombra", cada: 3 }] } },
        { nome: "Chão profano", descricao: "Chão sagrado também enfraquece e fere 50% mais.", muda: { "chao-sagrado": { marca: "sombra", dano: 1.5 } } },
        { nome: "Praga", descricao: "Abre Praga: salta entre os inimigos, envenena e enfraquece.", abre: "praga" },
        { nome: "Definhar", descricao: "20% mais dano em quem está enfraquecido.", sempre: { contra: { sombra: 1.2 } } },
        { nome: "Colheita", descricao: "Recupera 7% do dano que causa, e o veneno dói 40% mais.", sempre: { rouba: 0.07, dor: 1.4 } },
      ],
    },
  ],
  bardo: [
    {
      nome: "Marcha", resumo: "Rápido, sempre em movimento.", cor: 0x7fe0d0,
      talentos: [
        { nome: "Passo leve", descricao: "Anda 5% mais rápido e bate 6% mais rápido.", sempre: { passo: 1.05, ritmo: 1.06 } },
        { nome: "Sem descanso", descricao: "Marcha volta 30% mais cedo.", muda: { marcha: { recarga: 0.7 } } },
        { nome: "Passo de dança", descricao: "Abre Passo de dança: atravessa os inimigos sem ser atingido.", abre: "passo-de-danca" },
        { nome: "No compasso", descricao: "Esquivar de um golpe ativa a Marcha.", sempre: { dano: 1.05, aoEsquivar: ["marcha"] } },
        { nome: "Nota dupla", descricao: "A Nota vira duas.", muda: { nota: { quantos: 2, leque: 10, dano: 0.62 } } },
      ],
    },
    {
      nome: "Balada", resumo: "Deixa todo o grupo mais forte.", cor: 0xf59ae0,
      talentos: [
        { nome: "Boa voz", descricao: "6% mais dano, curas e escudos.", sempre: { dano: 1.06, cura: 1.06 } },
        { nome: "Refrão", descricao: "Balada volta 30% mais cedo.", muda: { balada: { recarga: 0.7 } } },
        { nome: "Hino", descricao: "Abre Hino: coragem e escudo para você e os amigos.", abre: "hino" },
        { nome: "Coro", descricao: "Curas e escudos 20% mais fortes. 4% mais dano.", sempre: { cura: 1.2, dano: 1.04 } },
        { nome: "Apoteose", descricao: "Grande final fica maior e causa 35% mais dano.", muda: { "grande-final": { dano: 1.35, raio: 1.2 } } },
      ],
    },
    {
      nome: "Lamento", resumo: "Medo e lentidão em quem ouve.", cor: 0xb98aff,
      talentos: [
        { nome: "Tom menor", descricao: "Uma em cada três notas deixa lento. Suas marcas duram 15% mais.", sempre: { comum: [{ marca: "gelo", cada: 3 }], marcas: 1.15 } },
        { nome: "Sono pesado", descricao: "Acalanto fica maior e volta 20% mais cedo.", muda: { acalanto: { raio: 1.3, recarga: 0.8 } } },
        { nome: "Lamento", descricao: "Abre Lamento: assusta quem está em volta, que se afasta lento e fraco.", abre: "lamento" },
        { nome: "Desespero", descricao: "25% mais dano em quem está lento.", sempre: { contra: { gelo: 1.25 } } },
        { nome: "Última nota", descricao: "Grande final volta 30% mais cedo e enfraquece.", muda: { "grande-final": { recarga: 0.7, tambem: "sombra" } } },
      ],
    },
  ],
};

export const SEM_PASSIVAS: Passivas = {
  vida: 1, dano: 1, cura: 1, ritmo: 1, passo: 1, sofre: 1, recarga: 1, marcas: 1, dor: 1, critico: 0, danoCritico: 0, rouba: 0, devolve: 0, costas: 0, acumula: false,
  elemento: {}, contra: {}, comum: [], acuado: [], finaliza: [], aoEsquivar: [], aoDerrubar: [],
};
const MULTIPLICAM = ["vida", "dano", "cura", "ritmo", "passo", "sofre", "recarga", "marcas", "dor"] as const;
const SOMAM = ["critico", "danoCritico", "rouba", "devolve", "costas"] as const;

/** Os talentos já aprendidos, na ordem do floco. */
export const aprendidos = (classe: Classe, caminhos: Caminhos): Talento[] => floco(classe).flatMap(({ id, talento }) => (sabeNo(caminhos, id) ? talento : []));

const juntarElementos = (a: Partial<Record<Elemento, number>>, b: Partial<Record<Elemento, number>> = {}) => {
  const junto = { ...a };
  for (const [e, vezes] of Object.entries(b) as [Elemento, number][]) junto[e] = (junto[e] ?? 1) * vezes;
  return junto;
};

/** Soma a um ponto de partida tudo o que cada coisa liga. */
export function juntarPassivas(base: Passivas, lista: readonly Partial<Passivas>[]): Passivas {
  const total: Passivas = { ...base };
  for (const sempre of lista) {
    for (const campo of MULTIPLICAM) total[campo] *= sempre[campo] ?? 1;
    for (const campo of SOMAM) total[campo] += sempre[campo] ?? 0;
    total.acumula ||= sempre.acumula ?? false;
    total.elemento = juntarElementos(total.elemento, sempre.elemento);
    total.contra = juntarElementos(total.contra, sempre.contra);
    total.comum = [...total.comum, ...(sempre.comum ?? [])];
    total.acuado = [...total.acuado, ...(sempre.acuado ?? [])];
    total.finaliza = [...total.finaliza, ...(sempre.finaliza ?? [])];
    total.aoEsquivar = [...total.aoEsquivar, ...(sempre.aoEsquivar ?? [])];
    total.aoDerrubar = [...total.aoDerrubar, ...(sempre.aoDerrubar ?? [])];
  }
  return total;
}

const chaveDe = (classe: Classe, caminhos: Caminhos) => `${classe}${caminhos.join(".")}`;
const passivasProntas = new Map<string, Passivas>();

export function passivasDe(classe: Classe, caminhos: Caminhos): Passivas {
  const chave = chaveDe(classe, caminhos);
  const pronta = passivasProntas.get(chave);
  if (pronta) return pronta;
  const total = juntarPassivas(SEM_PASSIVAS, aprendidos(classe, caminhos).flatMap(({ sempre }) => sempre ?? []));
  passivasProntas.set(chave, total);
  return total;
}

const crescer = (alcance: Alcance, vezes: number): Alcance => {
  const maior = (n: number) => Math.round(n * vezes);
  if (alcance.tipo === "area") {
    const { forma } = alcance;
    if (forma.tipo === "circulo") return { ...alcance, forma: { ...forma, raio: maior(forma.raio) } };
    return forma.tipo === "cone" ? { ...alcance, forma: { ...forma, alcance: maior(forma.alcance) } } : alcance;
  }
  return "raio" in alcance ? { ...alcance, raio: maior(alcance.raio) } : alcance;
};

function mudar(h: Habilidade, m: Mudanca): Habilidade {
  const { dano = 1, recarga = 1, raio = 1, cura = 1, escudo = 1, quantos, leque, alvos = 0, marca, tambem, efeito } = m;
  let alcance = raio === 1 ? h.alcance : crescer(h.alcance, raio);
  if (alcance.tipo === "projetil" && quantos) alcance = { ...alcance, quantos, leque: leque ?? alcance.leque ?? 0 };
  if (alcance.tipo === "corrente") alcance = { ...alcance, alvos: alcance.alvos + alvos };
  const antes = h.efeito || efeito ? { em: "mim" as const, ...h.efeito, ...efeito } : undefined;
  return {
    ...h, alcance, dano: h.dano * dano, recarga: Math.round(h.recarga * recarga), ...(marca ? { marca } : {}), ...(tambem ? { tambem } : {}),
    ...(antes
      ? {
          efeito: {
            ...antes, ...(antes.cura ? { cura: antes.cura * cura } : {}), ...(antes.escudo ? { escudo: antes.escudo * escudo } : {}),
            ...(antes.raio ? { raio: Math.round(antes.raio * raio) } : {}),
          },
        }
      : {}),
  };
}

const prontas = new Map<string, Habilidade>();

/** A habilidade do jeito que esta pessoa a usa, com os talentos dela. O navegador e o servidor chegam ao mesmo resultado. */
export function habilidadeDe(classe: Classe, caminhos: Caminhos, nome: NomeDeHabilidade): Habilidade {
  const chave = `${chaveDe(classe, caminhos)} ${nome}`;
  let pronta = prontas.get(chave);
  if (!pronta) {
    pronta = aprendidos(classe, caminhos).reduce((h, { muda }) => (muda?.[nome] ? mudar(h, muda[nome]) : h), habilidade(nome));
    prontas.set(chave, pronta);
  }
  return pronta;
}

/** O caminho em que a pessoa mais avançou, ou null. No empate, o primeiro. */
export function caminhoPrincipal(classe: Classe, caminhos: Caminhos): 0 | 1 | 2 | null {
  const andado = [0, 0, 0];
  for (const { id, caminho, custo } of floco(classe)) if (caminho !== null && sabeNo(caminhos, id)) andado[caminho] = (andado[caminho] ?? 0) + custo;
  const maior = Math.max(...andado);
  return maior === 0 ? null : (andado.indexOf(maior) as 0 | 1 | 2);
}
