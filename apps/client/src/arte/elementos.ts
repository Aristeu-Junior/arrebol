import type { Classe, Elemento, NomeDeBencao } from "@arrebol/shared";

/** Cor de cada elemento em números, brilhos e ícones. */
export const COR_DO_ELEMENTO: Readonly<Record<Elemento, number>> = {
  fisico: 0xffeccf, fogo: 0xff8a3c, gelo: 0x7fd4ff, raio: 0xffe45e, natureza: 0x9be86a, sombra: 0xb98aff, luz: 0xfff3a8,
};
export const NOME_DO_ELEMENTO: Readonly<Record<Elemento, string>> = {
  fisico: "Físico", fogo: "Fogo", gelo: "Gelo", raio: "Raio", natureza: "Natureza", sombra: "Sombra", luz: "Luz",
};
export const emTexto = (cor: number) => `#${cor.toString(16).padStart(6, "0")}`;

/** Cor de cada bênção no chão, no texto e no ícone. */
export const COR_DA_BENCAO: Readonly<Record<NomeDeBencao, number>> = {
  muralha: 0x8fb4ff, coragem: 0xffb347, veneno: 0x9be86a, sede: 0xff5a6e, olho: 0xffe45e, marcha: 0x7fe0d0, balada: 0xf59ae0, furia: 0xff4a2e,
  abrigo: 0x8fb4ff, juramento: 0xffa05a, oculto: 0x9a7ae0, aurora: 0x8ff0c8,
  sumido: 0xa9c8ff, pedra: 0xb9b4a6, alimentado: 0x8fe388, afiada: 0xdfe8ff,
};
/** Cor de cada classe nos menus e no mapa. */
export const COR_DA_CLASSE: Readonly<Record<Classe, string>> = {
  guardiao: "#ff9a7a", lamina: "#c79aff", cacador: "#9be86a", mago: "#7fc4ff", sacerdote: "#fff3a8", bardo: "#f59ae0",
};
