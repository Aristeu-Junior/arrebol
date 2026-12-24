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
    camada(60, "torso/armour/leather/{c}", "couro"),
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
 * Os que não têm forma de gente são desenhados por código no jogo.
 */
export const BICHOS = {
  javali: [
    { pasta: "shadow/adult" },
    { pasta: "body/bodies/male", cor: "fur_brown" },
    { pasta: "legs/skirts/plain/male", tecido: "maroon" },
    { pasta: "head/heads/wartotaur/adult" },
  ],
  draugr: [
    { pasta: "shadow/adult" },
    { andar: "weapon/sword/arming/universal/walk/bg.png", corte: "weapon/sword/arming/attack_slash/bg.png", credito: "weapon/sword/arming/universal/bg/walk.png" },
    { pasta: "cape/tattered/bg", tecido: "slate" },
    { pasta: "body/bodies/skeleton" },
    { pasta: "legs/skirts/plain/male", tecido: "slate" },
    { pasta: "torso/armour/leather/male", tecido: "charcoal" },
    { pasta: "cape/tattered/fg", tecido: "slate" },
    { pasta: "head/heads/skeleton/adult" },
    { pasta: "hat/helmet/barbarian_viking/adult" },
    { andar: "weapon/sword/arming/universal/walk/fg.png", corte: "weapon/sword/arming/attack_slash/fg.png", credito: "weapon/sword/arming/universal/fg/walk.png" },
  ],
};
