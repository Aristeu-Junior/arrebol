import { sorteio } from "../sorteio.ts";
import { ALTURA_DO_PAREDAO, BLOCO, Construtor, type Mapa, Terreno } from "./mapa.ts";
import { type NomeDeObjeto, tipoDe } from "./objetos.ts";

const LARGURA = 80;
const ALTURA = 60;
const PAREDAO = 2;
const PE_DO_PAREDAO = PAREDAO + ALTURA_DO_PAREDAO;

/** Coluna do rio em cada linha: desce da cachoeira, faz duas curvas e sai pelo sul. */
function colunaDoRio(linha: number): number {
  if (linha < 12) return 53;
  if (linha < 24) return 53 + Math.round(Math.sin(((linha - 12) / 12) * Math.PI) * 4);
  if (linha < 40) return 53;
  return 53 - Math.round((1 - Math.cos(((linha - 40) / 20) * Math.PI)) * 4);
}

export function criarPousoAlto(): Mapa {
  const m = new Construtor(LARGURA, ALTURA);
  const acaso = sorteio(1987);
  m.paredao = PAREDAO;

  // Água: o rio, estreito nas pontes, e o açude.
  for (let y = 0; y <= ALTURA; y++) {
    const perto = Math.abs(y - 31.5) < 3 || y < 9;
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
  m.trilha([[24, 31], [9, 31], [9, 25]]);
  m.trilha([[31, 35], [31, ALTURA]]);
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
  plato("plato-medio", 62, 56, [["arvore-vermelha", -1.2, -2.8], ["arvore-laranja", 0.8, -3.1], ["samambaia", 1.6, -2.4]]);
  plato("plato-pequeno", 40.6, 46.6, [["arvore-dourada", 0, -1.6]]);
  plato("plato-medio", 6.8, 38.6, [["pinheiro", 0.9, -2.9], ["arvore-laranja", -1, -2.7]]);
  plato("plato-pequeno", 74.6, 42.4, [["arvore-vermelha", 0.1, -1.6]]);

  // Pontes: piso, corrimão de trás e corrimão da frente, que passa na frente de quem cruza.
  const meioDoRio = px(colunaDoRio(31)) + BLOCO / 2;
  m.por("ponte-piso", meioDoRio, px(33.1));
  m.por("ponte-corrimao-fundo", meioDoRio, px(31.2));
  m.por("ponte-corrimao-frente", meioDoRio, px(33.2));
  m.liberar(meioDoRio - 64, px(31), 128, 48);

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

  // Mata: fecha as bordas e rareia perto dos caminhos.
  const ocupados = m.objetos.map(({ tipo, x, y }) => ({ x, y, raio: Math.max(40, (tipoDe(tipo).base?.largura ?? 0) * 0.75) }));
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
    return ocupados.every((o) => Math.hypot(o.x - x, (o.y - y) * 1.4) > o.raio + folga);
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
    const borda = Math.min(bx, LARGURA - bx, ALTURA - by);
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
  for (let x = 1; x < LARGURA; x += 1.7) {
    if (Math.abs(x - 54) < 3) continue;
    m.por(escolher(["pinheiro", "arvore-laranja", "pinheiro", "arvore-dourada"]), px(x + acaso() * 0.8), px(1.5 + acaso() * 0.7));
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

  return m.terminar("Vale do Arrebol", { x: px(31), y: px(34.4) });
}
