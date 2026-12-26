// Recortes do cenário. `area` é [x, y, largura, altura] em pixels no arquivo original; as bordas vazias são aparadas,
// menos nas peças que se encaixam lado a lado (`inteiro`).
const ARVORES = "Terrain/trees_autumn.png";
const PEDRAS = "Terrain/Rocks, Grasslands.png";
const PLANTAS = "Terrain/plants_autumn.png";
const FLORES = "Terrain/flowers.png";
const FORJA = "Objects/Furniture/Smithing";
const PENHASCO = "Terrain/cliff_autumn.png";
const PONTE = "Structure/Bridges/Wood Bridge A - No Rails.png";
const CORRIMAO = "Structure/Bridges/Wood Bridge A - Rails.png";
const DA_ESTACAO = (estacao, o) => ({ arvores: `Terrain/trees_${estacao}.png`, plantas: `Terrain/plants_${estacao}.png` })[o];
const [VERDES, FLORIDAS, NEVADAS] = ["summer", "spring", "winter"].map((e) => DA_ESTACAO(e, "arvores"));
const [MATO_VERDE, MATO_NEVADO] = ["summer", "winter"].map((e) => DA_ESTACAO(e, "plantas"));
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

  // As outras estações: cada região do mundo tem a sua.
  "arvore-verde": b(VERDES, 4, 0, 3, 4),
  "arvore-verde-grossa": b(VERDES, 7, 0, 3, 4),
  "arvore-escura": b(VERDES, 4, 8, 3, 4),
  "arvore-escura-grossa": b(VERDES, 7, 8, 3, 4),
  "arvore-clara": b(FLORIDAS, 4, 0, 3, 4),
  cerejeira: b(FLORIDAS, 4, 4, 3, 4),
  "cerejeira-grossa": b(FLORIDAS, 7, 4, 3, 4),
  "arvore-pelada": b(FLORIDAS, 0, 8, 3, 5),
  "arvore-nevada": b(NEVADAS, 4, 0, 3, 4),
  "arvore-retorcida": b(NEVADAS, 7, 0, 3, 4),
  "pinheiro-nevado": b(NEVADAS, 4, 12, 3, 4),
  "arvore-roxa": b(FLORIDAS, 4, 4, 3, 4, { matiz: { faixa: [320, 40], giro: 260, forca: 0.8 } }),
  "arvore-roxa-grossa": b(FLORIDAS, 7, 4, 3, 4, { matiz: { faixa: [320, 40], giro: 260, forca: 0.8 } }),
  "capim-verde": b(MATO_VERDE, 8, 0, 1, 2),
  "capim-verde-alto": b(MATO_VERDE, 11, 0, 1, 2),
  "capim-verde-baixo": b(MATO_VERDE, 9, 2, 1, 2),
  "samambaia-verde": b(MATO_VERDE, 3, 2, 2, 2),
  "samambaia-verde-grande": b(MATO_VERDE, 5, 2, 3, 2),
  "moita-viva": b(MATO_VERDE, 0, 0),
  "moita-viva-2": b(MATO_VERDE, 0, 1),
  "capim-nevado": b(MATO_NEVADO, 8, 0, 1, 2),
  "moita-nevada": b(MATO_NEVADO, 0, 0),
  "samambaia-nevada": b(MATO_NEVADO, 3, 2, 2, 2),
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
  "flores-brancas": b(FLORES, 0, 1),
  "florzinha-brancas": b(FLORES, 0, 3),
  "flores-rosadas": b(FLORES, 1, 1),
  "florzinha-rosadas": b(FLORES, 1, 3),
  "flores-vermelhas": b(FLORES, 2, 1),
  "florzinha-vermelhas": b(FLORES, 2, 3),
  "flores-azuis": b(FLORES, 3, 1),
  "florzinha-azuis": b(FLORES, 3, 3),
  "flores-roxas": b(FLORES, 4, 1),
  "florzinha-roxas": b(FLORES, 4, 3),
  "flores-amarelas": b(FLORES, 5, 1),
  "florzinha-amarelas": b(FLORES, 5, 3),
  "flores-alaranjadas": b(FLORES, 6, 1),
  "florzinha-alaranjadas": b(FLORES, 6, 3),
  samambaia: b(PLANTAS, 3, 2, 2, 2),
  "samambaia-grande": b(PLANTAS, 5, 2, 3, 2),
  "arbusto-laranja": b(PLANTAS, 3, 0),
  "arbusto-pardo": b(PLANTAS, 3, 1),
  "capim-baixo": b(PLANTAS, 9, 2, 1, 2),
  "rocha-quente": b("Terrain/Rocks, Cliffs.png", 0, 0, 2, 3),
  "rocha-quente-baixa": b("Terrain/Rocks, Cliffs.png", 2, 2, 2, 1),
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
  "casa-de-madeira-azul": b("Structure/Structures/Paneled House A.png", 0, 0, 5, 5, { acender: [[34, 78, 36, 24]], matiz: { faixa: [340, 40], giro: 205, forca: 0.75 } }),
  "casa-de-tijolo-musgo": b("Structure/Structures/Brick House B.png", 0, 0, 6, 6, {
    acender: [[84, 80, 24, 16], [50, 131, 28, 36]], matiz: { faixa: [0, 60], ateBrilho: 0.4, giro: 85, forca: 0.8 },
  }),
  forja: b(`${FORJA}/Forge A.png`, 12, 4, 4, 4),
  bigorna: b(`${FORJA}/Anvils.png`, 2, 0, 2, 1),
  rebolo: b(`${FORJA}/Grindstone.png`, 1, 1),
  "bancada-de-ferreiro": b(`${FORJA}/Workbench, Smith.png`, 2, 0, 2, 2),
  "suporte-de-ferramentas": b(`${FORJA}/Workbench, Smith.png`, 0, 2, 2, 2),
  caldeirao: b("Objects/Furniture/Cauldron.png", 0, 3),
  "vaso-de-flores": b("Objects/Furniture/Planter.png", 1, 1.4, 1, 1.6),
  "vaso-de-arvore": b("Objects/Furniture/Planter.png", 2, 0, 1, 3),
  "pedra-do-lobo": b("Objects/Furniture/Wolf Stone.png", 2, 0, 2, 2),
  bebedouro: b("Objects/Furniture/Trough.png", 2, 2, 2, 1),
  balde: b("Objects/Small Items/Buckets.png", 0, 0),
  cesto: b("Objects/Small Items/Baskets A.png", 2, 0),
  "cesto-baixo": b("Objects/Small Items/Baskets A.png", 0, 1),
  caixinha: b("Objects/Small Items/Boxes.png", 1, 0),
  "caixa-de-uvas": b("Objects/Small Items/Food/Fruit B.png", 9, 13.5, 1, 1.5),
  "caixa-de-mangas": b("Objects/Small Items/Food/Fruit B.png", 11, 8.5, 1, 1.5),
  "caixa-de-verdura": b("Objects/Small Items/Food/Vegetables B.png", 1, 3.5, 1, 1.5),
  "pe-de-alface": b("Objects/Small Items/Food/Vegetables B.png", 1, 0),
  "pe-de-couve": b("Objects/Small Items/Food/Vegetables B.png", 1, 1),
  "pilar-de-pedra": b("Structure/Pillars/Stone Pillar A.png", 1, 6, 1, 3),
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

/** Platôs montados com as bordas do penhasco: largura e altura do topo, em blocos, e quantos blocos de pedra na frente. */
export const PLATOS = { "plato-pequeno": [3, 2, 1], "plato-medio": [5, 3, 2], "plato-grande": [8, 4, 2] };
export const BLOCOS_DO_PLATO = { arquivo: PENHASCO, topo: [5, 6], pedra: [5, 4], pe: [5, 8], recheio: { arquivo: "Terrain/terrain_autumn.png", x: 32, y: 32 } };

/** Quadros de animação: cada recorte vira nome-0, nome-1... todos com o mesmo tamanho. */
export const ANIMADOS = {
  fogueira: { arquivo: "Objects/Small Items/Fire, Camp.png", quadros: [0, 1, 2, 3].map((i) => [i * 32, 32, 32, 32]) },
  // No original, a crista e a queda vêm separadas; aqui a crista desce e encosta na queda.
  cachoeira: { descerTopo: { altura: 32, desvio: 15 }, arquivo: "Terrain/Waterfall.png", quadros: [0, 1, 2, 3].map((i) => [i * 96, 0, 96, 160]) },
};

/**
 * O chão de cada bioma, na ordem de `BIOMAS`. Todos têm os mesmos blocos nos mesmos lugares: ou é uma
 * estação do acervo, ou o verão com a grama, a terra e a água tingidas: [matiz, saturação, brilho].
 */
export const BLOCOS = ["terrain", "cliff"];
export const CHAO_DOS_BIOMAS = {
  outono: { estacao: "autumn" },
  verao: { estacao: "summer" },
  primavera: { estacao: "spring" },
  neve: { estacao: "winter" },
  areia: { estacao: "summer", grama: [38, 0.62, 1.72], terra: [27, 0.9, 1.06] },
  brejo: { estacao: "summer", grama: [76, 0.62, 0.72], terra: [40, 0.8, 0.62], agua: [98, 0.7, 0.8] },
  bruma: { estacao: "summer", grama: [212, 0.3, 0.78], terra: [262, 0.34, 0.74], agua: [240, 0.7, 0.62] },
  selva: { estacao: "summer", grama: [146, 0.86, 0.8], terra: [14, 1, 0.82], agua: [176, 1, 1] },
  cinza: { estacao: "summer", grama: [336, 0.22, 0.5], terra: [350, 0.36, 0.46], agua: [17, 1.5, 1.9], lava: true },
  crepusculo: { estacao: "summer", grama: [168, 0.5, 0.66], terra: [288, 0.36, 0.8], agua: [262, 0.8, 0.7] },
  lunar: { estacao: "summer", grama: [252, 0.42, 1], terra: [236, 0.4, 0.86], agua: [276, 0.9, 1] },
};

/** Título de cada arquivo no Credits.txt da própria pasta. O montador para se algum não for encontrado. */
export const TITULOS_DE_CREDITO = {
  ...Object.fromEntries(["autumn", "summer", "spring", "winter"].flatMap((e) => [["terrain", "Terrain"], ["cliff", "Cliff"], ["trees", "Trees"], ["plants", "Plants"]].map(([a, t]) => [`Terrain/${a}_${e}.png`, `${t} (all seasons)`]))),
  "Terrain/Rocks, Grasslands.png": "Rocks",
  "Terrain/flowers.png": "Flowers",
  "Terrain/mushrooms.png": "Mushrooms",
  "Terrain/Waterfall.png": "Waterfall",
  "Terrain/Rocks, Cliffs.png": "Rocks",
  "Objects/Furniture/Smithing/Forge A.png": "Forge",
  "Objects/Furniture/Smithing/Anvils.png": "Anvil",
  "Objects/Furniture/Smithing/Grindstone.png": "Grindstone",
  "Objects/Furniture/Smithing/Workbench, Smith.png": "Workbench, Smith",
  "Objects/Furniture/Cauldron.png": "Cauldron",
  "Objects/Furniture/Planter.png": "Planter",
  "Objects/Furniture/Wolf Stone.png": "Wolf Stone",
  "Objects/Furniture/Trough.png": "Trough",
  "Objects/Small Items/Buckets.png": "Buckets",
  "Objects/Small Items/Baskets A.png": "Baskets",
  "Objects/Small Items/Boxes.png": "Boxes",
  "Objects/Small Items/Food/Vegetables B.png": "Vegetables B",
  "Structure/Pillars/Stone Pillar A.png": "Stone Pillar A",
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
  "Objects/Small Items/Food/Fruit B.png": "Fruit B",
  "Objects/Small Items/Food/Bread A.png": "Bread A",
  "Objects/Small Items/Fabric/Fabric Rolls, Groups.png": "Fabric Rolls, Groups",
};
