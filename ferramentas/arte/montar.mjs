// Monta as folhas de arte do jogo e a lista de créditos. Uso: npm run arte
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { ANIMADOS, BLOCOS, OBJETOS, TITULOS_DE_CREDITO } from "./cenario.mjs";
import { existe, FONTES, lerImagem, lerTexto, preparar } from "./fontes.mjs";
import { BICHOS, GOLPES, PECAS } from "./pecas.mjs";

const RAIZ = path.resolve(import.meta.dirname, "../..");
const SAIDA = path.join(RAIZ, "apps/client/src/arte/gerado");
const COLUNAS_ANDAR = 9;
const COLUNAS_PARADO = 2;
const DIRECOES = 4;

preparar();
rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(path.join(SAIDA, "gente"), { recursive: true });
mkdirSync(path.join(SAIDA, "bichos"), { recursive: true });

const nova = (largura, altura) => new PNG({ width: largura, height: altura });
const copiar = (de, para, sx, sy, l, a, dx, dy) => PNG.bitblt(de, para, sx, sy, l, a, dx, dy);
/** Copia um quadro por cima do que já está desenhado, respeitando o transparente. */
function colar(de, para, sx, sy, lado, dx, dy) {
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const i = ((sy + y) * de.width + sx + x) * 4;
      const j = ((dy + y) * para.width + dx + x) * 4;
      const a = (de.data[i + 3] ?? 0) / 255;
      if (a === 0) continue;
      const fundo = para.data[j + 3] / 255;
      const total = a + fundo * (1 - a);
      for (let k = 0; k < 3; k++) para.data[j + k] = Math.round((de.data[i + k] * a + para.data[j + k] * fundo * (1 - a)) / total);
      para.data[j + 3] = Math.round(total * 255);
    }
  }
}
const gravar = (nome, png) => writeFileSync(path.join(SAIDA, nome), PNG.sync.write(png, { deflateLevel: 9 }));
const gravarJson = (nome, dado) => writeFileSync(path.join(SAIDA, nome), `${JSON.stringify(dado, null, 1)}\n`);

// ---------------------------------------------------------------- créditos

/** Lê CSV com aspas, que é como o acervo guarda os créditos. */
function lerCsv(texto) {
  const linhas = [];
  let linha = [];
  let campo = "";
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') campo += texto[++i];
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') {
      aspas = true;
      campo = "";
    } else if (c === "," || c === "\n") {
      linha.push(campo.trim());
      campo = "";
      if (c === "\n") {
        linhas.push(linha);
        linha = [];
      }
    } else campo += c;
  }
  return linhas;
}

const creditosDaGente = new Map(
  lerCsv(lerTexto("gente", "CREDITS.csv")).map(([arquivo, , autores, licencas, links]) => [arquivo, { autores, licencas, links }]),
);

const partir = (texto) => (texto ?? "").split(",").map((t) => t.trim()).filter(Boolean);
/** Só entram licenças que pedem crédito e nada mais; as que obrigam a compartilhar a arte ficam de fora. */
const LICENCAS_ACEITAS = [/^CC0/, /^OGA-BY/, /^CC-BY [34]/];
const usados = [];

function creditar(conjunto, nome, autores, licencas, links) {
  const licenca = LICENCAS_ACEITAS.map((aceita) => licencas.find((l) => aceita.test(l))).find(Boolean);
  if (!licenca) throw new Error(`"${nome}" não tem licença aceita: ${licencas.join(", ") || "nenhuma registrada"}`);
  if (autores.length === 0) throw new Error(`"${nome}" está sem autor registrado.`);
  usados.push({ conjunto, nome, licenca, autores, links });
}

// ---------------------------------------------------------------- personagens

function quadrosUsados(png, celula) {
  if (png.height !== celula * DIRECOES) throw new Error(`Folha com altura inesperada: ${png.width}x${png.height}`);
}

/** Movimentos de luta de uma camada. As armas só têm o do próprio jeito de lutar. */
function golpesDa(camada, pasta, nome, gravarImagem) {
  const golpes = {};
  for (const [golpe, { arquivo, quadros, linhas }] of Object.entries(GOLPES)) {
    const proprio = camada.golpes?.[golpe];
    if (!pasta && !proprio) continue;
    const origem = proprio?.[0] ?? `${pasta}/${arquivo}.png`;
    // Partes de trás que o acervo não desenha neste movimento, como o avesso do escudo no corte.
    if (!existe("gente", `spritesheets/${origem}`)) {
      if (/\/bg$/.test(pasta ?? "")) continue;
      throw new Error(`Falta o movimento ${golpe}: ${origem}`);
    }
    const png = lerImagem("gente", `spritesheets/${origem}`);
    const celula = png.height / linhas;
    const util = nova(celula * quadros, png.height);
    copiar(png, util, 0, 0, util.width, util.height, 0, 0);
    const destino = `${nome}.${golpe}.png`;
    if (gravarImagem) {
      gravar(`gente/${destino}`, util);
      if (proprio) {
        const c = creditosDaGente.get(proprio[1]);
        creditar("Personagens", proprio[1], partir(c?.autores), partir(c?.licencas), partir(c?.links));
      }
    }
    golpes[golpe] = { arquivo: destino, celula };
  }
  return golpes;
}

const gente = {};
for (const [id, camadas] of Object.entries(PECAS)) {
  gente[id] = { m: [], f: [] };
  for (const [sexo, corpo, porte] of [["m", "male", "male"], ["f", "female", "thin"]]) {
    for (const camada of camadas) {
      const pasta = camada.pasta?.replace("{c}", corpo).replace("{t}", porte);
      const arquivoAndar = camada.andar ?? `${pasta}/walk.png`;
      const andar = lerImagem("gente", `spritesheets/${arquivoAndar}`);
      const celula = andar.height / DIRECOES;
      quadrosUsados(andar, celula);
      const folha = nova(celula * (COLUNAS_ANDAR + COLUNAS_PARADO), andar.height);
      copiar(andar, folha, 0, 0, celula * COLUNAS_ANDAR, andar.height, 0, 0);
      if (pasta) {
        const parado = lerImagem("gente", `spritesheets/${pasta}/idle.png`);
        copiar(parado, folha, 0, 0, celula * COLUNAS_PARADO, parado.height, celula * COLUNAS_ANDAR, 0);
      } else {
        // Armas não têm desenho parado: o primeiro quadro de andar é o personagem em pé.
        for (let i = 0; i < COLUNAS_PARADO; i++) {
          copiar(andar, folha, 0, 0, celula, andar.height, celula * (COLUNAS_ANDAR + i), 0);
        }
      }

      const generico = !camada.pasta || !/\{[ct]\}/.test(camada.pasta);
      const nome = `${id}-${camada.z}${generico ? "" : `-${sexo}`}.png`;
      if (!generico || sexo === "m") gravar(`gente/${nome}`, folha);
      const golpes = golpesDa(camada, pasta, nome.replace(".png", ""), !generico || sexo === "m");
      gente[id][sexo].push({ z: camada.z, arquivo: nome, celula, material: camada.material, base: camada.base, golpes });

      const chave = camada.credito ?? arquivoAndar;
      const c = creditosDaGente.get(chave);
      if (!generico || sexo === "m") creditar("Personagens", chave, partir(c?.autores), partir(c?.licencas), partir(c?.links));
    }
  }
}
gravarJson("gente.json", gente);

// ---------------------------------------------------------------- paletas

const paleta = (material) => JSON.parse(lerTexto("gente", `palette_definitions/${material}/${material}_ulpc.json`));
gravarJson("paletas.json", {
  pele: { base: "light", cores: paleta("body") },
  tecido: { base: "white", cores: paleta("cloth") },
  cabelo: { base: "orange", cores: paleta("hair") },
  metal: { base: "steel", cores: paleta("metal") },
});

// ---------------------------------------------------------------- inimigos

const PALETAS = { cor: ["body", "light"], tecido: ["cloth", "white"] };
const emNumeros = (cor) => [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16));

function recolorir(png, material, base, para) {
  const cores = paleta(material);
  if (!cores[base] || !cores[para]) throw new Error(`Cor desconhecida: ${material} ${base} ${para}`);
  const trocas = cores[base].map((cor, i) => [emNumeros(cor), emNumeros(cores[para][i])]);
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) continue;
    const troca = trocas.find(([de]) => de.every((canal, k) => Math.abs(canal - png.data[i + k]) <= 1));
    if (troca) png.data.set(troca[1], i);
  }
}

/** Colunas de cada movimento na folha pronta do inimigo. */
const COLUNAS_DO_BICHO = { andar: 9, parado: 2, corte: 6, queda: 6 };
const bichos = {};
for (const [nome, camadas] of Object.entries(BICHOS)) {
  const partes = camadas.map((camada) => {
    const { pasta } = camada;
    const ler = (arquivo) => {
      const png = lerImagem("gente", `spritesheets/${arquivo}`);
      for (const [campo, [material, base]] of Object.entries(PALETAS)) if (camada[campo]) recolorir(png, material, camada.base ?? base, camada[campo]);
      return png;
    };
    const credito = camada.credito ?? `${pasta}/walk.png`;
    const c = creditosDaGente.get(credito);
    if (!usados.some((u) => u.nome === credito)) creditar("Inimigos", credito, partir(c?.autores), partir(c?.licencas), partir(c?.links));
    return pasta
      ? { andar: ler(`${pasta}/walk.png`), parado: ler(`${pasta}/idle.png`), corte: ler(`${pasta}/slash.png`), queda: ler(`${pasta}/hurt.png`) }
      : { andar: ler(camada.andar), corte: ler(camada.corte) };
  });
  const celula = Math.max(...partes.flatMap((p) => [p.andar.height / 4, p.corte.height / 4]));
  const folha = nova(celula * Object.values(COLUNAS_DO_BICHO).reduce((a, b) => a + b), celula * DIRECOES);
  for (const parte of partes) {
    let coluna = 0;
    for (const [movimento, quadros] of Object.entries(COLUNAS_DO_BICHO)) {
      // Arma sem desenho parado: vale o primeiro quadro de andar.
      const png = parte[movimento] ?? (movimento === "parado" ? parte.andar : null);
      if (png) {
        const lado = movimento === "queda" ? png.height : png.height / DIRECOES;
        const margem = (celula - lado) / 2;
        for (let l = 0; l < DIRECOES; l++) {
          for (let q = 0; q < quadros; q++) {
            const sx = (parte[movimento] ? q : 0) * lado;
            colar(png, folha, sx, movimento === "queda" ? 0 : l * lado, lado, (coluna + q) * celula + margem, l * celula + margem);
          }
        }
      }
      coluna += quadros;
    }
  }
  gravar(`bichos/${nome}.png`, folha);
  bichos[nome] = { celula };
}
gravarJson("bichos.json", { colunas: COLUNAS_DO_BICHO, bichos });

// ---------------------------------------------------------------- cenário

const abertas = new Map();
const abrir = (arquivo) => {
  if (!abertas.has(arquivo)) abertas.set(arquivo, lerImagem("cenario", arquivo));
  return abertas.get(arquivo);
};

function aparar(png, [x0, y0, largura, altura]) {
  let [esquerda, cima, direita, baixo] = [largura, altura, -1, -1];
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if ((png.data[((y0 + y) * png.width + x0 + x) * 4 + 3] ?? 0) === 0) continue;
      esquerda = Math.min(esquerda, x);
      direita = Math.max(direita, x);
      cima = Math.min(cima, y);
      baixo = Math.max(baixo, y);
    }
  }
  if (direita < 0) throw new Error("Recorte vazio");
  return [x0 + esquerda, y0 + cima, direita - esquerda + 1, baixo - cima + 1];
}

/** Troca os vidros escuros por luz quente, mais clara em cima. */
function acenderJanela(png, [x0, y0, largura, altura]) {
  for (let y = y0; y < y0 + altura; y++) {
    for (let x = x0; x < x0 + largura; x++) {
      const i = (y * png.width + x) * 4;
      const [r, g, b] = [png.data[i], png.data[i + 1], png.data[i + 2]];
      if (r + g + b > 150 || png.data[i + 3] === 0) continue;
      const claro = (y - y0) / altura < 0.5;
      png.data.set(claro ? [255, 221, 130, 255] : [250, 176, 82, 255], i);
    }
  }
}

const recortes = [];
for (const [nome, { arquivo, area, acender = [], inteiro = false }] of Object.entries(OBJETOS)) {
  const original = abrir(arquivo);
  const [x, y, l, a] = inteiro ? area : aparar(original, area);
  const pedaco = nova(l, a);
  copiar(original, pedaco, x, y, l, a, 0, 0);
  for (const [jx, jy, jl, ja] of acender) acenderJanela(pedaco, [jx - x + area[0], jy - y + area[1], jl, ja]);
  recortes.push({ nome, png: pedaco });
}
/** Desce a faixa de cima de um recorte, por cima do que já está lá. */
function descer(png, { altura, desvio }) {
  for (let y = altura - 1; y >= 0; y--) {
    for (let x = 0; x < png.width; x++) {
      const de = (y * png.width + x) * 4;
      if (png.data[de + 3] === 0) continue;
      png.data.copy(png.data, ((y + desvio) * png.width + x) * 4, de, de + 4);
      if (y < desvio) png.data.fill(0, de, de + 4);
    }
  }
}

for (const [nome, { arquivo, quadros, descerTopo }] of Object.entries(ANIMADOS)) {
  quadros.forEach(([x, y, l, a], i) => {
    const pedaco = nova(l, a);
    copiar(abrir(arquivo), pedaco, x, y, l, a, 0, 0);
    if (descerTopo) descer(pedaco, descerTopo);
    recortes.push({ nome: `${nome}-${i}`, png: pedaco });
  });
}

// Empacota em prateleiras, do mais alto para o mais baixo, com 1 pixel de folga.
recortes.sort((p, q) => q.png.height - p.png.height || p.nome.localeCompare(q.nome));
const LARGURA = 1024;
let [cx, cy, prateleira] = [0, 0, 0];
const quadros = {};
for (const { nome, png } of recortes) {
  if (cx + png.width > LARGURA) [cx, cy, prateleira] = [0, cy + prateleira + 1, 0];
  quadros[nome] = { x: cx, y: cy, l: png.width, a: png.height };
  cx += png.width + 1;
  prateleira = Math.max(prateleira, png.height);
}
const folhaDoCenario = nova(LARGURA, cy + prateleira);
for (const { nome, png } of recortes) copiar(png, folhaDoCenario, 0, 0, png.width, png.height, quadros[nome].x, quadros[nome].y);
gravar("cenario.png", folhaDoCenario);
gravarJson("cenario.json", quadros);

const blocos = BLOCOS.map(abrir);
const folhaDeBlocos = nova(512, blocos.reduce((soma, b) => soma + b.height, 0));
const linhaInicial = {};
let topo = 0;
BLOCOS.forEach((arquivo, i) => {
  const png = blocos[i];
  copiar(png, folhaDeBlocos, 0, 0, png.width, png.height, 0, topo);
  linhaInicial[path.basename(arquivo, ".png").replace("_autumn", "")] = topo / 32;
  topo += png.height;
});
gravar("blocos.png", folhaDeBlocos);
gravarJson("blocos.json", { colunas: 16, linhas: topo / 32, linhaInicial });

for (const arquivo of abertas.keys()) {
  const titulo = TITULOS_DE_CREDITO[arquivo];
  const texto = lerTexto("cenario", `${path.dirname(arquivo)}/Credits.txt`).replaceAll("\r", "");
  const inicio = titulo ? texto.search(new RegExp(`^${titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\n-+`, "mi")) : -1;
  if (inicio < 0) throw new Error(`Não achei o crédito de ${arquivo}`);
  const trecho = texto.slice(inicio).split(/\n\s*\n/)[0] ?? "";
  const campo = (nome) => [...trecho.matchAll(new RegExp(`^\\s*${nome}:\\s*(.+)$`, "gm"))].map((m) => m[1].trim());
  creditar("Cenário", arquivo, partir(campo("ARTIST\\(S\\)")[0]), partir(campo("LICENSE")[0]), campo("SOURCE"));
}

// ---------------------------------------------------------------- lista de créditos

const autores = {};
for (const { conjunto, autores: nomes } of usados) for (const nome of nomes) (autores[conjunto] ??= new Set()).add(nome);
const resumo = Object.fromEntries(
  Object.entries(autores).map(([conjunto, nomes]) => [conjunto, [...nomes].sort((a, b) => a.localeCompare(b))]),
);
gravarJson("creditos.json", {
  autores: resumo,
  acervos: [
    { nome: "Universal LPC Spritesheet Character Generator", link: FONTES.gente.url },
    { nome: "LPC Revised", link: FONTES.cenario.url },
  ],
});

const tabela = usados.map(
  ({ conjunto, nome, licenca, autores: a, links }) =>
    `| ${conjunto} | \`${nome}\` | ${licenca} | ${a.join(", ")} | ${links.map((l, i) => `[${i + 1}](${l})`).join(" ")} |`,
);
writeFileSync(
  path.join(RAIZ, "CREDITOS.md"),
  `# Créditos da arte

Gerado por \`npm run arte\`. Não edite à mão.

Os personagens e o cenário vêm do projeto Liberated Pixel Cup (LPC), reunidos em dois acervos:

- [Universal LPC Spritesheet Character Generator](${FONTES.gente.url}), versão \`${FONTES.gente.commit.slice(0, 7)}\`
- [LPC Revised](${FONTES.cenario.url}), versão \`${FONTES.cenario.commit.slice(0, 7)}\`

As peças foram recortadas, juntadas em folhas e recoloridas para o Arrebol. Usamos só o que tem licença CC0, OGA-BY ou CC-BY.

A tela inicial (paisagem, letreiro, dragão e grupo) foi desenhada por código para este jogo. As letras são a [Jersey 10](https://fonts.google.com/specimen/Jersey+10) e a [Jersey 15](https://fonts.google.com/specimen/Jersey+15), com licença OFL.

| Parte | Arquivo de origem | Licença | Autores | Links |
| --- | --- | --- | --- | --- |
${tabela.join("\n")}
`,
);
console.log(`${Object.keys(gente).length} peças, ${recortes.length} recortes de cenário, ${usados.length} créditos.`);
