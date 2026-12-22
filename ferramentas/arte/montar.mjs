// Monta as folhas de arte do jogo e a lista de créditos. Uso: npm run arte
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { ANIMADOS, BLOCOS, OBJETOS, TITULOS_DE_CREDITO } from "./cenario.mjs";
import { FONTES, lerImagem, lerTexto, preparar } from "./fontes.mjs";
import { PECAS } from "./pecas.mjs";

const RAIZ = path.resolve(import.meta.dirname, "../..");
const SAIDA = path.join(RAIZ, "apps/client/src/arte/gerado");
const COLUNAS_ANDAR = 9;
const COLUNAS_PARADO = 2;
const DIRECOES = 4;

preparar();
rmSync(SAIDA, { recursive: true, force: true });
mkdirSync(path.join(SAIDA, "gente"), { recursive: true });

const nova = (largura, altura) => new PNG({ width: largura, height: altura });
const copiar = (de, para, sx, sy, l, a, dx, dy) => PNG.bitblt(de, para, sx, sy, l, a, dx, dy);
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
      gente[id][sexo].push({ z: camada.z, arquivo: nome, celula, material: camada.material, base: camada.base });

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
