import type { Animacao, Aparencia } from "@arrebol/shared";

export type Material = "pele" | "tecido" | "cabelo" | "metal" | "couro" | "tecido-escuro";

/** Capacetes e capuzes que cobrem a cabeça toda: o cabelo não pode vazar por cima. */
const COBRE_O_CABELO: ReadonlySet<string> = new Set(["capuz", "elmo", "elmo-fechado", "elmo-de-chifres", "elmo-alado"]);
const COBRE_A_ORELHA: ReadonlySet<string> = new Set(["capuz", "elmo", "elmo-fechado", "elmo-alado"]);

/** Lista as peças que formam o personagem. A ordem de desenho vem da altura de cada camada. */
export function pecasDe(a: Aparencia): string[] {
  const pecas = ["sombra", "corpo"];
  if (a.raca === "orc") pecas.push("cabeca-orc");
  else if (a.raca === "goblin") pecas.push("cabeca-goblin");
  else if (a.raca === "draconico") pecas.push("cabeca-draconica", "cauda");
  else pecas.push("cabeca-humana");
  if (a.raca === "elfo" && !COBRE_A_ORELHA.has(a.cabeca)) pecas.push("orelhas-de-elfo");
  if (a.cabelo !== "nada" && !COBRE_O_CABELO.has(a.cabeca)) pecas.push(`cabelo-${a.cabelo}`);
  if (a.barba !== "nada" && a.cabeca !== "elmo-fechado") pecas.push(`barba-${a.barba}`);
  if (a.cabeca !== "nada") pecas.push(`cabeca-${a.cabeca}`);
  pecas.push(`tronco-${a.tronco}`, `pernas-${a.pernas}`);
  if (a.pes !== "nada") pecas.push(`pes-${a.pes}`);
  if (a.capa !== "nada") pecas.push(`capa-${a.capa}`);
  if (a.ombros !== "nada") pecas.push(`ombros-${a.ombros}`);
  if (a.arma !== "nada") pecas.push(`arma-${a.arma}`);
  if (a.escudo !== "nada") pecas.push("escudo");
  return pecas;
}

/** Armas que se movem de um jeito só, qualquer que seja a habilidade: lança espeta, rapieira corta. */
const JEITO_DA_ARMA: Partial<Record<Aparencia["arma"], Animacao>> = { lanca: "estocada", baculo: "estocada", besta: "estocada", estilingue: "estocada", rapieira: "corte" };
export const movimentoDaArma = (arma: Aparencia["arma"], animacao: Animacao): Animacao => JEITO_DA_ARMA[arma] ?? animacao;

/** Cor de cada material nesta aparência: nome da paleta e nome da cor dentro dela. */
export function corDoMaterial(material: Material, a: Aparencia): readonly [paleta: "pele" | "tecido" | "cabelo" | "metal", cor: string] {
  switch (material) {
    case "pele":
      return ["pele", a.pele];
    case "cabelo":
      return ["cabelo", a.corDoCabelo];
    case "tecido":
      return ["tecido", a.corDoTecido];
    case "tecido-escuro":
      return ["tecido", a.corDoTecido === "black" ? "brown" : "charcoal"];
    case "couro":
      return ["tecido", "leather"];
    case "metal":
      return ["metal", "steel"];
  }
}

/** Monta a tabela de troca de cores, da paleta original para a escolhida. */
export function tabelaDeCores(de: readonly string[], para: readonly string[]): Map<number, number> {
  const numero = (cor: string) => Number.parseInt(cor.slice(1), 16);
  return new Map(de.map((cor, i) => [numero(cor), numero(para[i] ?? cor)]));
}

/** Troca as cores no lugar. A tolerância de 1 cobre arredondamentos dos arquivos originais. */
export function recolorir(dados: Uint8ClampedArray, tabela: ReadonlyMap<number, number>) {
  const memoria = new Map<number, number>();
  for (let i = 0; i < dados.length; i += 4) {
    if (dados[i + 3] === 0) continue;
    const [r, g, b] = [dados[i] ?? 0, dados[i + 1] ?? 0, dados[i + 2] ?? 0];
    const cor = (r << 16) | (g << 8) | b;
    let nova = memoria.get(cor);
    if (nova === undefined) {
      nova = cor;
      for (const [origem, destino] of tabela) {
        const perto =
          Math.abs((origem >> 16) - r) <= 1 && Math.abs(((origem >> 8) & 255) - g) <= 1 && Math.abs((origem & 255) - b) <= 1;
        if (perto) {
          nova = destino;
          break;
        }
      }
      memoria.set(cor, nova);
    }
    dados[i] = nova >> 16;
    dados[i + 1] = (nova >> 8) & 255;
    dados[i + 2] = nova & 255;
  }
}
