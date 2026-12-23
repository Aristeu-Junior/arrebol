import type { Elemento } from "@arrebol/shared";

/** Cor de cada elemento em números, brilhos e ícones. */
export const COR_DO_ELEMENTO: Readonly<Record<Elemento, number>> = {
  fisico: 0xffeccf, fogo: 0xff8a3c, gelo: 0x7fd4ff, raio: 0xffe45e, natureza: 0x9be86a, sombra: 0xb98aff, luz: 0xfff3a8,
};
export const NOME_DO_ELEMENTO: Readonly<Record<Elemento, string>> = {
  fisico: "Físico", fogo: "Fogo", gelo: "Gelo", raio: "Raio", natureza: "Natureza", sombra: "Sombra", luz: "Luz",
};
export const emTexto = (cor: number) => `#${cor.toString(16).padStart(6, "0")}`;
