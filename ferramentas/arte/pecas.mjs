// Cada peça do personagem: de onde vem, em que altura é desenhada e que material pode mudar de cor.
// {c} vira male/female e {t} vira male/thin, os dois jeitos que o acervo usa para nomear os corpos.
const camada = (z, pasta, material, extra = {}) => ({ z, pasta, material, ...extra });
// As armas têm um arquivo por movimento; o índice de créditos as registra com outro nome.
const arma = (z, { andar, credito, golpes }) => ({ z, andar, credito, golpes });

/** Movimentos de luta e quantos quadros cada um tem. `queda` só existe numa direção. */
export const GOLPES = {
  corte: { arquivo: "slash", quadros: 6, linhas: 4 },
  estocada: { arquivo: "thrust", quadros: 8, linhas: 4 },
  disparo: { arquivo: "shoot", quadros: 13, linhas: 4 },
  queda: { arquivo: "hurt", quadros: 6, linhas: 1 },
};

export const PECAS = {
  sombra: [camada(0, "shadow/adult")],
  corpo: [camada(10, "body/bodies/{c}", "pele")],

  "cabeca-humana": [camada(100, "head/heads/human/{c}", "pele")],
  "cabeca-orc": [camada(100, "head/heads/orc/{c}", "pele", { base: "green" })],
  "cabeca-goblin": [camada(100, "head/heads/goblin/adult", "pele", { base: "green" })],
  "cabeca-draconica": [camada(100, "head/heads/lizard/{c}", "pele", { base: "green" })],
  "orelhas-de-elfo": [camada(126, "head/ears/long/adult", "pele")],
  cauda: [camada(85, "body/tail/lizard/adult/fg", "pele"), camada(5, "body/tail/lizard/adult/bg", "pele")],

  "cabelo-partido": [camada(120, "hair/parted3/adult", "cabelo")],
  "cabelo-revolto": [camada(120, "hair/long_messy/adult", "cabelo")],
  "cabelo-longo": [camada(120, "hair/long_straight/adult", "cabelo")],
  "cabelo-tranca": [camada(120, "hair/braid/adult/fg", "cabelo"), camada(9, "hair/braid/adult/bg", "cabelo")],
  "cabelo-princesa": [camada(120, "hair/princess/adult/fg", "cabelo"), camada(9, "hair/princess/adult/bg", "cabelo")],
  "cabelo-pajem": [camada(120, "hair/page/adult", "cabelo")],
  "cabelo-cacheado": [camada(120, "hair/curly_short/adult", "cabelo")],
  "cabelo-espetado": [camada(120, "hair/spiked/adult", "cabelo")],
  "cabelo-raspado": [camada(120, "hair/buzzcut/adult", "cabelo")],

  "barba-aparada": [camada(110, "beards/beard/trimmed", "cabelo")],
  "barba-media": [camada(110, "beards/beard/medium", "cabelo")],
  "barba-longa": [camada(110, "beards/beard/winter/{c}", "cabelo")],
  "barba-bigode": [camada(111, "beards/mustache/handlebar", "cabelo")],

  "cabeca-capuz": [camada(130, "hat/cloth/hood/adult", "tecido")],
  "cabeca-elmo": [camada(135, "hat/helmet/norman/adult", "metal")],
  "cabeca-elmo-fechado": [camada(130, "hat/helmet/greathelm/{c}", "metal")],
  "cabeca-elmo-de-chifres": [camada(130, "hat/helmet/barbarian_viking/adult", "metal")],
  "cabeca-chapeu-de-mago": [camada(130, "hat/magic/celestial/adult", "tecido")],

  "cabeca-elmo-alado": [
    camada(130, "hat/helmet/armet/adult", "metal"),
    camada(136, "hat/accessory/wings/fg/adult", "metal"),
    camada(4, "hat/accessory/wings/bg/adult", "metal"),
  ],
  "cabeca-chapeu-emplumado": [
    camada(130, "hat/pirate/cavalier/adult", "tecido", { base: "brown" }),
    camada(131, "hat/pirate/cavalier/feather/adult", undefined),
  ],
  "cabeca-bandana": [camada(130, "hat/cloth/bandana/adult", "tecido")],
  "cabeca-chapeu-da-lua": [
    camada(130, "hat/magic/celestial_moon/adult", "tecido"),
    camada(131, "hat/magic/celestial_moon/trim/adult", "couro"),
  ],

  // ---- O que só se consegue achando. `paleta` diz de que paleta é o desenho original, quando não é a do material.
  "cabeca-gorro": [camada(130, "hat/cloth/leather_cap/adult", "tecido", { base: "brown" })],
  "cabeca-lenco": [camada(130, "hat/pirate/kerchief/adult", "tecido", { base: "brown" })],
  "cabeca-saco": [camada(130, "hat/cloth/hood_sack/adult", "tecido")],
  "cabeca-chapeu-de-ferro": [camada(130, "hat/helmet/kettle/adult", "metal")],
  "cabeca-barbaro": [camada(130, "hat/helmet/barbarian/adult", "metal")],
  "cabeca-coifa": [camada(130, "hat/helmet/mail/adult", "metal")],
  "cabeca-barbuta": [camada(130, "hat/helmet/barbuta/{c}", "metal"), camada(136, "hat/accessory/plumage/adult", "tecido", { base: "brown" })],
  "cabeca-centuriao": [camada(130, "hat/helmet/legion/adult", "metal"), camada(136, "hat/accessory/plumage_centurion/adult", "tecido", { base: "brown" })],
  "cabeca-maximo": [camada(130, "hat/helmet/maximus/adult", "metal"), camada(136, "hat/accessory/plumage_legion/adult", "tecido", { base: "brown" })],
  "cabeca-crista": [camada(130, "hat/helmet/xeon/adult", "metal"), camada(136, "hat/accessory/plumage/adult", "tecido", { base: "brown" })],
  "cabeca-bicorne": [camada(130, "hat/pirate/bicorne/athwart/captain/adult", "tecido", { base: "brown" }), camada(131, "hat/pirate/bicorne/athwart/captain/skull/adult")],
  "cabeca-tricornio": [camada(130, "hat/pirate/tricorne/captain/adult", "tecido", { base: "brown" }), camada(131, "hat/pirate/tricorne/captain/trim/adult"), camada(132, "hat/pirate/tricorne/captain/skull/adult")],
  "cabeca-focinho": [camada(130, "hat/helmet/bascinet/adult", "metal"), camada(136, "hat/visor/pigface/adult", "metal")],
  "cabeca-mascara": [camada(128, "facial/masks/plain/adult")],
  "cabeca-spangen": [camada(130, "hat/helmet/spangenhelm/adult", "metal")],
  "cabeca-pontudo": [camada(130, "hat/helmet/pointed/adult", "metal")],
  "cabeca-pao-de-acucar": [camada(130, "hat/helmet/sugarloaf/{c}", "metal")],
  "cabeca-fechado": [camada(130, "hat/helmet/close/{c}", "metal")],
  "cabeca-dragao": [camada(130, "hat/helmet/close/{c}", "metal"), camada(136, "hat/accessory/horns_short/fg/adult", "metal"), camada(4, "hat/accessory/horns_short/bg/adult", "metal")],
  "cabeca-chifres": [camada(130, "hat/headband/thick/adult", "tecido"), camada(136, "hat/accessory/horns_short/fg/adult", "metal"), camada(4, "hat/accessory/horns_short/bg/adult", "metal")],
  "cabeca-faixa": [camada(130, "hat/headband/tied/adult", "tecido")],
  "cabeca-turbante": [camada(130, "hat/cloth/hijab/{t}", "tecido")],
  "cabeca-turbante-real": [camada(130, "hat/cloth/hijab/{t}", "tecido"), camada(131, "hat/headband/thick/adult", "metal", { paleta: "tecido" })],
  "cabeca-natal": [camada(130, "hat/holiday/santa/adult", "tecido")],

  "ombros-dragonas": [camada(75, "shoulders/epaulets/{t}", "tecido")],
  "ombros-legiao": [camada(75, "shoulders/legion/{c}", "metal")],
  "ombros-bauldron": [camada(75, "shoulders/bauldron/{t}", "metal", { paleta: "tecido" })],

  "tronco-legiao": [camada(35, "torso/clothes/longsleeve/longsleeve2/{c}", "tecido"), camada(60, "torso/armour/legion/{c}", "metal")],
  "tronco-fraque": [camada(35, "torso/clothes/longsleeve/longsleeve2/{c}"), camada(60, "torso/clothes/longsleeve/longsleeve2_cardigan/{c}", "tecido")],
  "tronco-quimono": [camada(35, "torso/clothes/longsleeve/longsleeve2_vneck/{c}", "tecido"), camada(70, "torso/waist/obi/{t}", "metal", { paleta: "tecido", base: "brown" })],
  "tronco-regata": [camada(35, "torso/clothes/sleeveless/sleeveless2/{c}", "tecido")],
  "tronco-decote": [camada(35, "torso/clothes/sleeveless/sleeveless2_vneck/{c}", "tecido")],
  "tronco-gibao": [camada(35, "torso/clothes/sleeveless/sleeveless2/{c}", "tecido"), camada(60, "torso/armour/leather/{c}", "couro", { base: "leather" })],
  "tronco-colete": [camada(35, "torso/clothes/longsleeve/longsleeve2/{c}"), camada(60, "torso/clothes/sleeveless/sleeveless2_buttoned/{c}", "tecido")],
  "tronco-blusa": [camada(35, "torso/clothes/shortsleeve/shortsleeves2/{c}", "tecido")],
  "tronco-lorigao": [camada(35, "torso/clothes/sleeveless/sleeveless2/{c}", "tecido"), camada(60, "torso/armour/legion/{c}", "metal")],
  "tronco-meia-placa": [camada(50, "torso/chainmail/{c}", "metal"), camada(60, "torso/armour/plate/{c}", "metal")],
  "tronco-avental": [camada(35, "torso/clothes/longsleeve/longsleeves_cuffed/{c}"), camada(60, "torso/aprons/overalls/{c}", "tecido")],

  "pernas-bombacha": [camada(20, "legs/pantaloons/{t}", "tecido")],
  "pernas-justa": [camada(20, "legs/hose/{t}", "tecido-escuro")],
  "pernas-listrada": [camada(20, "legs/formal_striped/{t}", "tecido")],
  "pernas-calcao": [camada(20, "legs/shorts/shorts/{t}", "tecido")],

  // Pequenas peças que se somam a uma armadura.
  "extra-bracadeiras": [camada(68, "arms/bracers/{t}", "metal")],
  "extra-bracos": [camada(61, "arms/armour/plate/{t}", "metal")],
  "extra-luvas": [camada(70, "arms/hands/gloves/{t}", "couro")],
  "extra-punhos": [camada(68, "arms/wrists/lace/{t}")],
  "extra-faixa": [camada(70, "torso/waist/obi/{t}", "metal", { paleta: "tecido", base: "brown" })],
  "extra-laco": [camada(70, "torso/waist/obi/{t}", "metal", { paleta: "tecido", base: "brown" }), camada(71, "torso/waist/obi/knot/left/{t}", "metal", { paleta: "tecido", base: "brown" })],
  "extra-colar": [camada(82, "neck/necklace/beaded_large/{t}", "metal")],
  "pernas-saiote": [camada(20, "legs/skirts/legion/{t}", "tecido")],

  "pes-sandalias": [camada(15, "feet/sandals/{t}", "couro")],
  "pes-sapatos": [camada(15, "feet/shoes/basic/{t}", "couro")],
  "pes-botas-de-pele": [camada(25, "feet/boots/rimmed/{t}", "couro")],
  "pes-canos": [camada(25, "feet/boots/revised/{t}", "couro")],
  "pes-bico": [camada(15, "feet/armour/plate/{t}", "metal"), camada(26, "feet/accessory/plate_toe_thick/{t}", "metal")],
  "pes-tabi": [camada(15, "feet/socks/tabi/{t}", "couro", { base: "brown" })],

  "capa-debruada": [camada(85, "cape/solid/fg", "tecido"), camada(5, "cape/solid/bg", "tecido"), camada(86, "cape/trim", "metal", { paleta: "tecido", base: "brown" })],
  "capa-asas-de-morcego": [camada(125, "body/wings/bat/lizard/adult/fg", "tecido", { paleta: "pele" }), camada(5, "body/wings/bat/lizard/adult/bg", "tecido", { paleta: "pele" })],
  "capa-asas-de-dragao": [camada(125, "body/wings/lizard/adult/fg", "tecido", { paleta: "pele" }), camada(5, "body/wings/lizard/adult/bg", "tecido", { paleta: "pele" })],

  "ombros-placas": [camada(66, "shoulders/pauldrons/{t}", "tecido")],
  "ombros-manto": [camada(75, "shoulders/mantal/{t}", "tecido")],

  "capa-aljava": [
    arma(84, { andar: "quiver/walk/quiver.png", credito: "quiver/walk.png", golpes: {
      corte: ["quiver/slash/quiver.png", "quiver/slash.png"], estocada: ["quiver/thrust/quiver.png", "quiver/thrust.png"],
      disparo: ["quiver/shoot/quiver.png", "quiver/shoot.png"], queda: ["quiver/hurt/quiver.png", "quiver/hurt.png"],
    } }),
  ],

  "tronco-camisa": [camada(35, "torso/clothes/longsleeve/longsleeve2/{c}", "tecido")],
  "tronco-couro": [
    camada(35, "torso/clothes/longsleeve/longsleeve2/{c}", "tecido"),
    camada(60, "torso/armour/leather/{c}", "couro", { base: "leather" }),
  ],
  "tronco-malha": [camada(50, "torso/chainmail/{c}", "metal")],
  "tronco-placas": [
    camada(60, "torso/armour/plate/{c}", "metal"),
    camada(61, "arms/armour/plate/{t}", "metal"),
    camada(70, "arms/hands/gloves/{t}", "metal"),
  ],

  "pernas-calca": [camada(20, "legs/pants/{t}", "tecido-escuro")],
  "pernas-saia": [camada(20, "legs/skirts/plain/{t}", "tecido")],
  "pernas-grevas": [camada(20, "legs/armour/plate/{t}", "metal")],

  "pes-botas": [camada(25, "feet/boots/fold/{t}", "couro")],
  "pes-placas": [camada(15, "feet/armour/plate/{t}", "metal")],

  "capa-lisa": [camada(85, "cape/solid/fg", "tecido"), camada(5, "cape/solid/bg", "tecido")],
  "capa-rasgada": [camada(85, "cape/tattered/fg", "tecido"), camada(5, "cape/tattered/bg", "tecido")],

  "arma-arco": [
    arma(140, { andar: "weapon/ranged/bow/normal/walk/foreground.png", credito: "weapon/ranged/bow/normal/walk/foreground/walk.png", golpes: { disparo: ["weapon/ranged/bow/normal/universal/shoot/foreground.png", "weapon/ranged/bow/normal/universal/foreground/shoot.png"], queda: ["weapon/ranged/bow/normal/universal/hurt/foreground.png", "weapon/ranged/bow/normal/universal/foreground/hurt.png"] } }),
    arma(4, { andar: "weapon/ranged/bow/normal/walk/background.png", credito: "weapon/ranged/bow/normal/walk/background/walk.png", golpes: { disparo: ["weapon/ranged/bow/normal/universal/shoot/background.png", "weapon/ranged/bow/normal/universal/background/shoot.png"] } }),
  ],
  escudo: [
    camada(111, "shield/heater/revised/paint/fg", "tecido"),
    camada(115, "shield/heater/revised/trim/fg", "metal"),
    camada(3, "shield/heater/revised/paint/bg", "tecido"),
    camada(6, "shield/heater/revised/trim/bg", "metal"),
  ],
};

/**
 * Inimigos montados inteiros aqui, porque a aparência deles não muda. `cor` troca a paleta da pele.
 * `pele` pinta a pele de uma cor qualquer; `enfeite` é uma cabeça,
 * asa ou cauda de `bestas.ts` presa ao corpo; `arma` é uma do arsenal, posta na mão. `porte` aumenta o corpo todo.
 * Os que não têm forma de gente estão inteiros em `bestas.ts`.
 */
const SOMBRA = { pasta: "shadow/adult" };
const homem = (cor = {}) => ({ pasta: "body/bodies/male", ...cor });
const mulher = (cor = {}) => ({ pasta: "body/bodies/female", ...cor });
const cabeca = (qual, cor = {}) => ({ pasta: `head/heads/${qual}`, ...cor });
const couro = (tecido, c = "male") => ({ pasta: `torso/armour/leather/${c}`, tecido });
const calca = (tecido, c = "male") => ({ pasta: `legs/pants/${c}`, tecido });
const saia = (tecido, c = "male") => ({ pasta: `legs/skirts/plain/${c}`, tecido });
const camisa = (tecido, c = "male") => ({ pasta: `torso/clothes/longsleeve/longsleeve2/${c}`, tecido });
const botas = (tecido, c = "male") => ({ pasta: `feet/boots/fold/${c}`, tecido, base: "brown" });
const capa = (tecido, jeito = "solid") => [{ pasta: `cape/${jeito}/bg`, tecido }, { pasta: `cape/${jeito}/fg`, tecido }];
const chifres = (jeito, pinta) => [{ pasta: `head/horns/${jeito}/adult/bg`, pinta, opcional: true }, { pasta: `head/horns/${jeito}/adult/fg`, pinta }];
/** A arma passa por trás e pela frente do corpo. */
const armado = (arma) => [{ arma, lado: "tras" }, { arma, lado: "frente" }];
const enfeite = (nome, extra = {}) => ({ enfeite: nome, ...extra });
/** Asa e cauda ficam atrás de quem está de frente, e na frente de quem está de costas. */
const nasCostas = (nome, extra = {}) => [{ enfeite: nome, quando: "tras", ...extra }, { enfeite: nome, quando: "frente", ...extra }];

const NO_VERDE = { cor: "zombie_green" };
const CINZA = { pele: "#8d92a4" };

export const BICHOS = {
  javali: [SOMBRA, homem({ cor: "fur_brown" }), saia("maroon"), cabeca("wartotaur/adult")],
  draugr: (() => {
    const [t, f] = armado("ulfberht");
    const [cf, cb] = capa("slate", "tattered");
    return [SOMBRA, t, cf, { pasta: "body/bodies/skeleton" }, saia("slate"), couro("charcoal"), cb, cabeca("skeleton/adult"), { pasta: "hat/helmet/barbarian_viking/adult" }, f];
  })(),
};

/** Monta de trás para a frente: costas, corpo, roupa, capa, cabeça, chapéu, arma. */
function montar({ costas, capa: pano, corpo, roupa = [], cabeca: rosto = [], arma, porte }) {
  const [atras, naFrente] = pano ?? [];
  const [armaAtras, armaNaFrente] = arma ? armado(arma) : [];
  const camadas = [SOMBRA, armaAtras, costas?.[0], atras, corpo, ...roupa, naFrente, ...rosto, costas?.[1], armaNaFrente].filter(Boolean);
  return porte ? { porte, camadas } : camadas;
}

Object.assign(BICHOS, {
  // Moinho
  espantalho: montar({ corpo: homem({ pele: "#d8b060" }), roupa: [calca("brown"), camisa("maroon"), { pasta: "torso/aprons/suspenders/male", tecido: "navy" }], cabeca: [enfeite("abobora")], arma: "segadeira-do-espantalho" }),

  // Salteadores
  goblin: montar({ corpo: homem({ cor: "green" }), roupa: [calca("brown"), couro("leather")], cabeca: [cabeca("goblin/adult"), { pasta: "hat/pirate/kerchief/adult", tecido: "red", base: "brown" }], arma: "espada-do-salteador" }),
  orc: montar({ porte: 1.15, corpo: homem({ cor: "dark_green" }), roupa: [calca("charcoal"), { pasta: "shoulders/pauldrons/male", tecido: "maroon" }, { pasta: "torso/waist/belt_leather/male", opcional: true }], cabeca: [cabeca("orc/male", { cor: "dark_green", base: "green" }), { pasta: "hat/helmet/barbarian/adult" }], arma: "machado-do-saqueador" }),

  // Cemitério
  esqueleto: montar({ corpo: { pasta: "body/bodies/skeleton" }, roupa: [saia("maroon")], cabeca: [cabeca("skeleton/adult")], arma: "lamina-enferrujada" }),
  zumbi: montar({ corpo: homem(NO_VERDE), roupa: [calca("bluegray"), { pasta: "torso/aprons/suspenders/male", tecido: "brown" }], cabeca: [cabeca("human/male_gaunt", NO_VERDE)] }),
  coveiro: montar({ porte: 1.3, capa: capa("black", "tattered"), corpo: homem({ cor: "zombie" }), roupa: [calca("charcoal"), camisa("gray"), botas("charcoal")], cabeca: [cabeca("frankenstein/adult"), { pasta: "hat/pirate/cavalier/adult", tecido: "black", base: "brown" }], arma: "marreta-do-coveiro" }),

  // Micenas
  hoplita: montar({ corpo: homem({ pele: "#b98a5a" }), roupa: [{ pasta: "legs/skirts/legion/male", tecido: "red" }, { pasta: "torso/armour/legion/male", metal: "bronze" }, { pasta: "feet/sandals/male" }], cabeca: [cabeca("skeleton/adult"), { pasta: "hat/helmet/barbuta/male", metal: "bronze" }, { pasta: "hat/accessory/plumage_centurion/adult", tecido: "red", base: "brown" }], arma: "sarissa" }),
  medusa: montar({ porte: 1.3, corpo: mulher({ cor: "pale_green" }), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "forest" }, { pasta: "torso/armour/leather/female", tecido: "yellow" }], cabeca: [cabeca("human/female", { cor: "pale_green" }), enfeite("cobras")], arma: "caduceu" }),

  // Mansão
  criado: montar({ corpo: homem({ cor: "zombie" }), roupa: [calca("black"), { pasta: "torso/clothes/longsleeve/longsleeve2/male" }, { pasta: "torso/clothes/longsleeve/longsleeve2_cardigan/male", tecido: "black" }, { pasta: "feet/shoes/basic/male" }], cabeca: [cabeca("human/male", { cor: "zombie" }), { pasta: "hair/parted3/adult", cabelo: "black", opcional: true }, enfeite("mascara")], arma: "agulha-da-viuva" }),
  gargula: montar({ porte: 1.15, costas: nasCostas("asas-de-couro", { cor: "#6a6e82" }), corpo: homem(CINZA), roupa: [saia("slate")], cabeca: [enfeite("gargula")] }),
  vampiro: montar({ porte: 1.25, costas: nasCostas("asas-de-couro", { cor: "#7a1c34" }), capa: capa("maroon"), corpo: homem({ cor: "lavender" }), roupa: [calca("black"), { pasta: "torso/clothes/longsleeve/longsleeve2/male" }, { pasta: "torso/clothes/longsleeve/longsleeve2_cardigan/male", tecido: "maroon" }, botas("black")], cabeca: [cabeca("vampire/adult")], arma: "espada-longa-de-vesper" }),

  // Salão do jarl
  troll: montar({ porte: 1.5, corpo: homem({ pele: "#6f9a72" }), roupa: [saia("leather")], cabeca: [cabeca("troll/adult")], arma: "clava-do-troll" }),
  jarl: montar({ porte: 1.4, capa: capa("navy", "tattered"), corpo: { pasta: "body/bodies/skeleton" }, roupa: [{ pasta: "legs/armour/plate/male", metal: "iron" }, { pasta: "torso/armour/plate/male", metal: "iron" }, { pasta: "shoulders/bauldron/male", tecido: "navy" }], cabeca: [cabeca("skeleton/adult"), { pasta: "beards/beard/winter/male", cabelo: "white", opcional: true }, { pasta: "hat/helmet/spangenhelm_viking/adult", metal: "gold" }], arma: "machado-de-batalha-nordico" }),

  // Pântano
  bruxa: montar({ porte: 1.3, capa: capa("purple", "tattered"), corpo: mulher({ cor: "pale_green" }), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "purple" }, camisa("charcoal", "female")], cabeca: [cabeca("human/female_elderly", { cor: "pale_green" }), { pasta: "hair/long_messy/adult", cabelo: "white", opcional: true }, { pasta: "hat/magic/celestial_moon/adult", tecido: "purple" }], arma: "bastao-da-bruxa" }),

  // Labirinto
  minotauro: montar({ porte: 1.65, corpo: homem({ pele: "#8a5238" }), roupa: [saia("maroon"), { pasta: "shoulders/legion/male", metal: "bronze" }, { pasta: "torso/waist/belt_leather/male", opcional: true }], cabeca: [enfeite("touro")], arma: "labrys" }),

  // Bambuzal
  kitsune: montar({ costas: nasCostas("caudas"), corpo: mulher(), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "red" }, { pasta: "torso/clothes/longsleeve/longsleeve2_vneck/female", tecido: "white" }, { pasta: "torso/waist/obi/thin", tecido: "orange", opcional: true }], cabeca: [enfeite("raposa")] }),
  tengu: montar({ costas: nasCostas("asas", { cor: "#3a3450" }), corpo: homem({ pele: "#c8483a" }), roupa: [calca("charcoal"), { pasta: "torso/clothes/longsleeve/longsleeve2_vneck/male", tecido: "yellow" }, { pasta: "torso/waist/obi/male", tecido: "purple", opcional: true }], cabeca: [enfeite("tengu")], arma: "katana-do-pinheiro" }),
  oni: montar({ porte: 1.35, corpo: homem({ pele: "#d04a3e" }), roupa: [saia("orange")], cabeca: [cabeca("orc/male", { pele: "#d04a3e", base: "green" }), { pasta: "hair/long_messy/adult", cabelo: "black", opcional: true }, ...chifres("backwards", "#f0e2c0")], arma: "kanabo" }),
  shuten: montar({ porte: 1.7, capa: capa("purple", "tattered"), corpo: homem({ pele: "#b8283c" }), roupa: [calca("purple"), { pasta: "torso/waist/obi/male", tecido: "yellow", opcional: true }, { pasta: "shoulders/mantal/male", tecido: "charcoal" }], cabeca: [cabeca("orc/male", { pele: "#b8283c", base: "green" }), { pasta: "hair/long_messy/adult", cabelo: "white", opcional: true }, ...chifres("backwards", "#e6ad3c"), enfeite("coroa")], arma: "nodachi-do-oni" }),

  // Deserto
  mumia: montar({ corpo: homem({ pele: "#d8c8a0" }), roupa: [{ pasta: "legs/leggings/male", tecido: "tan" }, camisa("tan"), { pasta: "torso/waist/obi/male", tecido: "yellow", opcional: true }], cabeca: [cabeca("human/male_gaunt", { pele: "#d8c8a0" }), { pasta: "hat/cloth/hijab/male", tecido: "tan" }] }),
  anubita: montar({ porte: 1.15, corpo: homem({ pele: "#4a3e54" }), roupa: [{ pasta: "legs/skirts/legion/male", tecido: "yellow" }, { pasta: "torso/armour/legion/male", metal: "gold" }], cabeca: [enfeite("chacal")], arma: "cetro-de-uas" }),
  farao: montar({ porte: 1.4, capa: capa("blue"), corpo: homem({ pele: "#b98a5a" }), roupa: [saia("white"), { pasta: "torso/armour/legion/male", metal: "gold" }, { pasta: "shoulders/mantal/male", tecido: "blue" }, { pasta: "feet/sandals/male" }], cabeca: [enfeite("nemes")], arma: "baculo-do-sol" }),

  // Observatório
  automato: montar({ porte: 1.35, corpo: homem({ pele: "#c08a4a" }), roupa: [{ pasta: "legs/armour/plate/male", metal: "bronze" }, { pasta: "torso/armour/plate/male", metal: "bronze" }, { pasta: "arms/armour/plate/male", metal: "bronze" }, { pasta: "arms/hands/gloves/male", metal: "brass" }, { pasta: "shoulders/bauldron/male", tecido: "navy" }, { pasta: "feet/armour/plate/male", metal: "brass" }], cabeca: [{ pasta: "hat/helmet/sugarloaf/male", metal: "bronze" }, enfeite("engrenagem")] }),
  urania: montar({ porte: 1.35, capa: capa("navy"), corpo: mulher({ cor: "lavender" }), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "navy" }, { pasta: "torso/clothes/longsleeve/longsleeve2_vneck/female", tecido: "purple" }, { pasta: "torso/waist/obi/thin", tecido: "yellow" }], cabeca: [cabeca("human/female", { cor: "lavender" }), { pasta: "hair/princess/adult/fg", cabelo: "white", opcional: true }, enfeite("constelacao")], arma: "astrolabio-de-urania" }),

  // Avalon
  driade: montar({ corpo: mulher({ pele: "#9ac46a" }), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "forest" }, { pasta: "torso/armour/leather/female", tecido: "green" }], cabeca: [cabeca("human/female", { pele: "#9ac46a" }), { pasta: "hair/princess/adult/fg", cabelo: "red", opcional: true }, enfeite("galhada")], arma: "ramo-de-visco" }),
  "cavaleiro-verde": montar({ porte: 1.45, capa: capa("forest", "tattered"), corpo: homem(), roupa: [{ pasta: "legs/armour/plate/male", pinta: "#4f9a56" }, { pasta: "torso/armour/plate/male", pinta: "#4f9a56" }, { pasta: "arms/armour/plate/male", pinta: "#3f7f46" }, { pasta: "arms/hands/gloves/male", pinta: "#3f7f46" }, { pasta: "feet/armour/plate/male", pinta: "#3f7f46" }], cabeca: [{ pasta: "hat/helmet/greathelm/male", pinta: "#4f9a56" }, enfeite("galhada")], arma: "leviata-de-gelo" }),

  // Selva
  jaguar: montar({ corpo: homem({ cor: "bronze" }), roupa: [saia("orange"), couro("yellow"), { pasta: "feet/sandals/male" }], cabeca: [enfeite("onca")], arma: "macuahuitl" }),
  camazotz: montar({ porte: 1.6, costas: nasCostas("asas-de-couro", { cor: "#5a2438" }), corpo: homem({ pele: "#5a3a4a" }), roupa: [{ pasta: "legs/skirts/legion/male", tecido: "red" }, { pasta: "shoulders/legion/male", metal: "gold" }], cabeca: [enfeite("morcego-rei")], arma: "tecpatl" }),

  // Terra dos gigantes
  yeti: montar({ porte: 1.5, corpo: homem({ pele: "#dce8f4" }), roupa: [{ pasta: "shoulders/mantal/male", tecido: "white" }], cabeca: [enfeite("yeti")] }),
  valquiria: montar({ costas: nasCostas("asas"), corpo: mulher(), roupa: [{ pasta: "legs/skirts/plain/thin", tecido: "blue" }, { pasta: "torso/armour/plate/female", metal: "silver" }, { pasta: "feet/armour/plate/thin", metal: "gold" }], cabeca: [cabeca("human/female"), { pasta: "hair/braid/adult/fg", cabelo: "gold", opcional: true }, { pasta: "hat/helmet/nasal/adult", metal: "gold" }], arma: "gungnir" }),
  gigante: montar({ porte: 2, capa: capa("bluegray", "tattered"), corpo: homem({ pele: "#7fa8d0" }), roupa: [calca("navy"), { pasta: "shoulders/mantal/male", tecido: "white" }, botas("white")], cabeca: [cabeca("human/male", { pele: "#7fa8d0" }), { pasta: "beards/beard/winter/male", cabelo: "white" }, { pasta: "hat/helmet/barbarian_viking/adult", metal: "silver" }], arma: "martelo-runico" }),

  // Vulcão
  diabrete: montar({ costas: nasCostas("asas-de-couro", { cor: "#8a2434" }), corpo: homem({ pele: "#b83a3a" }), roupa: [saia("black")], cabeca: [cabeca("goblin/adult", { pele: "#b83a3a", base: "green" }), { pasta: "head/horns/curled/adult", pinta: "#f0e2c0" }], arma: "tridente-do-gladiador" }),

  // Costa
  pirata: montar({ corpo: homem({ pele: "#7fb0a0" }), roupa: [calca("navy"), { pasta: "torso/clothes/longsleeve/longsleeve2/male" }, { pasta: "torso/aprons/suspenders/male", tecido: "maroon" }], cabeca: [cabeca("human/male_gaunt", { pele: "#7fb0a0" }), { pasta: "hat/cloth/bandana/adult", tecido: "red" }], arma: "sabre-do-contrabandista" }),
  holandes: montar({ porte: 1.35, capa: capa("navy", "tattered"), corpo: { pasta: "body/bodies/skeleton" }, roupa: [calca("charcoal"), camisa("teal"), { pasta: "torso/clothes/longsleeve/longsleeve2_cardigan/male", tecido: "navy" }, botas("black")], cabeca: [cabeca("skeleton/adult"), { pasta: "beards/beard/winter/male", cabelo: "white", opcional: true }, { pasta: "hat/pirate/bicorne/athwart/captain/adult", tecido: "navy", base: "brown" }, { pasta: "hat/pirate/bicorne/athwart/captain/skull/adult" }], arma: "sabre-do-capitao" }),
});
