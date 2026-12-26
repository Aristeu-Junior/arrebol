// Monta as folhas de arte do jogo e a lista de créditos. Uso: npm run arte
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { ARMAS, folhasDaArma, POSES, posesDasMaos } from "./armas.mjs";
import { ANIMADOS, BLOCOS, BLOCOS_DO_PLATO, CHAO_DOS_BIOMAS, OBJETOS, PLATOS, TITULOS_DE_CREDITO } from "./cenario.mjs";
import { Gravura, posta } from "../../apps/client/src/arte/gravura.ts";
import { moldeDe } from "../../packages/shared/src/index.ts";
import { BESTAS, ENFEITES } from "./bestas.ts";
import { LUGARES } from "./lugares.ts";
import { PROPRIAS } from "./proprias.ts";
import { darVolume, VOLUMES } from "./volume.ts";
import { gravarEnxuto } from "./enxuto.mjs";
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

const emNumeros = (cor) => [1, 3, 5].map((i) => Number.parseInt(cor.slice(i, i + 2), 16));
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
const gravar = (nome, png) => writeFileSync(path.join(SAIDA, nome), gravarEnxuto(png));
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
      gente[id][sexo].push({ z: camada.z, arquivo: nome, celula, material: camada.material, base: camada.base, paleta: camada.paleta, golpes });

      const chave = camada.credito ?? arquivoAndar;
      const c = creditosDaGente.get(chave);
      if (!generico || sexo === "m") creditar("Personagens", chave, partir(c?.autores), partir(c?.licencas), partir(c?.links));
    }
  }
}

// As armas desenhadas para o jogo, já na mão de quem as leva.
const vazia = (png) => png.data.every((valor) => valor === 0);
for (const nome of Object.keys(ARMAS)) {
  const { celula, golpe, andar, bater } = folhasDaArma(nome);
  const camadas = [["frente", 140], ["tras", 9]].flatMap(([lado, z]) => {
    if (vazia(andar[lado]) && vazia(bater[lado])) return [];
    gravar(`gente/arma-${nome}-${z}.png`, andar[lado]);
    gravar(`gente/arma-${nome}-${z}.${golpe}.png`, bater[lado]);
    return [{ z, arquivo: `arma-${nome}-${z}.png`, celula, golpes: { [golpe]: { arquivo: `arma-${nome}-${z}.${golpe}.png`, celula } } }];
  });
  gente[`arma-${nome}`] = { m: camadas, f: camadas };
}
for (const { creditos } of Object.values(POSES)) {
  for (const arquivo of creditos) {
    const c = creditosDaGente.get(arquivo);
    creditar("Personagens", arquivo, partir(c?.autores), partir(c?.licencas), partir(c?.links));
  }
}
gravarJson("gente.json", gente);
writeFileSync(path.join(SAIDA, "maos.json"), JSON.stringify(posesDasMaos()));

/** O alto e o meio da cabeça em cada quadro: é nela que os adornos da roupa se orientam. */
const ondeFicaACabeca = (arquivo, linhas, colunas) => {
  const png = lerImagem("gente", `spritesheets/head/heads/human/male/${arquivo}.png`);
  return Array.from({ length: linhas }, (_, l) => Array.from({ length: colunas }, (_, q) => {
    let [x0, x1, y0] = [64, -1, 64];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (png.data[((l * 64 + y) * png.width + q * 64 + x) * 4 + 3]) [x0, x1, y0] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y)];
    return x1 < 0 ? null : [(x0 + x1 + 1) / 2, y0];
  }));
};
const parada = ondeFicaACabeca("idle", DIRECOES, COLUNAS_PARADO);
const cabecas = { andar: ondeFicaACabeca("walk", DIRECOES, COLUNAS_ANDAR).map((linha, l) => [...linha, ...parada[l]]) };
for (const [golpe, { arquivo, quadros, linhas }] of Object.entries(GOLPES)) cabecas[golpe] = ondeFicaACabeca(arquivo, linhas, quadros);
writeFileSync(path.join(SAIDA, "cabecas.json"), JSON.stringify(cabecas));

// Só agora: ele lê as poses que acabaram de ser gravadas.
const { pintarNaMao } = await import("../../apps/client/src/arte/naMao.ts");

// ---------------------------------------------------------------- paletas

const paleta = (material) => JSON.parse(lerTexto("gente", `palette_definitions/${material}/${material}_ulpc.json`));
gravarJson("paletas.json", {
  pele: { base: "light", cores: paleta("body") },
  tecido: { base: "white", cores: paleta("cloth") },
  cabelo: { base: "orange", cores: paleta("hair") },
  metal: { base: "steel", cores: paleta("metal") },
});

// ---------------------------------------------------------------- inimigos

const PALETAS = { cor: ["body", "light"], tecido: ["cloth", "white"], metal: ["metal", "steel"], cabelo: ["hair", "orange"] };


function recolorir(png, material, base, para) {
  const cores = paleta(material);
  if (!cores[base] || !cores[para]) throw new Error(`Cor desconhecida: ${material} ${base} ${para}`);
  trocarCores(png, cores[base].map((cor, i) => [emNumeros(cor), emNumeros(cores[para][i])]));
}
function trocarCores(png, trocas) {
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) continue;
    const troca = trocas.find(([de]) => de.every((canal, k) => Math.abs(canal - png.data[i + k]) <= 1));
    if (troca) png.data.set(troca[1], i);
  }
}
const claridade = ([r, g, b]) => r * 0.35 + g * 0.5 + b * 0.15;
/** Do escuro ao claro em volta de uma cor: a sombra puxa para o roxo, a luz para o amarelo. */
function tomDe(cor, luz) {
  const alvo = emNumeros(cor);
  const t = luz - 0.62;
  return alvo.map((v, k) => Math.round(t < 0 ? v + ([24, 12, 52][k] - v) * Math.min(1, -t * 1.5) : v + ([255, 250, 222][k] - v) * Math.min(1, t * 1.25)));
}
/** A pele de qualquer cor, guardando o claro e o escuro de cada tom da paleta. */
function pintarPele(png, base, cor) {
  const tons = paleta("body")[base].map(emNumeros);
  const maior = Math.max(...tons.map(claridade));
  trocarCores(png, tons.map((tom) => [tom, tomDe(cor, claridade(tom) / maior)]));
}
/** A peça inteira de uma cor só, guardando o claro e o escuro. */
function pintarTudo(png, cor) {
  let maior = 1;
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3]) maior = Math.max(maior, claridade(png.data.subarray(i, i + 3)));
  for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3]) png.data.set(tomDe(cor, claridade(png.data.subarray(i, i + 3)) / maior), i);
}

/** Aumenta sem borrar: dobra duas vezes alisando as quinas e escolhe, de cada quatro, os pontos que ficam. */
function ampliar(png, vezes) {
  const dobrar = (de) => {
    const para = nova(de.width * 2, de.height * 2);
    const cor = (x, y) => (x < 0 || y < 0 || x >= de.width || y >= de.height ? 0 : de.data.readUInt32LE((y * de.width + x) * 4));
    for (let y = 0; y < de.height; y++) {
      for (let x = 0; x < de.width; x++) {
        const [c, cima, baixo, esq, dir] = [cor(x, y), cor(x, y - 1), cor(x, y + 1), cor(x - 1, y), cor(x + 1, y)];
        const quina = cima !== baixo && esq !== dir;
        const quatro = [quina && esq === cima ? esq : c, quina && cima === dir ? dir : c, quina && esq === baixo ? esq : c, quina && baixo === dir ? dir : c];
        quatro.forEach((v, i) => para.data.writeUInt32LE(v, ((y * 2 + (i >> 1)) * para.width + x * 2 + (i & 1)) * 4));
      }
    }
    return para;
  };
  const grande = dobrar(dobrar(png));
  const pronta = nova(Math.round(png.width * vezes), Math.round(png.height * vezes));
  for (let y = 0; y < pronta.height; y++) {
    for (let x = 0; x < pronta.width; x++) {
      const [gx, gy] = [Math.floor(((x + 0.5) * 4) / vezes), Math.floor(((y + 0.5) * 4) / vezes)];
      grande.data.copy(pronta.data, (y * pronta.width + x) * 4, (gy * grande.width + gx) * 4, (gy * grande.width + gx) * 4 + 4);
    }
  }
  return pronta;
}

/** Colunas de cada movimento na folha pronta do inimigo. */
const COLUNAS_DO_BICHO = { andar: 9, parado: 2, corte: 6, queda: 6 };
const TOTAL_DE_COLUNAS = Object.values(COLUNAS_DO_BICHO).reduce((a, b) => a + b);
const ARQUIVOS = { andar: "walk", parado: "idle", corte: "slash", queda: "hurt" };
/** Direção no desenho próprio: costas, esquerda, frente; a direita é o espelho da esquerda. */
const aoContrario = (l) => l === 3;
function carimbarQuadro(folha, g, x0, y0, virado) {
  for (let y = 0; y < g.lado; y++) {
    for (let x = 0; x < g.lado; x++) {
      const i = (y * g.lado + x) * 4;
      if (g.pixels[i + 3] < 128) continue;
      const [px, py] = [x0 + (virado ? g.lado - 1 - x : x), y0 + y];
      if (px < 0 || py < 0 || px >= folha.width || py >= folha.height) continue;
      folha.data.set([g.pixels[i], g.pixels[i + 1], g.pixels[i + 2], 255], (py * folha.width + px) * 4);
    }
  }
}

/** Onde está o meio da cabeça em cada quadro, medido na cabeça comum do acervo. */
const ALTO_DA_CABECA = 9;
const meioDaCabeca = Object.fromEntries(
  Object.entries(ARQUIVOS).map(([movimento, arquivo]) => {
    const png = lerImagem("gente", `spritesheets/head/heads/human/male/${arquivo}.png`);
    const linhas = movimento === "queda" ? 1 : DIRECOES;
    return [movimento, Array.from({ length: linhas }, (_, l) => Array.from({ length: COLUNAS_DO_BICHO[movimento] }, (_, q) => {
      let [x0, x1, y0] = [64, -1, 64];
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (png.data[((l * 64 + y) * png.width + q * 64 + x) * 4 + 3]) [x0, x1, y0] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y)];
      return x1 < 0 ? null : [(x0 + x1 + 1) / 2, y0 + ALTO_DA_CABECA + 1];
    }))];
  }),
);

/** Um enfeite de `bestas.ts` numa folha de um movimento, preso à cabeça. `quando` escolhe atrás ou na frente do corpo. */
function folhaDoEnfeite({ enfeite, quando, ...cores }, movimento) {
  const LADO = 128;
  const linhas = movimento === "queda" ? 1 : DIRECOES;
  const folha = nova(LADO * COLUNAS_DO_BICHO[movimento], LADO * linhas);
  for (let l = 0; l < linhas; l++) {
    const dir = movimento === "queda" ? 2 : aoContrario(l) ? 1 : l;
    if (quando && (quando === "frente") !== (dir === 0)) continue;
    for (let q = 0; q < COLUNAS_DO_BICHO[movimento]; q++) {
      const meio = meioDaCabeca[movimento][l][q];
      if (!meio) continue;
      const g = new Gravura(LADO);
      const x = (aoContrario(l) ? 64 - meio[0] : meio[0]) + 32;
      ENFEITES[enfeite]((forma, cor, material) => g.forma(posta(forma, x, meio[1] + 32), cor, material), dir, movimento === "andar" ? q : q * 1.5, cores);
      carimbarQuadro(folha, g, q * LADO, l * LADO, aoContrario(l));
    }
  }
  return folha;
}

async function folhasDaMao({ arma, lado }) {
  const molde = moldeDe(arma);
  if (!molde) throw new Error(`Arma desconhecida: ${arma}`);
  const partes = {};
  for (const movimento of ["andar", "corte"]) {
    const f = await pintarNaMao(molde, movimento === "corte", "lamina");
    const png = nova(f.largura, f.altura);
    png.data.set(f[lado]);
    partes[movimento] = png;
  }
  return partes;
}

const bichos = {};
/** Junta as camadas numa folha com todos os movimentos. */
async function folhaDoBicho(camadas, porte) {
  const partes = [];
  for (const camada of camadas) {
    if (camada.enfeite) {
      if (!ENFEITES[camada.enfeite]) throw new Error(`Enfeite desconhecido: ${camada.enfeite}`);
      partes.push(Object.fromEntries(Object.keys(ARQUIVOS).map((m) => [m, folhaDoEnfeite(camada, m)])));
      continue;
    }
    if (camada.arma) {
      partes.push(await folhasDaMao(camada));
      continue;
    }
    const { pasta } = camada;
    const parte = {};
    for (const [movimento, nome] of Object.entries(ARQUIVOS)) {
      const arquivo = `spritesheets/${pasta}/${nome}.png`;
      if (!existe("gente", arquivo)) {
        if (movimento === "parado" || camada.opcional) continue;
        throw new Error(`Falta ${arquivo}`);
      }
      const png = lerImagem("gente", arquivo);
      for (const [campo, [material, base]] of Object.entries(PALETAS)) if (camada[campo]) recolorir(png, material, camada.base ?? base, camada[campo]);
      if (camada.pele) pintarPele(png, camada.base ?? "light", camada.pele);
      if (camada.pinta) pintarTudo(png, camada.pinta);
      parte[movimento] = png;
    }
    const credito = `${pasta}/walk.png`;
    const c = creditosDaGente.get(credito);
    if (!usados.some((u) => u.nome === credito)) creditar("Inimigos", credito, partir(c?.autores), partir(c?.licencas), partir(c?.links));
    partes.push(parte);
  }
  const base = Math.max(...partes.flatMap((p) => Object.entries(p).map(([m, png]) => png.height / (m === "queda" ? 1 : DIRECOES))));
  const folha = nova(base * TOTAL_DE_COLUNAS, base * DIRECOES);
  for (const parte of partes) {
    let coluna = 0;
    for (const [movimento, quadros] of Object.entries(COLUNAS_DO_BICHO)) {
      // Peça sem desenho parado: vale o primeiro quadro de andar.
      const png = parte[movimento] ?? (movimento === "parado" ? parte.andar : null);
      if (png) {
        const lado = movimento === "queda" ? png.height : png.height / DIRECOES;
        const margem = (base - lado) / 2;
        for (let l = 0; l < DIRECOES; l++) {
          for (let q = 0; q < quadros; q++) {
            const sx = (parte[movimento] ? q : 0) * lado;
            colar(png, folha, sx, movimento === "queda" ? 0 : l * lado, lado, (coluna + q) * base + margem, l * base + margem);
          }
        }
      }
      coluna += quadros;
    }
  }
  if (!porte) return enquadrarBicho(folha, 1);
  // O quadro tem de sair com largura inteira e par, para o meio dele continuar no meio.
  const certo = (Math.round((base * porte) / 2) * 2) / base;
  return enquadrarBicho(ampliar(folha, certo), certo);
}

/** A menor célula em que cabe tudo, sempre com o meio no meio. Passar disso só gasta memória. */
const CELULA_MAIOR = 176;
function enquadrarBicho(folha, porte) {
  const lado = folha.height / DIRECOES;
  let longe = 32;
  for (let y = 0; y < folha.height; y++) {
    for (let x = 0; x < folha.width; x++) {
      if (folha.data[(y * folha.width + x) * 4 + 3]) longe = Math.max(longe, Math.abs((x % lado) + 0.5 - lado / 2), Math.abs((y % lado) + 0.5 - lado / 2));
    }
  }
  const celula = Math.min(CELULA_MAIOR, Math.ceil(longe / 8) * 16);
  const pronta = nova(celula * TOTAL_DE_COLUNAS, celula * DIRECOES);
  const sobra = Math.round((lado - celula) / 2);
  for (let l = 0; l < DIRECOES; l++) {
    for (let q = 0; q < TOTAL_DE_COLUNAS; q++) {
      for (let y = 0; y < celula; y++) {
        for (let x = 0; x < celula; x++) {
          const [sx, sy] = [x + sobra, y + sobra];
          if (sx < 0 || sy < 0 || sx >= lado || sy >= lado) continue;
          const de = ((l * lado + sy) * folha.width + q * lado + sx) * 4;
          folha.data.copy(pronta.data, ((l * celula + y) * pronta.width + q * celula + x) * 4, de, de + 4);
        }
      }
    }
  }
  return { png: pronta, celula, porte };
}

function folhaDaBesta({ celula: lado, desenhar }) {
  const folha = nova(lado * TOTAL_DE_COLUNAS, lado * DIRECOES);
  let coluna = 0;
  for (const [mov, n] of Object.entries(COLUNAS_DO_BICHO)) {
    for (let q = 0; q < n; q++, coluna++) {
      for (let dir = 0; dir < 3; dir++) {
        const g = new Gravura(lado);
        desenhar(g, lado, { dir, mov, q, n });
        carimbarQuadro(folha, g, coluna * lado, dir * lado, false);
        if (dir === 1) carimbarQuadro(folha, g, coluna * lado, 3 * lado, true);
      }
    }
  }
  return enquadrarBicho(folha, 1);
}

/** Do pé até o alto da cabeça, parado e de frente: é onde ficam a barra de vida e o nome. */
function alturaDoBicho({ png, celula, porte }) {
  const pe = celula / 2 + 29 * porte;
  const x0 = COLUNAS_DO_BICHO.andar * celula;
  for (let y = 0; y < celula; y++) for (let x = celula * 0.36; x < celula * 0.64; x++) if (png.data[((2 * celula + y) * png.width + x0 + Math.floor(x)) * 4 + 3]) return Math.round(pe - y);
  return 48;
}
for (const [nome, fazer] of [...Object.entries(BICHOS).map(([n, b]) => [n, () => folhaDoBicho(b.camadas ?? b, b.porte)]), ...Object.entries(BESTAS).map(([n, b]) => [n, () => folhaDaBesta(b)])]) {
  const pronto = await fazer();
  gravar(`bichos/${nome}.png`, pronto.png);
  bichos[nome] = { celula: pronto.celula, porte: Math.round(pronto.porte * 1000) / 1000, alto: alturaDoBicho(pronto) };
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

/** Muda a cor de uma faixa de matizes, como a telha de uma casa, sem mexer no resto. */
function mudarMatiz(png, { faixa: [de, ate], ateBrilho = 1, giro, forca }) {
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) continue;
    const [r, g, b] = [png.data[i] / 255, png.data[i + 1] / 255, png.data[i + 2] / 255];
    const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
    const d = maior - menor;
    const matiz = d === 0 ? 0 : (60 * (maior === r ? (g - b) / d : maior === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 360) % 360;
    const dentro = de < ate ? matiz >= de && matiz <= ate : matiz >= de || matiz <= ate;
    if (d / (maior || 1) < 0.3 || maior > ateBrilho || !dentro) continue;
    const s = (d / maior) * forca;
    const canal = (n) => {
      const k = (n + (matiz + giro) / 60) % 6;
      return Math.round((maior - maior * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
    };
    png.data.set([canal(5), canal(3), canal(1)], i);
  }
}

const recortes = [];
for (const [nome, { arquivo, area, acender = [], inteiro = false, matiz }] of Object.entries(OBJETOS)) {
  const original = abrir(arquivo);
  const [x, y, l, a] = inteiro ? area : aparar(original, area);
  const pedaco = nova(l, a);
  copiar(original, pedaco, x, y, l, a, 0, 0);
  if (matiz) mudarMatiz(pedaco, matiz);
  for (const [jx, jy, jl, ja] of acender) acenderJanela(pedaco, [jx - x + area[0], jy - y + area[1], jl, ja]);
  recortes.push({ nome, png: pedaco });
}
/** Monta um retângulo de qualquer tamanho com um bloco 2x2 de cantos: o miolo sai das metades de dentro. */
function platoDe([largura, altura, pedras]) {
  const { arquivo, topo, pedra, pe, recheio } = BLOCOS_DO_PLATO;
  const png = nova(largura * 32, (altura + pedras) * 32);
  const M = 16;
  const fatia = (n, i) => (i === 0 ? 0 : i === n * 2 - 1 ? 3 : i % 2 ? 1 : 2);
  for (let l = 0; l < (altura + pedras) * 2; l++) {
    for (let c = 0; c < largura * 2; c++) {
      const [fc, fl] = [fatia(largura, c), fatia(altura, l)];
      if (l >= altura * 2) {
        const linha = Math.floor(l / 2) - altura;
        const [bc, bl] = linha === pedras - 1 ? pe : pedra;
        copiar(abrir(arquivo), png, bc * 32 + fc * M, bl * 32 + (l % 2) * M, M, M, c * M, l * M);
      } else if (fc % 3 && fl % 3) copiar(abrir(recheio.arquivo), png, recheio.x + (c % 2) * M, recheio.y + (l % 2) * M, M, M, c * M, l * M);
      else copiar(abrir(arquivo), png, topo[0] * 32 + fc * M, topo[1] * 32 + fl * M, M, M, c * M, l * M);
    }
  }
  return png;
}
for (const [nome, medida] of Object.entries(PLATOS)) recortes.push({ nome, png: platoDe(medida) });

/** Passa para a imagem o que o pincel pintou, sem meio-transparência. */
function carimbar(png, g) {
  for (let i = 0; i < g.pixels.length; i += 4) if (g.pixels[i + 3] >= 128) png.data.set([g.pixels[i], g.pixels[i + 1], g.pixels[i + 2], 255], i);
}
for (const [nome, { lado, desenhar, colar: colagens = [], porCima }] of Object.entries({ ...PROPRIAS, ...LUGARES })) {
  const png = nova(lado, lado);
  const [baixo, cima] = [new Gravura(lado), new Gravura(lado)];
  desenhar(baixo);
  carimbar(png, baixo);
  for (const [arquivo, [bx, by, bl, ba], x, y] of colagens) {
    const pedaco = nova(bl * 32, ba * 32);
    copiar(abrir(arquivo), pedaco, bx * 32, by * 32, bl * 32, ba * 32, 0, 0);
    for (let l = 0; l < ba * 2; l++) for (let c = 0; c < bl * 2; c++) colar(pedaco, png, c * 16, l * 16, 16, x + c * 16, y + l * 16);
  }
  porCima?.(cima);
  carimbar(png, cima);
  const [x, y, l, a] = aparar(png, [0, 0, lado, lado]);
  const aparado = nova(l, a);
  copiar(png, aparado, x, y, l, a, 0, 0);
  recortes.push({ nome, png: VOLUMES[nome] ? darVolume(aparado, VOLUMES[nome], nova) : aparado });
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
const LARGURA = 2048;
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

/** Lava no lugar da água: crosta escura, veios acesos. O desenho se repete de bloco em bloco, sem emenda. */
const LAVA = ["#4a1a1c", "#8a2418", "#c83a16", "#ec5e1c", "#ff8e2e", "#ffc84a"].map(emNumeros);
function virarLava(png, onde) {
  const volta = (n) => Math.sin((n / 32) * Math.PI * 2);
  for (const i of onde) {
    const [x, y] = [(i / 4) % png.width, Math.floor(i / 4 / png.width)];
    // O segundo quadro da água anda um pouco: é o que faz a lava respirar.
    const [tx, ty] = [(x % 32) + Math.floor(x / 64) * 5, y % 32];
    const torto = volta(ty * 2 + 5) * 2.6 + volta(tx + 9) * 2;
    const veio = Math.abs(volta(tx + torto) * 0.9 + volta(ty * 1 + torto * 1.3 + 7) * 0.8 + volta((tx + ty) * 2) * 0.34);
    const claro = claridade(png.data.subarray(i, i + 3)) / 150;
    const nivel = (veio < 0.16 ? 5 : veio < 0.34 ? 4 : veio < 0.7 ? 3 : veio < 1.15 ? 2 : 1) - (claro < 0.5 ? 1 : 0);
    png.data.set(LAVA[Math.max(0, Math.floor(nivel + ((x + y) % 2) * 0.45))], i);
  }
}

/** Tinge a grama, a terra e a água de um chão de verão. Cada uma se reconhece pelo matiz. */
function tingir(png, { grama, terra, agua, lava }) {
  const feitas = new Map();
  const molhadas = new Set();
  const daAgua = [];
  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) continue;
    const chave = png.data.readUIntBE(i, 3);
    let nova = feitas.get(chave);
    if (nova === undefined) {
      const [r, g, b] = [png.data[i] / 255, png.data[i + 1] / 255, png.data[i + 2] / 255];
      const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
      const d = maior - menor;
      const matiz = d === 0 ? 0 : (60 * (maior === r ? (g - b) / d : maior === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 360) % 360;
      const alvo = d < 0.03 ? null : matiz >= 70 && matiz < 172 ? grama : matiz >= 172 && matiz < 250 ? agua : terra;
      if (alvo === agua) molhadas.add(chave);
      if (!alvo) nova = chave;
      else {
        const [m, s, v] = [alvo[0], Math.min(1, (d / maior) * alvo[1]), Math.min(1, maior * alvo[2])];
        const canal = (n) => {
          const k = (n + m / 60) % 6;
          return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
        };
        nova = (canal(5) << 16) | (canal(3) << 8) | canal(1);
      }
      feitas.set(chave, nova);
    }
    if (lava && molhadas.has(chave)) daAgua.push(i);
    else png.data.writeUIntBE(nova, i, 3);
  }
  if (lava) virarLava(png, daAgua);
}
// Uma folha por bioma: separadas, cada uma cabe numa paleta e fica pequena.
mkdirSync(path.join(SAIDA, "chao"), { recursive: true });
const alturas = BLOCOS.map((parte) => abrir(`Terrain/${parte}_autumn.png`).height);
const altura = alturas.reduce((a, b) => a + b, 0);
const linhaInicial = Object.fromEntries(BLOCOS.map((parte, i) => [parte, alturas.slice(0, i).reduce((a, b) => a + b, 0) / 32]));
for (const [nome, { estacao, ...cores }] of Object.entries(CHAO_DOS_BIOMAS)) {
  const folha = nova(512, altura);
  for (const parte of BLOCOS) {
    const original = abrir(`Terrain/${parte}_${estacao}.png`);
    copiar(original, folha, 0, 0, original.width, original.height, 0, linhaInicial[parte] * 32);
  }
  if (cores.grama) tingir(folha, cores);
  gravar(`chao/${nome}.png`, folha);
}
gravarJson("blocos.json", { colunas: 16, linhas: altura / 32, linhaInicial, biomas: Object.keys(CHAO_DOS_BIOMAS) });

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

A tela inicial (paisagem, letreiro, dragão e grupo), os ícones e quase todas as armas foram desenhados por código para este jogo. Os movimentos das armas seguem os da katana e do cajado do acervo. As letras são a [Jersey 10](https://fonts.google.com/specimen/Jersey+10) e a [Jersey 15](https://fonts.google.com/specimen/Jersey+15), com licença OFL.

| Parte | Arquivo de origem | Licença | Autores | Links |
| --- | --- | --- | --- | --- |
${tabela.join("\n")}
`,
);
console.log(`${Object.keys(gente).length} peças, ${recortes.length} recortes de cenário, ${usados.length} créditos.`);
