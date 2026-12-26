import { arco, disco, estrela, Gravura, juntas, menos, poligono, posta, traco } from "./gravura.ts";

/** Os desenhos dos botões da tela: sem fundo e sem moldura, para se lerem de relance. */
export type IconeDeMenu = "personagem" | "mochila" | "habilidades" | "mapa" | "diario" | "conversa" | "opcoes" | "sacola" | "prosa" | "pedido" | "pronto" | "moedas";
export const LADO_DO_MENU = 24;
const [OURO, COURO, PAPEL, TINTA] = ["#e6ac45", "#a8683a", "#f0dcb0", "#4a2c3a"];

const DESENHOS: Readonly<Record<IconeDeMenu, (g: Gravura) => void>> = {
  personagem(g) {
    g.forma(poligono([3, 23], [5, 16], [9, 14], [15, 14], [19, 16], [21, 23]), "#4f7fc8", { relevo: 3 });
    g.forma(disco(12, 8.6, 5, 5.6), "#e6b088", { relevo: 3 }).forma(menos(disco(12, 7.6, 6, 6), poligono([7.4, 8], [16.6, 8], [17, 16], [7, 16])), "#7a4426", { relevo: 2 });
    g.forma(poligono([10, 14], [14, 14], [12, 18]), OURO, { contorno: null });
  },
  mochila(g) {
    g.forma(menos(arco(12, 7, 4.4, -100, 100, 1.2), disco(12, 9, 2.6)), "#7a4426");
    g.forma(poligono([4, 8], [20, 8], [21.6, 21], [2.4, 21]), COURO, { relevo: 4 }).forma(poligono([3.4, 7], [20.6, 7], [19, 14.4], [5, 14.4]), "#c98148", { relevo: 3 });
    g.forma(poligono([10, 12], [14, 12], [14, 17], [10, 17]), OURO, { lustro: true });
  },
  habilidades(g) {
    g.brilho(12, 12, 11, "#8fd4ff", 0.6);
    for (const a of [0, 60, 120]) g.forma(posta(traco([[0, -10], [0, 10]], 1), 12, 12, a), "#dff4ff", { aceso: true });
    for (const a of [0, 60, 120, 180, 240, 300]) g.forma(posta(traco([[-3, -8.6], [0, -5.6], [3, -8.6]], 0.7), 12, 12, a), "#8fd4ff", { aceso: true, contorno: null });
    g.forma(disco(12, 12, 2.6), "#ffffff", { aceso: true, contorno: null });
  },
  mapa(g) {
    g.forma(poligono([2, 5], [8.6, 3], [15.4, 5.4], [22, 3.4], [22, 19], [15.4, 21], [8.6, 18.6], [2, 20.6]), PAPEL, { relevo: 2 });
    for (const [x, a, b] of [[8.6, 4, 18], [15.4, 6, 20]] as const) g.forma(traco([[x, a], [x, b]], 0.45), "#b08a5a", { contorno: null });
    g.forma(traco([[4.4, 16], [8, 13], [12, 14.6], [15, 10]], 0.7), "#5a8fb0", { contorno: null });
    for (const s of [45, -45]) g.forma(posta(traco([[-2.6, 0], [2.6, 0]], 0.8), 18, 9, s), "#d0402e", { contorno: null });
  },
  diario(g) {
    g.forma(poligono([4, 2.6], [19, 2.6], [20.4, 4], [20.4, 21.4], [4, 21.4]), "#8a2f3c", { relevo: 3 }).forma(poligono([6, 18.6], [20, 18.6], [20, 20.8], [6, 20.8]), PAPEL, { relevo: 1 });
    g.forma(traco([[6.4, 4], [6.4, 18]], 0.6), "#5a1a2a", { contorno: null }).forma(estrela(13.4, 10.6, 4.8, 2, 5), OURO, { lustro: true });
  },
  conversa(g) {
    g.forma(juntas(disco(12, 10, 10, 7.4), poligono([5, 14], [11, 16], [4.4, 22])), "#f4ead2", { relevo: 3 });
    for (const x of [7.6, 12, 16.4]) g.forma(disco(x, 10, 1.4), TINTA, { contorno: null });
  },
  opcoes(g) {
    g.forma(menos(juntas(disco(12, 12, 7.4), ...[0, 45, 90, 135].map((a) => posta(poligono([-2, -10.6], [2, -10.6], [2.6, 10.6], [-2.6, 10.6]), 12, 12, a))), disco(12, 12, 3)), "#a9b2c8", { relevo: 3, lustro: true });
  },
  sacola(g) {
    g.forma(poligono([7, 8], [17, 8], [21, 17], [18, 22], [6, 22], [3, 17]), COURO, { relevo: 5 }).forma(poligono([7, 3], [17, 3], [15, 8], [9, 8]), "#c98148", { relevo: 2 });
    g.forma(traco([[8, 8], [16, 8]], 1), OURO).forma(disco(12, 15.4, 3.2), OURO, { lustro: true });
  },
  prosa(g) {
    DESENHOS.conversa(g);
  },
  pedido(g) {
    g.forma(poligono([10, 2], [14.6, 2], [13.6, 14.6], [10.8, 14.6]), "#ffd24a", { relevo: 2, lustro: true }).forma(disco(12.2, 19, 2.6), "#ffd24a", { lustro: true });
  },
  pronto(g) {
    g.forma(traco([[4, 13], [10, 19], [20.6, 5]], 2.2, 1.6), "#8fe388", { lustro: true });
  },
  moedas(g) {
    for (const [x, y] of [[8, 17], [15.6, 17.6], [12, 10]] as const) g.forma(disco(x, y, 5.6, 5), OURO, { relevo: 3, lustro: true }).forma(menos(disco(x, y, 3.4, 3), disco(x, y, 2.3, 2)), "#8a5a20", { contorno: null });
  },
};

const prontos = new Map<IconeDeMenu, Gravura>();
export function gravarMenu(nome: IconeDeMenu): Gravura {
  let pronto = prontos.get(nome);
  if (!pronto) {
    pronto = new Gravura(LADO_DO_MENU);
    DESENHOS[nome](pronto);
    prontos.set(nome, pronto);
  }
  return pronto;
}
