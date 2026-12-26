/** O chão, a mata e o céu de cada parte do mundo. A ordem é a das folhas em `arte/gerado/chao`. */
export const BIOMAS = ["outono", "verao", "primavera", "neve", "areia", "brejo", "bruma", "selva", "cinza", "crepusculo", "lunar"] as const;
export type Bioma = (typeof BIOMAS)[number];

/** A cor que o céu põe sobre tudo. O outono é o entardecer que dá nome ao jogo. */
export const CEU: Readonly<Record<Bioma, number>> = {
  outono: 0xc398b8, verao: 0xd0b4b4, primavera: 0xd8b0c0, neve: 0xa8b4dc, areia: 0xe4b494, brejo: 0x8fa890, bruma: 0x8482b0, selva: 0xa4b49c, cinza: 0xb88078, crepusculo: 0x8a78b0, lunar: 0x9088cc,
};
