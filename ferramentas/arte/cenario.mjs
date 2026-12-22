// Recortes do cenário. `area` é [x, y, largura, altura] em pixels no arquivo original; as bordas vazias são aparadas,
// menos nas peças que se encaixam lado a lado (`inteiro`).
const ARVORES = "Terrain/trees_autumn.png";
const PEDRAS = "Terrain/Rocks, Grasslands.png";
const PLANTAS = "Terrain/plants_autumn.png";
const PONTE = "Structure/Bridges/Wood Bridge A - No Rails.png";
const CORRIMAO = "Structure/Bridges/Wood Bridge A - Rails.png";
const b = (arquivo, x, y, l = 1, a = 1, extra = {}) => ({ arquivo, area: [x * 32, y * 32, l * 32, a * 32], ...extra });

export const OBJETOS = {
  "arvore-laranja": b(ARVORES, 4, 0, 3, 4),
  "arvore-laranja-grossa": b(ARVORES, 7, 0, 3, 4),
  "arvore-vermelha": b(ARVORES, 4, 4, 3, 4),
  "arvore-vermelha-grossa": b(ARVORES, 7, 4, 3, 4),
  "arvore-dourada": b(ARVORES, 4, 8, 3, 4),
  "arvore-dourada-grossa": b(ARVORES, 7, 8, 3, 4),
  pinheiro: b(ARVORES, 4, 12, 3, 4),
  "arvore-seca": b(ARVORES, 0, 8, 3, 5),
  toco: b(ARVORES, 0, 13, 3, 2),
  "sombra-de-arvore": b(ARVORES, 0, 2, 3, 2),

  "rocha-alta": b(PEDRAS, 0, 0, 2, 3),
  "rocha-media": b(PEDRAS, 2, 0, 2, 2),
  "rocha-redonda": b(PEDRAS, 4, 0, 2, 2),
  "rocha-baixa": b(PEDRAS, 2, 2, 2, 1),
  "pedra-pequena": b(PEDRAS, 4, 2),
  pedrinha: b(PEDRAS, 5, 3),

  "moita-dourada": b(PLANTAS, 0, 0),
  "moita-laranja": b(PLANTAS, 0, 1),
  "moita-verde": b(PLANTAS, 6, 0),
  cipreste: b(PLANTAS, 1, 2, 1, 2),
  "capim-alto": b(PLANTAS, 11, 0, 1, 2),
  capim: b(PLANTAS, 8, 0, 1, 2),
  "vitoria-regia": b(PLANTAS, 13, 2),
  junco: b(PLANTAS, 15, 2),
  "flores-vermelhas": b("Terrain/flowers.png", 2, 1),
  "flores-roxas": b("Terrain/flowers.png", 4, 1),
  "cogumelo-vermelho": b("Terrain/mushrooms.png", 3, 0),
  "cogumelos-dourados": b("Terrain/mushrooms.png", 0, 3),

  "casa-de-pedra": b("Structure/Structures/Brick House A.png", 0, 0, 8, 7, {
    // As janelas de dentro acendem: é fim de tarde.
    acender: [[177, 97, 28, 28], [113, 130, 28, 28]],
  }),
  "casa-de-madeira": b("Structure/Structures/Paneled House A.png", 0, 0, 5, 5, { acender: [[34, 78, 36, 24]] }),
  "casa-de-tijolo": b("Structure/Structures/Brick House B.png", 0, 0, 6, 6, {
    acender: [[84, 80, 24, 16], [50, 131, 28, 36]],
  }),
  fonte: b("Structure/Misc/Fountain A.png", 0, 0, 2, 3),
  poste: b("Objects/Furniture/Lighting, Outdoors.png", 0, 0, 1, 3),
  barril: b("Objects/Furniture/Barrel.png", 0, 0, 1, 2),
  barris: b("Objects/Furniture/Barrel.png", 3, 0, 2, 2),
  caixote: b("Objects/Furniture/Crate.png", 0, 1),
  feno: b("Objects/Small Items/Hay & Straw.png", 2, 0, 2, 3),
  lenha: b("Objects/Small Items/Lumber.png", 0, 2, 2, 1),
  "cerca-meio": b("Structure/Fences/Plain Fence A.png", 1, 3, 1, 1, { inteiro: true }),
  "cerca-esquerda": b("Structure/Fences/Plain Fence A.png", 0, 3, 1, 1, { inteiro: true }),
  "cerca-direita": b("Structure/Fences/Plain Fence A.png", 2, 3, 1, 1, { inteiro: true }),

  "ponte-piso": b(PONTE, 7, 3, 3, 3),
  "ponte-corrimao-fundo": b(CORRIMAO, 7, 3, 3, 2),
  "ponte-corrimao-frente": b(CORRIMAO, 7, 5, 3, 1),
};

/** Quadros de animação: cada recorte vira nome-0, nome-1... todos com o mesmo tamanho. */
export const ANIMADOS = {
  fogueira: { arquivo: "Objects/Small Items/Fire, Camp.png", quadros: [0, 1, 2, 3].map((i) => [i * 32, 32, 32, 32]) },
  // No original, a crista e a queda vêm separadas; aqui a crista desce e encosta na queda.
  cachoeira: { descerTopo: { altura: 32, desvio: 15 }, arquivo: "Terrain/Waterfall.png", quadros: [0, 1, 2, 3].map((i) => [i * 96, 0, 96, 160]) },
};

/** Blocos do chão. Os dois primeiros arquivos são copiados inteiros para a folha de blocos. */
export const BLOCOS = ["Terrain/terrain_autumn.png", "Terrain/cliff_autumn.png"];

/** Título de cada arquivo no Credits.txt da própria pasta. O montador para se algum não for encontrado. */
export const TITULOS_DE_CREDITO = {
  "Terrain/terrain_autumn.png": "Terrain (all seasons)",
  "Terrain/cliff_autumn.png": "Cliff (all seasons)",
  "Terrain/trees_autumn.png": "Trees (all seasons)",
  "Terrain/plants_autumn.png": "Plants (all seasons)",
  "Terrain/Rocks, Grasslands.png": "Rocks",
  "Terrain/flowers.png": "Flowers",
  "Terrain/mushrooms.png": "Mushrooms",
  "Terrain/Waterfall.png": "Waterfall",
  "Structure/Structures/Brick House A.png": "Brick House A",
  "Structure/Structures/Brick House B.png": "Brick House B",
  "Structure/Structures/Paneled House A.png": "Paneled House A",
  "Structure/Misc/Fountain A.png": "Fountain A",
  "Structure/Fences/Plain Fence A.png": "Plain Fence A",
  "Structure/Bridges/Wood Bridge A - Rails.png": "Wood Bridge A (rails, no rails)",
  "Structure/Bridges/Wood Bridge A - No Rails.png": "Wood Bridge A (rails, no rails)",
  "Objects/Small Items/Fire, Camp.png": "Fire, Camp",
  "Objects/Small Items/Hay & Straw.png": "Hay & Straw",
  "Objects/Small Items/Lumber.png": "Lumber",
  "Objects/Furniture/Lighting, Outdoors.png": "Lighting, Outdoors",
  "Objects/Furniture/Barrel.png": "Barrel",
  "Objects/Furniture/Crate.png": "Crate",
};
