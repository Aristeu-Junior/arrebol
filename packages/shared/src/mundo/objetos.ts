export interface Base {
  largura: number;
  altura: number;
  dx?: number;
  dy?: number;
}

export interface TipoDeObjeto {
  /** Parte que impede a passagem, em pixels, centrada no pé do objeto. */
  base?: Base;
  /** Segundo apoio, para o que se atravessa pelo meio, como um portal. */
  outraBase?: Base;
  /** Pendurado: desenhado esta altura acima do chão. */
  suspenso?: number;
  /** Não faz sombra comprida no chão. */
  semSombra?: true;
  /** Desenhado sobre o chão e sempre abaixo dos personagens. */
  rasteiro?: true;
  /** Luz própria, com a altura em que ela fica acima do pé. */
  luz?: { raio: number; altura: number; dx?: number; cor: "fogo" | "janela" };
  /** Copa que fica transparente quando alguém passa por trás. */
  copa?: true;
}

const tronco = { base: { largura: 26, altura: 14 }, copa: true } as const;
const troncoGrosso = { base: { largura: 38, altura: 18 }, copa: true } as const;

const pe = (largura: number, altura: number) => ({ base: { largura, altura } });
/** Dois apoios com passagem no meio: `vao` é a distância entre os centros deles. */
const portal = (largura: number, vao: number) => ({ base: { largura, altura: 16, dx: -vao / 2 }, outraBase: { largura, altura: 16, dx: vao / 2 } });

export const OBJETOS = {
  "arvore-laranja": tronco,
  "arvore-laranja-grossa": troncoGrosso,
  "arvore-vermelha": tronco,
  "arvore-vermelha-grossa": troncoGrosso,
  "arvore-dourada": tronco,
  "arvore-dourada-grossa": troncoGrosso,
  pinheiro: tronco,
  "arvore-seca": { base: { largura: 26, altura: 14 }, copa: true },
  toco: { base: { largura: 34, altura: 18 } },
  "rocha-alta": { base: { largura: 58, altura: 32 } },
  "rocha-media": { base: { largura: 44, altura: 22 } },
  "rocha-redonda": { base: { largura: 52, altura: 30 } },
  "rocha-baixa": { base: { largura: 52, altura: 18 } },
  "pedra-pequena": { base: { largura: 22, altura: 12 } },
  pedrinha: {},
  "moita-dourada": { base: { largura: 26, altura: 16 } },
  "moita-laranja": { base: { largura: 26, altura: 16 } },
  "moita-verde": { base: { largura: 20, altura: 12 } },
  cipreste: { base: { largura: 22, altura: 12 } },
  "capim-alto": {},
  capim: {},
  "vitoria-regia": { rasteiro: true },
  junco: { rasteiro: true },
  "capim-baixo": {},
  samambaia: {},
  "samambaia-grande": { base: { largura: 40, altura: 16 } },
  "arbusto-laranja": {},
  "arbusto-pardo": {},
  "rocha-quente": { base: { largura: 58, altura: 32 } },
  "rocha-quente-baixa": { base: { largura: 52, altura: 18 } },
  "flores-brancas": {},
  "florzinha-brancas": {},
  "flores-rosadas": {},
  "florzinha-rosadas": {},
  "flores-vermelhas": {},
  "florzinha-vermelhas": {},
  "flores-azuis": {},
  "florzinha-azuis": {},
  "flores-roxas": {},
  "florzinha-roxas": {},
  "flores-amarelas": {},
  "florzinha-amarelas": {},
  "flores-alaranjadas": {},
  "florzinha-alaranjadas": {},
  "folhas-laranja": { rasteiro: true },
  "folhas-vermelhas": { rasteiro: true },
  "folhas-douradas": { rasteiro: true },
  // Ninguém passa por trás de um platô: a área inteira é pedra e altura.
  "plato-pequeno": { rasteiro: true, base: { largura: 92, altura: 92, dy: -2 } },
  "plato-medio": { rasteiro: true, base: { largura: 156, altura: 156, dy: -2 } },
  "plato-grande": { rasteiro: true, base: { largura: 252, altura: 188, dy: -2 } },
  "cogumelo-vermelho": {},
  "cogumelos-dourados": {},
  "casa-de-pedra": {
    base: { largura: 190, altura: 96, dx: 2, dy: -12 },
    luz: { raio: 58, altura: 40, dx: 18, cor: "janela" },
  },
  "casa-de-madeira": { base: { largura: 158, altura: 62, dy: -26 }, luz: { raio: 52, altura: 66, dx: -28, cor: "janela" } },
  "casa-de-tijolo": { base: { largura: 126, altura: 84 }, luz: { raio: 54, altura: 40, dx: -30, cor: "janela" } },
  "casa-de-madeira-azul": { base: { largura: 158, altura: 62, dy: -26 }, luz: { raio: 52, altura: 66, dx: -28, cor: "janela" } },
  "casa-de-tijolo-musgo": { base: { largura: 126, altura: 84 }, luz: { raio: 54, altura: 40, dx: -30, cor: "janela" } },
  "barraca-de-frutas": { base: { largura: 90, altura: 26 } },
  "barraca-de-paes": { base: { largura: 90, altura: 26 } },
  "barraca-de-panos": { base: { largura: 90, altura: 26 } },
  "caixa-de-uvas": { base: { largura: 28, altura: 16 } },
  "caixa-de-mangas": { base: { largura: 28, altura: 16 } },
  "caixa-de-verdura": { base: { largura: 28, altura: 16 } },
  forja: { base: { largura: 118, altura: 62 }, luz: { raio: 96, altura: 44, cor: "fogo" } },
  bigorna: { base: { largura: 40, altura: 16 } },
  rebolo: { base: { largura: 30, altura: 16 } },
  "bancada-de-ferreiro": { base: { largura: 56, altura: 28 } },
  "suporte-de-ferramentas": { base: { largura: 54, altura: 20 } },
  caldeirao: { base: { largura: 26, altura: 16 }, luz: { raio: 58, altura: 6, cor: "fogo" } },
  "vaso-de-flores": { base: { largura: 30, altura: 16 } },
  "vaso-de-arvore": { base: { largura: 26, altura: 16 } },
  "pedra-do-lobo": { base: { largura: 60, altura: 26 } },
  "pilar-de-pedra": { base: { largura: 26, altura: 18 } },
  bebedouro: { base: { largura: 58, altura: 20 } },
  balde: { base: { largura: 18, altura: 16 } },
  cesto: { base: { largura: 26, altura: 16 } },
  "cesto-baixo": {},
  caixinha: {},
  "pe-de-alface": {},
  "pe-de-couve": {},
  horta: { rasteiro: true },
  espantalho: { base: { largura: 16, altura: 16 } },
  carroca: { base: { largura: 76, altura: 26 } },
  poco: { base: { largura: 52, altura: 30, dy: -2 } },
  "quadro-de-avisos": { base: { largura: 56, altura: 16 } },
  "placa-de-caminho": { base: { largura: 16, altura: 16 } },
  banco: { base: { largura: 48, altura: 18 } },
  "tenda-roxa": { base: { largura: 88, altura: 44, dy: -4 } },
  "tenda-escura": { base: { largura: 88, altura: 44, dy: -4 } },
  "estandarte-dos-pactarios": { base: { largura: 16, altura: 16 } },
  braseiro: { base: { largura: 22, altura: 16 }, luz: { raio: 84, altura: 24, cor: "fogo" } },
  "lapide-redonda": { base: { largura: 24, altura: 16 } },
  "lapide-quebrada": { base: { largura: 24, altura: 16 } },
  "arco-da-vila": { base: { largura: 22, altura: 16, dx: -56 }, outraBase: { largura: 22, altura: 16, dx: 56 } },
  bandeirolas: { suspenso: 52, semSombra: true },
  praca: { rasteiro: true },
  trapiche: { rasteiro: true },
  fonte: { base: { largura: 62, altura: 36, dy: -4 } },
  poste: { base: { largura: 12, altura: 8 }, luz: { raio: 74, altura: 58, cor: "fogo" } },
  barril: { base: { largura: 26, altura: 16 } },
  barris: { base: { largura: 44, altura: 24 } },
  caixote: { base: { largura: 30, altura: 18 } },
  feno: { base: { largura: 58, altura: 56 } },
  lenha: { base: { largura: 50, altura: 16 } },
  "cerca-meio": { base: { largura: 32, altura: 10 } },
  "cerca-esquerda": { base: { largura: 32, altura: 10 } },
  "cerca-direita": { base: { largura: 32, altura: 10 } },
  fogueira: { base: { largura: 28, altura: 16 }, luz: { raio: 118, altura: 10, cor: "fogo" } },
  // ---- As outras estações
  "arvore-verde": tronco, "arvore-verde-grossa": troncoGrosso, "arvore-escura": tronco, "arvore-escura-grossa": troncoGrosso, "arvore-clara": tronco, cerejeira: tronco, "cerejeira-grossa": troncoGrosso,
  "arvore-pelada": tronco, "arvore-nevada": tronco, "arvore-retorcida": troncoGrosso, "pinheiro-nevado": tronco, "arvore-roxa": tronco, "arvore-roxa-grossa": troncoGrosso,
  "capim-verde": {}, "capim-verde-alto": {}, "capim-verde-baixo": {}, "samambaia-verde": {}, "samambaia-verde-grande": { base: { largura: 40, altura: 16 } }, "moita-viva": { base: { largura: 26, altura: 16 } }, "moita-viva-2": { base: { largura: 26, altura: 16 } },
  "capim-nevado": {}, "moita-nevada": { base: { largura: 26, altura: 16 } }, "samambaia-nevada": {},
  // ---- Cemitério das Velas
  "cruz-de-pedra": pe(22, 16), "lapide-alta": pe(26, 16), anjo: pe(34, 18), mausoleu: { ...pe(116, 74), luz: { raio: 70, altura: 40, cor: "fogo" } }, "cova-aberta": { rasteiro: true }, caixao: pe(34, 20),
  velas: { luz: { raio: 58, altura: 18, cor: "fogo" } }, "portao-de-ferro": portal(26, 104),
  // ---- Ruínas de Micenas
  coluna: pe(26, 18), "coluna-quebrada": pe(26, 18), "coluna-caida": pe(92, 22), "templo-grego": { ...pe(196, 112), copa: true, luz: { raio: 80, altura: 30, cor: "fogo" } }, "arco-grego": portal(26, 98), anfora: pe(22, 16), petrificado: pe(28, 16), mosaico: { rasteiro: true },
  // ---- Mansão Vesper
  mansao: { ...pe(262, 120), copa: true, luz: { raio: 150, altura: 70, cor: "janela" } }, "gargula-de-pedra": pe(32, 18), roseira: pe(38, 16), sebe: pe(32, 16), carruagem: pe(112, 28),
  candelabro: { ...pe(18, 16), luz: { raio: 78, altura: 40, cor: "fogo" } },
  // ---- Fazenda do Moinho
  moinho: { ...pe(84, 52), copa: true, luz: { raio: 54, altura: 60, cor: "janela" } }, celeiro: { ...pe(146, 76), copa: true }, abobora: pe(26, 16), "abobora-acesa": { ...pe(30, 16), luz: { raio: 62, altura: 12, cor: "fogo" } }, trigo: {},
  // ---- Acampamento dos Salteadores
  palicada: pe(46, 16), "torre-de-vigia": { ...pe(80, 28), copa: true }, jaula: pe(48, 24), bau: pe(38, 16), "totem-de-ossos": pe(22, 16),
  // ---- Passo do Jarl
  menir: pe(38, 20), "pedra-runica": { ...pe(34, 20), luz: { raio: 46, altura: 24, cor: "janela" } }, drakkar: { ...pe(176, 34), copa: true }, "salao-nordico": { ...pe(168, 72), copa: true, luz: { raio: 90, altura: 24, cor: "fogo" } }, "estandarte-rubro": pe(16, 16), "cranio-gigante": pe(74, 36),
  // ---- Pântano da Bruxa
  "cabana-da-bruxa": { ...pe(84, 40), copa: true, luz: { raio: 90, altura: 80, cor: "janela" } }, "cogumelo-gigante": { ...pe(26, 16), copa: true }, "cogumelo-azul": { ...pe(40, 16), luz: { raio: 58, altura: 30, cor: "janela" } }, "tronco-oco": pe(66, 26), "cranio-na-estaca": pe(16, 16),
  lampiao: { ...pe(16, 16), luz: { raio: 66, altura: 30, dx: 8, cor: "fogo" } },
  // ---- Labirinto de Creta
  muro: pe(32, 32), "altar-do-touro": { ...pe(98, 40), luz: { raio: 100, altura: 24, cor: "fogo" } },
  // ---- Bambuzal dos Mil Portais
  torii: portal(16, 92), bambu: pe(52, 16), "lanterna-de-pedra": { ...pe(24, 16), luz: { raio: 72, altura: 32, cor: "fogo" } }, pagode: { ...pe(142, 76), copa: true, luz: { raio: 110, altura: 40, cor: "fogo" } }, "estatua-raposa": pe(32, 18), sino: { ...pe(84, 20), copa: true }, "jardim-zen": { rasteiro: true },
  // ---- Deserto do Escaravelho
  piramide: { ...pe(282, 150), copa: true, luz: { raio: 80, altura: 40, cor: "fogo" } }, obelisco: pe(30, 18), esfinge: { ...pe(182, 60), copa: true }, palmeira: { ...pe(16, 16), copa: true }, cacto: pe(16, 16), sarcofago: pe(36, 24), "vaso-egipcio": pe(24, 16), ossada: pe(84, 16),
  // ---- Bosque de Avalon
  "arvore-do-mundo": { ...pe(120, 60), copa: true, luz: { raio: 120, altura: 40, cor: "fogo" } }, "espada-na-pedra": { ...pe(52, 26), luz: { raio: 60, altura: 30, cor: "janela" } }, "circulo-de-fadas": { rasteiro: true }, "casa-cogumelo": { ...pe(56, 40), copa: true, luz: { raio: 70, altura: 34, cor: "janela" } }, "cristal-verde": { ...pe(36, 16), luz: { raio: 46, altura: 20, cor: "janela" } },
  // ---- Selva da Serpente
  "templo-asteca": { ...pe(294, 150), copa: true, luz: { raio: 90, altura: 220, cor: "fogo" } }, "cabeca-olmeca": pe(74, 34), "disco-solar": pe(48, 20), "totem-serpente": pe(32, 18), bananeira: { ...pe(16, 16), copa: true },
  // ---- Picos do Gigante
  "trono-de-gelo": pe(140, 64), "cristal-de-gelo": { ...pe(40, 18), luz: { raio: 44, altura: 20, cor: "janela" } }, "portal-de-gelo": portal(40, 100), "lanca-cravada": pe(20, 16), "ossos-gigantes": pe(130, 20),
  // ---- Boca do Vulcão
  "esqueleto-de-dragao": { ...pe(236, 44), copa: true }, obsidiana: pe(42, 18), "ovos-de-dragao": { ...pe(56, 24), luz: { raio: 60, altura: 16, cor: "fogo" } }, tesouro: { ...pe(92, 32), luz: { raio: 80, altura: 20, cor: "janela" } }, "portao-negro": portal(44, 118), fumarola: { ...pe(44, 24), luz: { raio: 76, altura: 24, cor: "fogo" } },
  // ---- Costa dos Naufrágios
  naufragio: { ...pe(256, 56), copa: true }, farol: { ...pe(92, 44), copa: true, luz: { raio: 160, altura: 170, cor: "fogo" } }, ancora: pe(34, 16), canhao: pe(54, 20), coral: pe(40, 16), concha: {},
  // ---- Observatório Partido
  observatorio: { ...pe(170, 96), copa: true, luz: { raio: 100, altura: 30, cor: "janela" } }, telescopio: pe(36, 20), astrolabio: { ...pe(34, 20), luz: { raio: 66, altura: 56, cor: "janela" } }, "cristal-roxo": { ...pe(40, 18), luz: { raio: 46, altura: 20, cor: "janela" } }, "circulo-de-estrelas": { rasteiro: true },
  cachoeira: { rasteiro: true },
  "ponte-piso": { rasteiro: true },
  "ponte-corrimao-fundo": { rasteiro: true },
  "ponte-corrimao-frente": {},
} as const satisfies Record<string, TipoDeObjeto>;

export type NomeDeObjeto = keyof typeof OBJETOS;

export interface Objeto {
  tipo: NomeDeObjeto;
  /** Ponto do chão em que o objeto se apoia: meio da base, em pixels do mundo. */
  x: number;
  y: number;
}

export const tipoDe = (nome: NomeDeObjeto): TipoDeObjeto => OBJETOS[nome];
