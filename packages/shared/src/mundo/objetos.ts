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
