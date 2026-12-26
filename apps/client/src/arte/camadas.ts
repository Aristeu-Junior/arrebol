import { type Animacao, type Aparencia, lerMostra, type Lugar, type Molde, type Raridade, TIPOS_DE_ARMA } from "@arrebol/shared";
import { type Adorno, lerAdorno } from "./adornos.ts";
import { lerEstampa, type PedidoDeEstampa } from "./estampas.ts";

export type Material = "pele" | "tecido" | "cabelo" | "metal" | "couro" | "tecido-escuro";

/** Capacetes e capuzes que cobrem a cabeça toda: o cabelo não pode vazar por cima. */
const COBRE_O_CABELO: ReadonlySet<string> = new Set([
  "capuz", "elmo", "elmo-fechado", "elmo-de-chifres", "elmo-alado", "saco", "coifa", "barbuta", "maximo", "focinho", "pao-de-acucar", "fechado", "dragao", "turbante", "turbante-real", "gorro", "barbaro", "crista", "centuriao", "spangen", "pontudo",
]);
const COBRE_A_ORELHA: ReadonlySet<string> = new Set(["capuz", "elmo", "elmo-fechado", "elmo-alado", "saco", "coifa", "barbuta", "maximo", "focinho", "pao-de-acucar", "fechado", "dragao", "turbante", "turbante-real"]);
const COBRE_A_BARBA: ReadonlySet<string> = new Set(["elmo-fechado", "saco", "focinho", "pao-de-acucar", "fechado", "dragao"]);

/** Uma peça do corpo e, nas que foram achadas, as cores próprias dela. */
export interface Peca {
  nome: string;
  metal?: string;
  tecido?: string;
  /** O couro também muda de cor: só nas botas. */
  tinge?: true;
  /** A cor do couro, quando não é a comum. */
  couro?: string;
  estampas?: readonly PedidoDeEstampa[];
}

/** Separa "couro:charcoal+onca:preto+pele" no que cada coisa é. */
export const enfeitesDe = (desenho: string) => (desenho.split(" ")[3] ?? "").split("+").filter(Boolean);

/** O que está vestido, por lugar. */
const vestidas = (veste: string) => new Map<Lugar, { molde: Molde; raridade: Raridade }>(lerMostra(veste).map((v) => [v.molde.lugar, v]));

/** Lista as peças que formam o personagem. A ordem de desenho vem da altura de cada camada. */
export function pecasDe(a: Aparencia): Peca[] {
  const veste = vestidas(a.veste);
  const pecas: Peca[] = [{ nome: "sombra" }, { nome: "corpo" }];
  const por = (...nomes: string[]) => void pecas.push(...nomes.map((nome) => ({ nome })));
  /** A peça achada nesse lugar, já em nomes do acervo; ou o que a pessoa escolheu. */
  const doMolde = (lugar: Lugar, grupos: readonly string[]): Peca[] | null => {
    const desenho = veste.get(lugar)?.molde.desenho.split(" ");
    if (!desenho) return null;
    const [folhas = "", metal, tecido] = desenho;
    const pedidos = enfeitesDe(veste.get(lugar)?.molde.desenho ?? "");
    const estampas = pedidos.flatMap((p) => lerEstampa(p) ?? []);
    const couro = pedidos.find((p) => p.startsWith("couro:"))?.slice(6);
    return folhas.split("+").map((folha, i) => ({
      nome: `${grupos[i] ?? "extra"}-${folha}`,
      metal,
      tecido,
      ...(lugar === "botas" ? { tinge: true as const } : {}),
      ...(couro ? { couro } : {}),
      ...(estampas.length ? { estampas } : {}),
    }));
  };
  const cabeca = veste.get("elmo")?.molde.desenho.split(" ")[0] ?? a.cabeca;

  if (a.raca === "orc") por("cabeca-orc");
  else if (a.raca === "goblin") por("cabeca-goblin");
  else if (a.raca === "draconico") por("cabeca-draconica", "cauda");
  else por("cabeca-humana");
  if (a.raca === "elfo" && !COBRE_A_ORELHA.has(cabeca)) por("orelhas-de-elfo");
  if (a.cabelo !== "nada" && !COBRE_O_CABELO.has(cabeca)) por(`cabelo-${a.cabelo}`);
  if (a.barba !== "nada" && !COBRE_A_BARBA.has(cabeca)) por(`barba-${a.barba}`);
  pecas.push(...(doMolde("elmo", ["cabeca"]) ?? (a.cabeca !== "nada" ? [{ nome: `cabeca-${a.cabeca}` }] : [])));
  pecas.push(...(doMolde("armadura", ["tronco", "pernas"]) ?? [{ nome: `tronco-${a.tronco}` }, { nome: `pernas-${a.pernas}` }]));
  pecas.push(...(doMolde("botas", ["pes"]) ?? (a.pes !== "nada" ? [{ nome: `pes-${a.pes}` }] : [])));
  pecas.push(...(doMolde("capa", ["capa"]) ?? (a.capa !== "nada" ? [{ nome: `capa-${a.capa}` }] : [])));
  pecas.push(...(doMolde("ombros", ["ombros"]) ?? (a.ombros !== "nada" ? [{ nome: `ombros-${a.ombros}` }] : [])));
  // A arma achada é desenhada na hora, em `naMao.ts`.
  if (!veste.has("arma") && a.arma !== "nada") por(`arma-${a.arma}`);
  if (a.escudo !== "nada") por("escudo");
  return pecas;
}

/** Chifres, peles, golas, saiotes: o que as peças achadas prendem ao corpo. `cores` traduz os nomes da paleta. */
export function adornosDe(a: Aparencia, cores: (qual: "metal" | "tecido", nome: string) => string): Adorno[] {
  return [...vestidas(a.veste).values()].flatMap(({ molde }) => adornosDoMolde(molde, cores));
}
export function adornosDoMolde({ tipo, desenho }: Molde, cores: (qual: "metal" | "tecido", nome: string) => string): Adorno[] {
  if (tipo) return [];
  const [, metal = "steel", tecido = "white"] = desenho.split(" ");
  return enfeitesDe(desenho).flatMap((pedido) => lerAdorno(pedido, cores("metal", metal), cores("tecido", tecido)) ?? []);
}

/** A arma achada que está na mão, se houver. */
export const armaNaMao = (a: Aparencia): { molde: Molde; raridade: Raridade } | null => vestidas(a.veste).get("arma") ?? null;

/** Armas que se movem de um jeito só, qualquer que seja a habilidade: lança espeta, rapieira corta. */
const JEITO_DA_ARMA: Partial<Record<Aparencia["arma"], Animacao>> = { lanca: "estocada", baculo: "estocada", besta: "estocada", estilingue: "estocada", rapieira: "corte" };
const JEITO_DA_POSE = { lamina: "corte", haste: "estocada", arco: "disparo", colo: "estocada" } as const satisfies Record<string, Animacao>;
export function movimentoDaArma(a: Aparencia, animacao: Animacao): Animacao {
  const tipo = armaNaMao(a)?.molde.tipo;
  return tipo ? JEITO_DA_POSE[TIPOS_DE_ARMA[tipo].pose] : (JEITO_DA_ARMA[a.arma] ?? animacao);
}

/** Cor de cada material nesta peça: nome da paleta e nome da cor dentro dela. */
export function corDoMaterial(material: Material, a: Aparencia, { metal, tecido, tinge, couro }: Partial<Peca> = {}): readonly [paleta: "pele" | "tecido" | "cabelo" | "metal", cor: string] {
  switch (material) {
    case "pele":
      return ["pele", a.pele];
    case "cabelo":
      return ["cabelo", a.corDoCabelo];
    case "tecido":
      return ["tecido", tecido ?? a.corDoTecido];
    case "tecido-escuro":
      return ["tecido", tecido ? (tecido === "black" ? "charcoal" : "brown") : a.corDoTecido === "black" ? "brown" : "charcoal"];
    case "couro":
      return ["tecido", couro ?? (tinge && tecido ? tecido : "leather")];
    case "metal":
      return ["metal", metal ?? "steel"];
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
