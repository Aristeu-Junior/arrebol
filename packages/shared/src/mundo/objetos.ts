export interface TipoDeObjeto {
  /** Parte que impede a passagem, em pixels, centrada no pé do objeto. */
  base?: { largura: number; altura: number; dx?: number; dy?: number };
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
  "flores-vermelhas": {},
  "flores-roxas": {},
  "cogumelo-vermelho": {},
  "cogumelos-dourados": {},
  "casa-de-pedra": {
    base: { largura: 190, altura: 96, dx: 2, dy: -12 },
    luz: { raio: 58, altura: 40, dx: 18, cor: "janela" },
  },
  "casa-de-madeira": { base: { largura: 158, altura: 62, dy: -26 }, luz: { raio: 52, altura: 66, dx: -28, cor: "janela" } },
  "casa-de-tijolo": { base: { largura: 126, altura: 84 }, luz: { raio: 54, altura: 40, dx: -30, cor: "janela" } },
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
