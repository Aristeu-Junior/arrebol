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
/** Área no chão não se apara: só saindo dela. */
export const daParaAparar = (jeito: JeitoDoGolpe): boolean => jeito !== "area";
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

// ------------------------------------------------------------------ jeitos de atacar

const corte = (nome: string, dano: number, elemento: Elemento = "fisico", alcance = 48, abertura = 110, preparo = 0.55, recarga = 1.5): Ataque => ({
  nome, forma: { tipo: "cone", alcance, abertura }, onde: "em-mim", dano, elemento, preparo, descanso: 0.5, recarga, de: 0, ate: alcance - 6,
});
const investida = (nome: string, dano: number, elemento: Elemento = "fisico", comprimento = 140, recarga = 6): Ataque => ({
  nome, forma: { tipo: "linha", comprimento, largura: 30 }, onde: "em-mim", avanca: true, dano, elemento, preparo: 0.8, descanso: 0.9, recarga, de: 46, ate: comprimento - 6,
});
const estouro = (nome: string, dano: number, elemento: Elemento, raio = 76, recarga = 8, preparo = 1.1): Ataque => ({
  nome, forma: { tipo: "circulo", raio }, onde: "em-mim", dano, elemento, preparo, descanso: 1, recarga, de: 0, ate: raio - 12,
});
const queda = (nome: string, dano: number, elemento: Elemento, raio = 42, recarga = 6, ate = 210): Ataque => ({
  nome, forma: { tipo: "circulo", raio }, onde: "no-alvo", dano, elemento, preparo: 1, descanso: 0.5, recarga, de: 0, ate,
});
const tiro = (nome: string, dano: number, elemento: Elemento, velocidade = 165, distancia = 250, recarga = 2.4, raio = 7): Ataque => ({
  nome, forma: { tipo: "linha", comprimento: 60, largura: 12 }, onde: "em-mim", projetil: { velocidade, distancia, raio }, dano, elemento, preparo: 0.55, descanso: 0.4, recarga, de: 0, ate: distancia - 50,
});
const raio = (nome: string, dano: number, elemento: Elemento, comprimento = 230, largura = 36, recarga = 9): Ataque => ({
  nome, forma: { tipo: "linha", comprimento, largura }, onde: "em-mim", dano, elemento, preparo: 1.15, descanso: 0.9, recarga, de: 0, ate: comprimento - 20,
});

type Base = Pick<FichaDeBicho, "nome" | "origem" | "vida" | "fraquezas" | "resistencias" | "ataques"> & Partial<FichaDeBicho>;
/** De perto: chega e bate. */
const corpoACorpo = (b: Base): FichaDeBicho => ({ velocidade: 72, raio: 12, leveza: 0.6, visao: 150, desiste: 320, distancia: 32, experiencia: 24, renasce: 18, ...b });
/** De longe: guarda distância e atira. */
const deLonge = (b: Base): FichaDeBicho => ({ velocidade: 66, raio: 11, leveza: 0.9, visao: 190, desiste: 340, distancia: 135, experiencia: 24, renasce: 18, ...b });
const chefe = (b: Base): FichaDeBicho => ({ velocidade: 62, raio: 20, leveza: 0.05, visao: 210, desiste: 420, distancia: 42, experiencia: 260, renasce: 150, chefe: true, ...b });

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
  // ---- Fazenda do Moinho
  rato: corpoACorpo({ nome: "Rato do Moinho", origem: "Europa", vida: 74, velocidade: 104, raio: 10, leveza: 1, experiencia: 13, renasce: 12, fraquezas: ["fogo"], resistencias: ["natureza"], ataques: [corte("Mordida", 10, "fisico", 38, 90, 0.4, 1.1), investida("Bote", 17, "natureza", 110)] }),
  espantalho: corpoACorpo({ nome: "Espantalho Desperto", origem: "Japão e sertão", vida: 128, velocidade: 58, fraquezas: ["fogo", "raio"], resistencias: ["natureza", "sombra"], experiencia: 20, ataques: [corte("Braço de palha", 16, "fisico", 54), estouro("Revoada de corvos", 22, "sombra", 80)] }),
  "rei-rato": chefe({ nome: "Rei dos Ratos", origem: "Alemanha", vida: 720, velocidade: 86, raio: 17, fraquezas: ["fogo", "raio"], resistencias: ["natureza"], experiencia: 150, ataques: [corte("Mordida real", 20, "natureza", 50), investida("Atropelo", 30, "fisico", 170), estouro("Peste", 26, "natureza", 92), queda("Chuva de queijo podre", 22, "natureza", 46)] }),
  // ---- Acampamento dos Salteadores
  goblin: corpoACorpo({ nome: "Goblin Salteador", origem: "Europa", vida: 88, velocidade: 96, raio: 10, leveza: 1, experiencia: 17, renasce: 14, fraquezas: ["luz"], resistencias: [], ataques: [corte("Facada", 13, "fisico", 40, 90, 0.4, 1.1), tiro("Pedrada", 12, "fisico", 190, 200, 3.4)] }),
  orc: corpoACorpo({ nome: "Orc Saqueador", origem: "Europa", vida: 176, velocidade: 60, leveza: 0.3, experiencia: 28, fraquezas: ["gelo"], resistencias: ["fisico"], ataques: [corte("Machadada", 22, "fisico", 58, 120, 0.7, 1.7), investida("Carga", 30, "fisico", 150)] }),
  // ---- Cemitério das Velas
  esqueleto: corpoACorpo({ nome: "Esqueleto", origem: "Todo lugar", vida: 112, velocidade: 74, experiencia: 23, fraquezas: ["luz", "fisico"], resistencias: ["natureza", "sombra"], ataques: [corte("Espada partida", 17), tiro("Osso atirado", 14, "fisico", 180, 210, 4)] }),
  zumbi: corpoACorpo({ nome: "Zumbi", origem: "Haiti", vida: 208, velocidade: 40, leveza: 0.4, experiencia: 27, fraquezas: ["fogo", "luz"], resistencias: ["natureza", "gelo"], ataques: [corte("Agarrão", 21, "fisico", 44, 100, 0.8, 1.6), estouro("Bafo de cova", 24, "natureza", 66)] }),
  alma: deLonge({ nome: "Alma Penada", origem: "Sertão", vida: 92, velocidade: 80, leveza: 1, experiencia: 26, fraquezas: ["luz", "raio"], resistencias: ["fisico", "sombra"], ataques: [tiro("Lamento", 16, "sombra", 150, 240), queda("Vela apagada", 24, "gelo", 42)] }),
  coveiro: chefe({ nome: "O Coveiro", origem: "Portugal", vida: 860, velocidade: 54, fraquezas: ["luz", "fogo"], resistencias: ["sombra", "natureza"], ataques: [corte("Pá", 27, "fisico", 66, 130, 0.65), queda("Cova aberta", 34, "sombra", 54, 5), estouro("Sete palmos", 36, "sombra", 104), raio("Fileira de cruzes", 32, "sombra", 220, 40)] }),
  // ---- Ruínas de Micenas
  hoplita: corpoACorpo({ nome: "Hoplita Eterno", origem: "Grécia", vida: 160, velocidade: 64, leveza: 0.3, experiencia: 31, fraquezas: ["raio", "luz"], resistencias: ["fisico"], ataques: [corte("Estocada", 21, "fisico", 66, 60, 0.6), investida("Falange", 30, "fisico", 150)] }),
  medusa: chefe({ nome: "Medusa", origem: "Grécia", vida: 900, velocidade: 58, distancia: 100, fraquezas: ["gelo", "luz"], resistencias: ["natureza", "sombra"], ataques: [tiro("Serpentes", 20, "natureza", 200, 280, 1.7, 8), raio("Olhar de pedra", 42, "sombra", 260, 58, 8), estouro("Ninho", 32, "natureza", 96), corte("Garras", 24, "fisico", 52)] }),
  // ---- Mansão Vesper
  criado: corpoACorpo({ nome: "Criado Sem Rosto", origem: "Inglaterra", vida: 140, velocidade: 80, experiencia: 35, fraquezas: ["luz", "fogo"], resistencias: ["sombra"], ataques: [corte("Bandeja de prata", 21, "fisico", 50), tiro("Talheres", 17, "fisico", 210, 230, 3)] }),
  morcego: deLonge({ nome: "Morcego de Vesper", origem: "Transilvânia", vida: 78, velocidade: 118, raio: 9, leveza: 1, distancia: 26, experiencia: 27, renasce: 14, fraquezas: ["raio", "luz"], resistencias: ["sombra"], ataques: [corte("Mordida", 15, "sombra", 36, 100, 0.42, 1), investida("Rasante", 23, "sombra", 130, 4)] }),
  gargula: corpoACorpo({ nome: "Gárgula", origem: "França", vida: 230, velocidade: 52, leveza: 0.1, experiencia: 40, fraquezas: ["raio", "gelo"], resistencias: ["fisico", "fogo"], ataques: [corte("Garra de pedra", 25, "fisico", 54, 110, 0.7), estouro("Queda do telhado", 34, "fisico", 78)] }),
  vampiro: chefe({ nome: "Conde Vesper", origem: "Transilvânia", vida: 1120, velocidade: 92, raio: 14, experiencia: 420, renasce: 240, fraquezas: ["luz", "fogo"], resistencias: ["sombra", "gelo", "natureza"], ataques: [corte("Beijo", 28, "sombra", 50, 100, 0.45, 1.3), investida("Névoa rubra", 36, "sombra", 200, 4), queda("Lua de sangue", 40, "sombra", 62, 6, 260), estouro("Nuvem de morcegos", 38, "sombra", 118, 9), raio("Ordem do conde", 36, "sombra", 260, 44, 8)] }),
  // ---- Passo do Jarl
  lobo: corpoACorpo({ nome: "Filho de Fenrir", origem: "Escandinávia", vida: 150, velocidade: 112, experiencia: 36, fraquezas: ["fogo"], resistencias: ["gelo"], ataques: [corte("Garras", 21, "fisico", 46, 110, 0.4, 1.1), investida("Salto", 30, "fisico", 170, 5)] }),
  troll: corpoACorpo({ nome: "Troll da Ponte", origem: "Noruega", vida: 300, velocidade: 46, raio: 15, leveza: 0.1, distancia: 40, experiencia: 52, fraquezas: ["fogo", "luz"], resistencias: ["gelo", "natureza"], ataques: [corte("Tronco", 32, "fisico", 72, 130, 0.85, 2), estouro("Pisão", 34, "fisico", 86)] }),
  jarl: chefe({ nome: "Jarl Sem Sono", origem: "Escandinávia", vida: 1080, velocidade: 60, fraquezas: ["fogo", "luz"], resistencias: ["gelo", "sombra"], ataques: [corte("Machado do jarl", 32, "fisico", 74, 130, 0.65), estouro("Grito de guerra", 36, "gelo", 112), investida("Quilha", 38, "fisico", 190), queda("Remo dos mortos", 32, "gelo", 52, 5)] }),
  // ---- Pântano da Bruxa
  limo: corpoACorpo({ nome: "Limo do Brejo", origem: "Pântanos", vida: 150, velocidade: 48, leveza: 0.8, experiencia: 28, fraquezas: ["fogo", "gelo"], resistencias: ["natureza", "fisico"], ataques: [corte("Bolha", 18, "natureza", 42, 160, 0.6), tiro("Cuspe ácido", 17, "natureza", 140, 210, 3.2, 9)] }),
  cogumelo: deLonge({ nome: "Cogumelo Andante", origem: "Pântanos", vida: 118, velocidade: 50, distancia: 90, experiencia: 28, fraquezas: ["fogo"], resistencias: ["natureza"], ataques: [queda("Esporos", 25, "natureza", 50, 5), estouro("Nuvem", 22, "natureza", 70)] }),
  bruxa: chefe({ nome: "Baba Yaga", origem: "Rússia", vida: 900, velocidade: 62, distancia: 130, fraquezas: ["fogo", "luz"], resistencias: ["natureza", "sombra"], ataques: [tiro("Praga", 21, "natureza", 175, 290, 1.7, 9), queda("Caldeirão virado", 36, "natureza", 60, 4.5, 260), estouro("Pilão", 34, "fisico", 92), raio("Vassourada", 30, "sombra", 230, 46)] }),
  // ---- Labirinto de Creta
  minotauro: chefe({ nome: "Astérion, o Minotauro", origem: "Creta", vida: 1300, velocidade: 78, raio: 19, experiencia: 440, renasce: 240, fraquezas: ["gelo", "raio"], resistencias: ["fogo"], ataques: [corte("Labrys", 36, "fisico", 74, 130, 0.65, 1.6), investida("Chifres", 46, "fisico", 240, 4), estouro("Casco na pedra", 40, "fisico", 112, 8), raio("Mugido", 34, "sombra", 230, 60, 9)] }),
  // ---- Bambuzal dos Mil Portais
  kitsune: deLonge({ nome: "Kitsune", origem: "Japão", vida: 118, velocidade: 94, experiencia: 38, fraquezas: ["gelo", "sombra"], resistencias: ["fogo"], ataques: [tiro("Fogo de raposa", 20, "fogo", 175, 260, 2), queda("Ilusão", 28, "fogo", 46)] }),
  tengu: corpoACorpo({ nome: "Tengu", origem: "Japão", vida: 164, velocidade: 88, experiencia: 41, fraquezas: ["raio"], resistencias: ["natureza"], ataques: [corte("Leque", 23, "fisico", 58, 130, 0.5), investida("Vendaval", 32, "fisico", 180, 5)] }),
  oni: corpoACorpo({ nome: "Oni", origem: "Japão", vida: 276, velocidade: 60, raio: 14, leveza: 0.15, distancia: 38, experiencia: 52, fraquezas: ["luz", "gelo"], resistencias: ["fogo", "fisico"], ataques: [corte("Kanabo", 32, "fisico", 68, 130, 0.75, 1.8), estouro("Riso do oni", 34, "fogo", 82)] }),
  shuten: chefe({ nome: "Shuten-dōji", origem: "Japão", vida: 1180, velocidade: 70, raio: 19, fraquezas: ["luz", "gelo"], resistencias: ["fogo", "fisico"], ataques: [corte("Porrete do bêbado", 36, "fisico", 72, 140, 0.65), queda("Saquê em chamas", 38, "fogo", 60, 4.5), raio("Bafo de fogo", 42, "fogo", 230, 60, 8), estouro("Gargalhada", 38, "fogo", 116)] }),
  // ---- Deserto do Escaravelho
  mumia: corpoACorpo({ nome: "Múmia", origem: "Egito", vida: 218, velocidade: 48, leveza: 0.3, experiencia: 47, fraquezas: ["fogo"], resistencias: ["sombra", "natureza"], ataques: [corte("Faixas", 25, "sombra", 58, 120, 0.7), tiro("Maldição", 20, "sombra", 150, 230, 3.4, 9)] }),
  escaravelho: corpoACorpo({ nome: "Escaravelho Gigante", origem: "Egito", vida: 200, velocidade: 70, raio: 14, leveza: 0.2, experiencia: 44, fraquezas: ["gelo", "raio"], resistencias: ["fisico", "fogo"], ataques: [corte("Pinça", 25, "fisico", 48, 100, 0.55), investida("Rolar", 36, "fisico", 180, 5)] }),
  anubita: deLonge({ nome: "Guarda de Anúbis", origem: "Egito", vida: 176, velocidade: 72, distancia: 90, experiencia: 50, fraquezas: ["sombra"], resistencias: ["luz", "fogo"], ataques: [tiro("Areia cortante", 22, "luz", 190, 250, 2.2), corte("Cajado", 26, "fisico", 60), queda("Peso da pena", 34, "luz", 48)] }),
  farao: chefe({ nome: "Faraó Sem Nome", origem: "Egito", vida: 1200, velocidade: 56, distancia: 110, fraquezas: ["sombra", "gelo"], resistencias: ["luz", "fogo"], ataques: [tiro("Raio de Rá", 25, "luz", 210, 290, 1.6, 9), queda("Sol a pino", 42, "luz", 64, 5, 280), estouro("Tempestade de areia", 38, "fisico", 122), raio("Decreto", 42, "luz", 270, 48)] }),
  // ---- Observatório Partido
  estrela: deLonge({ nome: "Estrela Caída", origem: "Céu", vida: 150, velocidade: 90, raio: 10, leveza: 1, experiencia: 50, fraquezas: ["sombra"], resistencias: ["luz", "gelo"], ataques: [tiro("Faísca", 23, "luz", 180, 250, 2.2), queda("Meteorito", 31, "fogo", 46, 8)] }),
  automato: corpoACorpo({ nome: "Autômato de Bronze", origem: "Creta", vida: 290, velocidade: 50, raio: 15, leveza: 0.05, distancia: 38, experiencia: 58, fraquezas: ["raio", "gelo"], resistencias: ["fisico", "natureza"], ataques: [corte("Punho de bronze", 31, "fisico", 60, 110, 0.8, 1.8), estouro("Caldeira", 34, "fogo", 82, 9)] }),
  urania: chefe({ nome: "Urânia, a que lê o céu", origem: "Grécia", vida: 1240, velocidade: 66, distancia: 130, fraquezas: ["sombra", "fogo"], resistencias: ["luz", "gelo"], ataques: [tiro("Constelação", 26, "luz", 190, 270, 1.5), queda("Queda de Órion", 40, "luz", 58, 6), raio("Via Láctea", 44, "gelo", 250, 44, 10), estouro("Eclipse", 42, "sombra", 104, 12, 1.4)] }),
  // ---- Bosque de Avalon
  driade: deLonge({ nome: "Dríade", origem: "Grécia", vida: 156, velocidade: 82, experiencia: 50, fraquezas: ["fogo"], resistencias: ["natureza", "luz"], ataques: [tiro("Espinho", 24, "natureza", 190, 260, 2), queda("Raízes", 32, "natureza", 50)] }),
  "cavaleiro-verde": chefe({ nome: "Cavaleiro Verde", origem: "Bretanha", vida: 1320, velocidade: 74, raio: 17, fraquezas: ["fogo", "sombra"], resistencias: ["natureza"], ataques: [corte("Um golpe por outro", 42, "fisico", 74, 130, 0.65), investida("Cavalgada", 44, "natureza", 240, 5), estouro("Azevinho", 40, "natureza", 114), queda("Cabeça que rola", 38, "sombra", 54, 5)] }),
  // ---- Selva da Serpente
  jaguar: corpoACorpo({ nome: "Guerreiro-Jaguar", origem: "México", vida: 196, velocidade: 104, experiencia: 54, fraquezas: ["gelo"], resistencias: ["natureza"], ataques: [corte("Macuahuitl", 29, "fisico", 54, 120, 0.45, 1.2), investida("Bote do jaguar", 40, "fisico", 190, 5)] }),
  serpente: deLonge({ nome: "Serpente Emplumada", origem: "México", vida: 182, velocidade: 84, distancia: 100, experiencia: 54, fraquezas: ["gelo", "sombra"], resistencias: ["natureza", "raio"], ataques: [tiro("Veneno", 25, "natureza", 200, 270, 2, 8), raio("Sopro de vento", 32, "raio", 200, 40, 7)] }),
  camazotz: chefe({ nome: "Camazotz", origem: "Guatemala", vida: 1340, velocidade: 96, raio: 18, fraquezas: ["luz", "gelo"], resistencias: ["sombra", "natureza"], ataques: [corte("Degola", 40, "sombra", 60, 120, 0.5, 1.4), investida("Mergulho", 46, "sombra", 250, 4), estouro("Guincho", 42, "sombra", 124, 8), queda("Noite sem estrelas", 40, "sombra", 62, 6)] }),
  // ---- Picos do Gigante
  yeti: corpoACorpo({ nome: "Yeti", origem: "Himalaia", vida: 320, velocidade: 62, raio: 15, leveza: 0.1, distancia: 38, experiencia: 62, fraquezas: ["fogo"], resistencias: ["gelo", "fisico"], ataques: [corte("Pata", 35, "fisico", 64, 130, 0.65), tiro("Bola de neve", 28, "gelo", 170, 260, 3.4, 12), estouro("Avalanche", 40, "gelo", 88)] }),
  valquiria: corpoACorpo({ nome: "Valquíria Caída", origem: "Escandinávia", vida: 226, velocidade: 98, experiencia: 62, fraquezas: ["sombra"], resistencias: ["luz", "raio"], ataques: [corte("Lança", 33, "luz", 70, 60, 0.5), investida("Voo rasante", 42, "luz", 220, 5), queda("Escolha dos mortos", 38, "raio", 48)] }),
  gigante: chefe({ nome: "Thrymr, rei dos gigantes", origem: "Jötunheim", vida: 1560, velocidade: 54, raio: 24, distancia: 54, fraquezas: ["fogo", "raio"], resistencias: ["gelo"], ataques: [corte("Punho de geleira", 46, "gelo", 92, 140, 0.8, 1.8), estouro("Passo que racha", 48, "gelo", 136, 7), queda("Montanha atirada", 46, "fisico", 70, 5, 280), raio("Inverno", 46, "gelo", 280, 66, 9)] }),
  // ---- Boca do Vulcão
  salamandra: deLonge({ nome: "Salamandra", origem: "Alquimia", vida: 230, velocidade: 78, distancia: 90, experiencia: 70, fraquezas: ["gelo"], resistencias: ["fogo", "natureza"], ataques: [tiro("Língua de fogo", 31, "fogo", 200, 270, 2, 8), corte("Rabo em brasa", 34, "fogo", 58, 150, 0.55)] }),
  diabrete: deLonge({ nome: "Diabrete", origem: "Sertão e Europa", vida: 160, velocidade: 112, raio: 10, leveza: 1, distancia: 110, experiencia: 62, fraquezas: ["luz", "gelo"], resistencias: ["fogo", "sombra"], ataques: [tiro("Tridente", 28, "fogo", 220, 280, 1.8), queda("Brasa roubada", 38, "fogo", 50)] }),
  fafnir: chefe({ nome: "Fafnir", origem: "Islândia", vida: 1580, velocidade: 60, raio: 27, distancia: 70, experiencia: 700, renasce: 300, fraquezas: ["gelo"], resistencias: ["fogo", "fisico", "natureza"], ataques: [corte("Mordida do dragão", 45, "fisico", 96, 110, 0.7, 1.7), raio("Fogo de dragão", 52, "fogo", 300, 76, 7), estouro("Asas", 43, "fogo", 142, 8, 1.35), queda("Ouro derretido", 45, "fogo", 68, 4.5, 300)] }),
  // ---- Costa dos Naufrágios
  pirata: corpoACorpo({ nome: "Pirata Afogado", origem: "Sete mares", vida: 178, velocidade: 76, experiencia: 42, fraquezas: ["raio", "luz"], resistencias: ["gelo"], ataques: [corte("Sabre", 24, "fisico", 52), tiro("Garrucha", 24, "fogo", 280, 270, 4.5, 6)] }),
  caranguejo: corpoACorpo({ nome: "Caranguejo-Rei", origem: "Litoral", vida: 226, velocidade: 58, raio: 14, leveza: 0.2, experiencia: 41, fraquezas: ["raio", "fogo"], resistencias: ["fisico", "gelo"], ataques: [corte("Pinça", 27, "fisico", 50, 120, 0.6), tiro("Bolhas", 19, "gelo", 130, 210, 3.4, 10)] }),
  holandes: chefe({ nome: "Capitão do Holandês", origem: "Cabo da Boa Esperança", vida: 1140, velocidade: 72, raio: 16, fraquezas: ["raio", "luz"], resistencias: ["gelo", "sombra"], ataques: [corte("Sabre de coral", 33, "fisico", 62, 120, 0.55, 1.4), tiro("Garrucha dupla", 28, "fogo", 300, 300, 2.6, 7), queda("Bala de canhão", 42, "fogo", 60, 5, 300), estouro("Maré", 38, "gelo", 122)] }),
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
