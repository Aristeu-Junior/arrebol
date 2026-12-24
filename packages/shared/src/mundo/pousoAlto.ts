import { fichaDe } from "../combate/bichos.ts";
import { sorteio } from "../sorteio.ts";
import { ALTURA_DO_PAREDAO, BLOCO, Construtor, type Mapa, Terreno } from "./mapa.ts";
import { type NomeDeObjeto, tipoDe } from "./objetos.ts";
import { BIOMAS } from "./biomas.ts";
import { type Regiao, REGIOES } from "./regioes.ts";

/** O mundo inteiro. O vale é o canto de cima, à esquerda; o resto vem de `regioes.ts`. */
const MUNDO = { largura: 240, altura: 200 } as const;
const LARGURA = 80;
const ALTURA = 60;
/** As estradas que ligam as regiões, em linhas e colunas de blocos. */
const ESTRADAS = { norte: 57, meio: 105, sul: 151, leste: 31 } as const;
/** Onde o rio passa por baixo de uma estrada. */
const PONTES = [31, ESTRADAS.norte, ESTRADAS.meio] as const;
/** Linha em que começa o mar, na costa. */
const PRAIA = 185;
const PAREDAO = 2;
const PE_DO_PAREDAO = PAREDAO + ALTURA_DO_PAREDAO;

/** Coluna do rio em cada linha: desce da cachoeira, faz duas curvas e sai pelo sul. */
function colunaDoRio(linha: number): number {
  if (linha < 12) return 53;
  if (linha < 24) return 53 + Math.round(Math.sin(((linha - 12) / 12) * Math.PI) * 4);
  if (linha < 40) return 53;
  if (linha < 60) return 53 - Math.round((1 - Math.cos(((linha - 40) / 20) * Math.PI)) * 4);
  return 45;
}

/** A praia recorta o mar em ondas e fecha antes do observatório. */
const praiaEm = (coluna: number) => PRAIA + Math.sin(coluna * 0.21) * 1.6 + Math.sin(coluna * 0.09 + 1) * 1.4 + Math.max(0, coluna - 82) ** 1.6 * 0.5;

/** A região de um ponto, em blocos: a que o contém ou, nas estradas entre elas, a mais próxima. Null é o vale. */
function regiaoEm(x: number, y: number): Regiao | null {
  const longe = (r: { x: number; y: number; largura: number; altura: number }) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.largura), Math.max(r.y - y, 0, y - r.y - r.altura));
  let [melhor, menor]: [Regiao | null, number] = [null, longe({ x: 0, y: 0, largura: LARGURA, altura: ALTURA - 2 })];
  for (const r of REGIOES) {
    const d = longe(r);
    if (d < menor) [melhor, menor] = [r, d];
  }
  return melhor;
}

/** Quem já ocupa cada pedaço do mapa. Olha só a vizinhança: são dezenas de milhares de coisas. */
class Ocupados {
  private readonly grade = new Map<number, { x: number; y: number; raio: number }[]>();
  private static readonly LADO = 256;
  private chave = (x: number, y: number) => Math.floor(x / Ocupados.LADO) * 1000 + Math.floor(y / Ocupados.LADO);

  push(o: { x: number; y: number; raio: number }) {
    const chave = this.chave(o.x, o.y);
    const lista = this.grade.get(chave);
    if (lista) lista.push(o);
    else this.grade.set(chave, [o]);
  }

  vago(x: number, y: number, folga: number): boolean {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const o of this.grade.get(this.chave(x + dx * Ocupados.LADO, y + dy * Ocupados.LADO)) ?? []) if (Math.hypot(o.x - x, (o.y - y) * 1.4) <= o.raio + folga) return false;
      }
    }
    return true;
  }
}

let pronto: Mapa | null = null;
/** O mundo é sempre o mesmo: feito uma vez, e dividido por todos que pedem. */
export function criarPousoAlto(): Mapa {
  pronto ??= construirPousoAlto();
  return pronto;
}

/** Faz o mundo do zero. Só os testes precisam disto. */
export function construirPousoAlto(): Mapa {
  const m = new Construtor(MUNDO.largura, MUNDO.altura);
  const acaso = sorteio(1987);
  m.paredao = PAREDAO;

  // Água: o rio, estreito nas pontes, e o açude.
  for (let y = 0; y <= 118; y++) {
    const perto = PONTES.some((p) => Math.abs(y - p - 0.5) < 3) || y < 9;
    const x = colunaDoRio(y);
    m.area(x, y, perto ? 2 : 3, 1, Terreno.Agua);
    m.area(Math.min(x, colunaDoRio(y + 1)), y, Math.abs(x - colunaDoRio(y + 1)) + (perto ? 2 : 3), 1, Terreno.Agua);
  }
  m.mancha(17, 47, 6.2, 4.2, Terreno.Agua);
  m.mancha(21, 49, 4, 3, Terreno.Agua);

  // Trilhas de terra.
  m.mancha(31, 31, 8, 4.6, Terreno.Terra);
  m.trilha([[30, 26], [30, 8]]);
  m.trilha([[38, 31], [51, 31]]);
  m.trilha([[57, 31], [67, 31], [67, 24]]);
  m.trilha([[67, ESTRADAS.leste], [LARGURA, ESTRADAS.leste]]);
  m.trilha([[24, 31], [9, 31], [9, 25]]);
  m.trilha([[31, 35], [31, ESTRADAS.sul]]);
  // As três estradas que cruzam o mundo, e a descida até cada região.
  m.trilha([[31, ESTRADAS.norte], [213, ESTRADAS.norte]]);
  m.trilha([[31, ESTRADAS.meio], [173, ESTRADAS.meio]]);
  m.trilha([[31, ESTRADAS.sul], [216, ESTRADAS.sul]]);
  for (const x of [64, 105, 158, 212]) m.trilha([[x, ESTRADAS.norte], [x, 61]]);
  for (const x of [158, 172]) m.trilha([[x, ESTRADAS.meio - 1], [x, ESTRADAS.meio + 2]]);
  m.trilha([[172, ESTRADAS.meio], [212, ESTRADAS.meio]]);
  for (const r of REGIOES) {
    for (const [cx, cy, rx, ry] of r.terra) m.mancha(r.x + cx, r.y + cy, rx, ry, Terreno.Terra);
    for (const t of r.trilhas) m.trilha(t.map(([x, y]) => [r.x + x, r.y + y] as const));
  }
  for (const r of REGIOES) for (const [cx, cy, rx, ry] of r.agua) m.mancha(r.x + cx, r.y + cy, rx, ry, Terreno.Agua);
  for (let x = 0; x < 92; x++) for (let y = Math.ceil(praiaEm(x)); y <= MUNDO.altura; y++) m.pintar(x, y, Terreno.Agua);

  // O chão de cada região, com a divisa ondulada.
  for (let y = 0; y < MUNDO.altura; y++) {
    for (let x = 0; x < MUNDO.largura; x++) {
      const [dx, dy] = [Math.sin(y * 0.47) * 1.5 + Math.sin(y * 0.19 + x * 0.07) * 1.4, Math.sin(x * 0.41) * 1.4 + Math.sin(x * 0.17 + y * 0.05) * 1.3];
      const r = regiaoEm(x + 0.5 + dx, y + 0.5 + dy);
      m.bioma[y * MUNDO.largura + x] = BIOMAS.indexOf(r?.bioma ?? "outono");
    }
  }
  m.mancha(67, 22, 5, 3.6, Terreno.Terra);
  m.area(27, 6, 7, 3, Terreno.Terra);

  // Vila.
  const px = (blocos: number) => blocos * BLOCO;
  m.por("casa-de-pedra", px(23.5), px(27));
  m.por("casa-de-tijolo", px(35.5), px(26.4));
  m.por("casa-de-madeira", px(40), px(37.4));
  m.por("praca", px(31), px(35.2));
  m.por("fonte", px(31), px(32.2));
  for (const [x, y] of [[27.2, 29.4], [35, 29.4], [27.2, 34.6], [35, 34.6], [45, 30.4], [18, 30.4], [30, 18], [33, 44]] as const) {
    m.por("poste", px(x), px(y));
  }
  m.por("barris", px(27.6), px(26.6));
  m.por("barril", px(38.4), px(26.6));
  m.por("caixote", px(39.6), px(26.7));
  m.por("lenha", px(19.2), px(27));
  m.por("casa-de-madeira-azul", px(22.4), px(40.8));
  m.por("casa-de-tijolo-musgo", px(42), px(26.8));
  m.por("arco-da-vila", px(30.5), px(21));
  m.por("arco-da-vila", px(31.5), px(41));

  // Feira, em volta da praça.
  m.por("barraca-de-panos", px(20.6), px(30.2));
  m.por("barraca-de-frutas", px(25), px(30));
  m.por("barraca-de-paes", px(39.8), px(30.2));
  m.por("caixa-de-uvas", px(27.1), px(28.8));
  m.por("caixa-de-mangas", px(27.2), px(30));
  m.por("caixa-de-verdura", px(22.9), px(29.6));
  m.por("cesto", px(41.9), px(30));
  m.por("caixinha", px(18.7), px(29.7));
  m.por("quadro-de-avisos", px(33.8), px(28.4));
  m.por("poco", px(25.2), px(35.4));
  m.por("balde", px(26.7), px(35.6));
  m.por("banco", px(29), px(29.6));
  m.por("banco", px(33.4), px(35.4));
  m.por("bandeirolas", px(29.2), px(29.45));
  m.por("bandeirolas", px(33.1), px(29.45));
  m.por("bandeirolas", px(29.2), px(34.65));
  m.por("bandeirolas", px(33.1), px(34.65));
  m.por("carroca", px(18), px(34.6));
  m.por("placa-de-caminho", px(28.2), px(36.2));
  m.por("vaso-de-arvore", px(33.4), px(26.2));
  m.por("vaso-de-arvore", px(37.8), px(26.2));
  for (const x of [38.6, 40.4, 44.4]) m.por("vaso-de-flores", px(x), px(x === 44.4 ? 27.2 : 38.1));
  m.por("caldeirao", px(26.4), px(40.2));

  // Ferraria, a caminho do rio.
  m.por("forja", px(46.4), px(36.2));
  m.por("bigorna", px(44.6), px(38));
  m.por("rebolo", px(47), px(38.6));
  m.por("bancada-de-ferreiro", px(49.3), px(36.6));
  m.por("suporte-de-ferramentas", px(43.4), px(34.9));
  m.por("balde", px(45.8), px(37.4));
  for (const [x, y] of [[24.2, 36.8], [36.6, 35.6], [36.2, 28]] as const) m.por("flores-vermelhas", px(x), px(y));
  for (const [x, y] of [[23.4, 36.2], [37.8, 35.4], [28.9, 27.4]] as const) m.por("flores-roxas", px(x), px(y));

  // Roça, cercada em cima e embaixo, com a entrada pela trilha.
  for (const y of [18.4, 25]) {
    for (let x = 4; x <= 16; x++) {
      if (y === 25 && x >= 8 && x <= 11) continue;
      const nome: NomeDeObjeto = x === 4 || (y === 25 && x === 12) ? "cerca-esquerda" : x === 16 || (y === 25 && x === 7) ? "cerca-direita" : "cerca-meio";
      m.por(nome, px(x + 0.5), px(y));
    }
  }
  for (const [x, y] of [[6, 21], [8.4, 21.2], [14, 23.4]] as const) m.por("feno", px(x), px(y));
  m.por("barris", px(13.4), px(20.4));

  m.por("espantalho", px(10.6), px(23.4));
  m.por("bebedouro", px(5.8), px(23.6));
  m.por("carroca", px(6.6), px(27.6));
  for (const [i, y] of [19.7, 20.9, 22.1].entries()) {
    m.por("horta", px(11.4), px(y));
    for (let k = 0; k < 4; k++) m.por(i % 2 ? "pe-de-couve" : "pe-de-alface", px(10.7 + k * 0.48), px(y - 0.12));
  }

  // Acampamento do outro lado do rio.
  m.por("fogueira", px(67.5), px(22.2));
  m.por("lenha", px(70), px(21));
  m.por("toco", px(65.4), px(23.2));
  m.por("toco", px(69.4), px(23.9));
  m.por("caixote", px(64.8), px(20.6));
  m.por("tenda-roxa", px(66), px(19.6));
  m.por("tenda-escura", px(70.2), px(19.4));
  m.por("tenda-roxa", px(73.4), px(22.4));
  m.por("estandarte-dos-pactarios", px(65.8), px(26));
  m.por("estandarte-dos-pactarios", px(69.2), px(26));
  m.por("caldeirao", px(71.2), px(22.6));

  // A boca da gruta: braseiros de vigia e as covas de quem não voltou.
  for (const x of [28.1, 32.9]) m.por("braseiro", px(x), px(8));
  for (const [x, y] of [[26.4, 10.6], [28, 12.4], [25.4, 13], [33.6, 10.4], [35.4, 11.6], [34, 13.2], [36.8, 9.8]] as const) {
    m.por((x * 10) % 4 < 2 ? "lapide-redonda" : "lapide-quebrada", px(x), px(y));
  }
  m.por("pedra-do-lobo", px(62.4), px(15.4));
  for (const x of [60.6, 64.2]) m.por("pilar-de-pedra", px(x), px(15.6));

  // Platôs: pedaços altos da serra no meio do vale, com mata em cima.
  const altos: [number, number, number][] = [];
  const plato = (tipo: "plato-pequeno" | "plato-medio" | "plato-grande", x: number, y: number, emCima: readonly (readonly [NomeDeObjeto, number, number])[]) => {
    m.por(tipo, px(x), px(y));
    altos.push([px(x), px(y), tipo === "plato-grande" ? 4 : tipo === "plato-medio" ? 2.5 : 1.5]);
    for (const [nome, dx, dy] of emCima) m.por(nome, px(x + dx), px(y + dy));
  };
  plato("plato-grande", 41.5, 16, [["pinheiro", -2.6, -4], ["arvore-laranja", -1, -3.4], ["pinheiro", 2.8, -4.4], ["samambaia", 0.6, -2.6], ["rocha-baixa", 2.2, -2.7], ["flores-brancas", -2.8, -2.6]]);
  plato("plato-medio", 10, 14.6, [["pinheiro", -1.4, -3], ["arvore-dourada", 0.6, -2.7], ["capim-alto", 1.8, -2.6]]);
  plato("plato-medio", 67.6, 13.2, [["arvore-vermelha", -1, -3], ["arvore-seca", 1.2, -2.8], ["rocha-redonda", 0.2, -2.4]]);
  plato("plato-medio", 62, 52.4, [["arvore-vermelha", -1.2, -2.8], ["arvore-laranja", 0.8, -3.1], ["samambaia", 1.6, -2.4]]);
  plato("plato-pequeno", 40.6, 46.6, [["arvore-dourada", 0, -1.6]]);
  plato("plato-medio", 6.8, 38.6, [["pinheiro", 0.9, -2.9], ["arvore-laranja", -1, -2.7]]);
  plato("plato-pequeno", 74.6, 42.4, [["arvore-vermelha", 0.1, -1.6]]);

  // Pontes: piso, corrimão de trás e corrimão da frente, que passa na frente de quem cruza.
  for (const linha of PONTES) {
    const meio = px(colunaDoRio(linha)) + BLOCO / 2;
    m.por("ponte-piso", meio, px(linha + 2.1));
    m.por("ponte-corrimao-fundo", meio, px(linha + 0.2));
    m.por("ponte-corrimao-frente", meio, px(linha + 2.2));
    m.liberar(meio - 64, px(linha), 128, 48);
  }

  m.por("cachoeira", px(colunaDoRio(6)) + BLOCO / 2, px(PE_DO_PAREDAO + 1) - 6);

  // Plantas de água.
  for (const [x, y] of [[14, 46], [16.5, 48.6], [20.4, 47.2], [18, 45.4], [22.6, 50]] as const) m.por("vitoria-regia", px(x), px(y));
  for (const [x, y] of [[12.2, 47.6], [19.4, 44.4], [24.2, 49.6], [13.4, 49.4]] as const) m.por("junco", px(x), px(y));

  // Trapiche: dá para andar por cima da água até a ponta.
  m.por("trapiche", px(12.1), px(48));
  m.liberar(px(10), px(46.5), 112, 32);

  // Pedras com lugar marcado.
  m.por("rocha-alta", px(25.6), px(8.4));
  m.por("rocha-redonda", px(38.4), px(8));
  m.por("rocha-media", px(48.6), px(9));
  m.por("rocha-baixa", px(58.4), px(27));
  m.por("rocha-redonda", px(73), px(38));
  m.por("rocha-alta", px(47), px(50));

  // O que foi posto à mão em cada região.
  for (const r of REGIOES) for (const [tipo, x, y] of r.coisas) m.por(tipo, px(r.x + x), px(r.y + y));

  // Mata: fecha as bordas e rareia perto dos caminhos.
  const ocupados = new Ocupados();
  for (const { tipo, x, y } of m.objetos) {
    // O que é largo e alto, como uma mansão, ocupa o chão até o fundo.
    const { base, outraBase } = tipoDe(tipo);
    const [l, a] = [base?.largura ?? 0, base?.altura ?? 0];
    ocupados.push({ x, y: y - Math.min(a, l) * 0.4, raio: outraBase ? 70 : Math.max(tipo === "muro" ? 24 : 40, l * 0.66) });
  }
  // Ninguém nasce no meio de uma árvore: em volta de cada inimigo há espaço para lutar.
  for (const r of REGIOES) for (const [tipo, x, y] of r.bichos) ocupados.push({ x: px(r.x + x), y: px(r.y + y), raio: fichaDe(tipo).chefe ? 130 : 54 });
  for (const [x, y, meio] of altos) for (const dx of [-meio + 1, 0, meio - 1]) for (const dy of [-0.6, -3]) ocupados.push({ x: x + px(dx), y: y + px(dy), raio: 62 });
  const reservas = [
    [42, 32, 9, 10.6],
    [18, 18, 27, 25],
    [3, 16, 15, 11],
    [61, 17, 13, 9],
    [25, 5, 12, 5],
  ] as const;
  const vago = (x: number, y: number, folga: number) => {
    const [bx, by] = [x / BLOCO, y / BLOCO];
    if (reservas.some(([rx, ry, rl, ra]) => bx > rx && by > ry && bx < rx + rl && by < ry + ra)) return false;
    for (let vy = Math.floor(by) - 1; vy <= by + 1; vy++) {
      for (let vx = Math.floor(bx) - 1; vx <= bx + 2; vx++) if (m.em(vx, vy) !== Terreno.Grama) return false;
    }
    return ocupados.vago(x, y, folga);
  };
  const especies = (x: number, y: number): readonly NomeDeObjeto[] => {
    if (x > 56) return ["arvore-vermelha", "arvore-vermelha", "arvore-vermelha-grossa", "arvore-laranja", "arvore-seca"];
    if (y > 40) return ["arvore-dourada", "arvore-dourada", "arvore-dourada-grossa", "arvore-laranja", "pinheiro"];
    return ["arvore-laranja", "arvore-laranja-grossa", "arvore-dourada", "pinheiro", "pinheiro"];
  };
  const escolher = <T>(lista: readonly T[]): T => lista[Math.floor(acaso() * lista.length)] as T;
  for (let i = 0; i < 5200; i++) {
    const bx = acaso() * LARGURA;
    const by = PE_DO_PAREDAO + 1.4 + acaso() * (ALTURA - PE_DO_PAREDAO - 1);
    // A beira do mundo fecha; para as outras regiões, só um pouco.
    const borda = Math.min(bx, (LARGURA - bx) * 1.6, (ALTURA - 2 - by) * 1.6);
    const mancha = Math.sin(bx * 0.33) + Math.sin(by * 0.41 + 1.7) + Math.sin((bx + by) * 0.21);
    const densidade = borda < 3.4 ? 1 : mancha > 0.75 ? 0.5 : 0.03;
    if (acaso() > densidade) continue;
    const [x, y] = [px(bx), px(by)];
    const folga = borda < 3.4 ? 8 : 26;
    if (!vago(x, y, folga)) continue;
    const especie = escolher(especies(bx, by));
    m.por(especie, x, y);
    ocupados.push({ x, y, raio: 34 });
    const caidas = especie.includes("vermelha") ? "folhas-vermelhas" : especie.includes("laranja") ? "folhas-laranja" : especie.includes("dourada") ? "folhas-douradas" : null;
    if (caidas && acaso() < 0.7) m.por(caidas, x + (acaso() - 0.5) * 20, y + 12 + acaso() * 8);
  }
  // No alto do paredão ninguém pisa, mas a mata continua.
  for (let x = 1; x < MUNDO.largura; x += 1.7) {
    if (Math.abs(x - 54) < 3) continue;
    m.por(escolher(x < LARGURA ? (["pinheiro", "arvore-laranja", "pinheiro", "arvore-dourada"] as const) : (regiaoEm(x, 8)?.arvores ?? ["pinheiro"])), px(x + acaso() * 0.8), px(1.5 + acaso() * 0.7));
  }

  const miudezas: readonly NomeDeObjeto[] = [
    "capim-alto", "capim", "capim", "capim-baixo", "capim-baixo", "moita-dourada", "moita-laranja", "moita-verde", "cipreste", "pedrinha",
    "pedra-pequena", "cogumelo-vermelho", "cogumelos-dourados", "samambaia", "samambaia", "samambaia-grande", "arbusto-laranja", "arbusto-pardo",
  ];
  // Canteiros soltos: um punhado de flores da mesma cor em cada um.
  const cores = ["brancas", "rosadas", "vermelhas", "azuis", "roxas", "amarelas", "alaranjadas"] as const;
  for (let i = 0; i < 46; i++) {
    const [cx, cy, cor] = [acaso() * LARGURA, PE_DO_PAREDAO + 2 + acaso() * (ALTURA - PE_DO_PAREDAO - 3), escolher(cores)];
    for (let k = 0; k < 9; k++) {
      const [x, y] = [px(cx + (acaso() - 0.5) * 4), px(cy + (acaso() - 0.5) * 2.6)];
      if (!vago(x, y, -26)) continue;
      m.por(k % 3 ? `florzinha-${cor}` : `flores-${cor}`, x, y);
      ocupados.push({ x, y, raio: 40 });
    }
  }
  for (let i = 0; i < 700; i++) {
    const [x, y] = [px(acaso() * LARGURA), px(PE_DO_PAREDAO + 1.2 + acaso() * (ALTURA - PE_DO_PAREDAO - 1.4))];
    if (!vago(x, y, 0)) continue;
    m.por(escolher(miudezas), x, y);
    ocupados.push({ x, y, raio: 20 });
  }

  for (const r of REGIOES) {
    const [area, limiar] = [r.largura * r.altura, 1.75 - r.mata * 2.7];
    const noLimpo = (x: number, y: number) => r.limpo !== undefined && x > r.limpo[0] && y > r.limpo[1] && x < r.limpo[0] + r.limpo[2] && y < r.limpo[1] + r.limpo[3];
    for (let i = 0; i < area * 2.2; i++) {
      const [lx, ly] = [acaso() * r.largura, acaso() * r.altura];
      const [bx, by] = [r.x + lx, r.y + ly];
      if (by < PE_DO_PAREDAO + 1.2 || by > MUNDO.altura - 0.4 || noLimpo(lx, ly)) continue;
      const borda = Math.min(lx, ly, r.largura - lx, r.altura - ly);
      const noFim = Math.min(bx, MUNDO.largura - bx, MUNDO.altura - by) < 2.6;
      const mancha = Math.sin(bx * 0.36 + r.x) + Math.sin(by * 0.44 + 1.7) + Math.sin((bx + by) * 0.23);
      if (acaso() > (noFim ? 1 : borda < 1.8 ? 0.42 + r.mata * 0.5 : mancha > limiar ? 0.6 : 0.07)) continue;
      const [x, y] = [px(bx), px(by)];
      if (!vago(x, y, noFim || borda < 1.8 ? 8 : 26)) continue;
      m.por(escolher(r.arvores), x, y);
      ocupados.push({ x, y, raio: 34 });
    }
    for (let i = 0; i < area * 0.95; i++) {
      const [lx, ly] = [acaso() * r.largura, acaso() * r.altura];
      const [x, y] = [px(r.x + lx), px(r.y + ly)];
      if (noLimpo(lx, ly) || y < px(PE_DO_PAREDAO + 1.2) || !vago(x, y, 0)) continue;
      m.por(escolher(r.miudezas), x, y);
      ocupados.push({ x, y, raio: 22 });
    }
  }

  const zona = (nome: string, x: number, y: number, largura: number, altura: number) =>
    m.zonas.push({ nome, x: px(x), y: px(y), largura: px(largura), altura: px(altura) });
  zona("Vila de Pouso Alto", 19, 20, 28, 20);
  zona("Roça do Vale", 2, 16, 16, 12);
  zona("Boca da Gruta", 24, 6, 13, 7);
  zona("Pé da Cachoeira", 46, 6, 15, 10);
  zona("Ponte Velha", 48, 28, 11, 8);
  zona("Acampamento dos Pactários", 61, 16, 14, 11);
  zona("Açude Parado", 8, 40, 20, 14);
  zona("Mata Vermelha", 57, 6, 23, 54);

  for (const r of REGIOES) {
    for (const [nome, x, y, l, a] of r.recantos ?? []) m.zonas.push({ nome, x: px(r.x + x), y: px(r.y + y), largura: px(l), altura: px(a), niveis: r.niveis });
    m.zonas.push({ nome: r.nome, x: px(r.x), y: px(r.y), largura: px(r.largura), altura: px(r.altura), niveis: r.niveis, chegada: r.chegada });
  }

  return m.terminar("Mundo do Arrebol", { x: px(31), y: px(34.4) });
}
