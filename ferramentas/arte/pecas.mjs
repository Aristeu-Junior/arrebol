// Cada peça do personagem: de onde vem, em que altura é desenhada e que material pode mudar de cor.
// {c} vira male/female e {t} vira male/thin, os dois jeitos que o acervo usa para nomear os corpos.
const camada = (z, pasta, material, extra = {}) => ({ z, pasta, material, ...extra });
// As armas têm um arquivo só para andar; o índice de créditos as registra com outro nome.
const arma = (z, { andar, credito }) => ({ z, andar, credito });

export const PECAS = {
  sombra: [camada(0, "shadow/adult")],
  corpo: [camada(10, "body/bodies/{c}", "pele")],

  "cabeca-humana": [camada(100, "head/heads/human/{c}", "pele")],
  "cabeca-orc": [camada(100, "head/heads/orc/{c}", "pele", { base: "green" })],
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

  "arma-espada": [
    arma(140, { andar: "weapon/sword/arming/universal/walk/fg.png", credito: "weapon/sword/arming/universal/fg/walk.png" }),
    arma(9, { andar: "weapon/sword/arming/universal/walk/bg.png", credito: "weapon/sword/arming/universal/bg/walk.png" }),
  ],
  "arma-cimitarra": [
    arma(140, { andar: "weapon/sword/scimitar/walk/scimitar.png", credito: "weapon/sword/scimitar/walk/walk.png" }),
    arma(9, { andar: "weapon/sword/scimitar/walk/behind/scimitar.png", credito: "weapon/sword/scimitar/walk/behind/walk.png" }),
  ],
  "arma-cajado": [
    arma(140, { andar: "weapon/magic/gnarled/universal/walk/foreground.png", credito: "weapon/magic/gnarled/universal/foreground/walk.png" }),
    arma(9, { andar: "weapon/magic/gnarled/universal/walk/background.png", credito: "weapon/magic/gnarled/universal/background/walk.png" }),
  ],
  "arma-arco": [
    arma(140, { andar: "weapon/ranged/bow/normal/walk/foreground.png", credito: "weapon/ranged/bow/normal/walk/foreground/walk.png" }),
    arma(4, { andar: "weapon/ranged/bow/normal/walk/background.png", credito: "weapon/ranged/bow/normal/walk/background/walk.png" }),
  ],
  "arma-maca": [
    arma(140, { andar: "weapon/blunt/mace/walk/mace.png", credito: "weapon/blunt/mace/walk.png" }),
    arma(9, { andar: "weapon/blunt/mace/universal_behind/walk/mace.png", credito: "weapon/blunt/mace/universal_behind/walk.png" }),
  ],
  escudo: [
    camada(111, "shield/heater/revised/paint/fg", "tecido"),
    camada(115, "shield/heater/revised/trim/fg", "metal"),
    camada(3, "shield/heater/revised/paint/bg", "tecido"),
    camada(6, "shield/heater/revised/trim/bg", "metal"),
  ],
};
