import type { Aparencia, Raca } from "@arrebol/shared";
import { cabecasEm, folhasDoAdorno, PESCOCO } from "./adornos.ts";
import { adornosDe, armaNaMao, corDoMaterial, type Material, type Peca, pecasDe, recolorir, tabelaDeCores } from "./camadas.ts";
import { estampar, recebeEstampa } from "./estampas.ts";
import fichas from "./gerado/gente.json";
import paletas from "./gerado/paletas.json";
import { folhasNaMao, LADO_DA_MAO } from "./naMao.ts";

const enderecos = import.meta.glob<string>("./gerado/gente/*.png", { query: "?url", import: "default", eager: true });

/** Folha do boneco: 9 quadros andando e 2 parado, nas linhas cima, esquerda, baixo e direita. */
export const COLUNAS = 11;
export const LINHAS = 4;
const CORPO = 64;
/** Fileiras tiradas das pernas e do tronco das raças baixas, contadas a partir do topo do quadro. */
const CORTES: Partial<Record<Raca, readonly number[]>> = { anao: [57, 54, 51, 45, 42], goblin: [57, 55, 53, 51, 49, 46, 44, 42, 40] };

/** Movimentos de luta. Cada um é uma folha à parte, montada só quando alguém precisa. */
export const GOLPES = {
  corte: { quadros: 6, linhas: 4 },
  estocada: { quadros: 8, linhas: 4 },
  disparo: { quadros: 13, linhas: 4 },
  /** Cair só existe de frente. */
  queda: { quadros: 6, linhas: 1 },
} as const;
export type Golpe = keyof typeof GOLPES;
export type Movimento = "andar" | Golpe;

interface Camada {
  z: number;
  arquivo: string;
  celula: number;
  material?: string | null;
  base?: string;
  /** De que paleta é o desenho original, quando não é a do material. */
  paleta?: string;
  golpes: Partial<Record<Golpe, { arquivo: string; celula: number }>>;
}

export interface Boneco {
  chave: string;
  canvas: HTMLCanvasElement;
  /** Lado de cada quadro: 64, ou mais quando a arma sai do quadro comum. */
  celula: number;
  quadros: number;
  linhas: number;
}

const imagens = new Map<string, Promise<HTMLImageElement>>();

function carregar(arquivo: string): Promise<HTMLImageElement> {
  let pedido = imagens.get(arquivo);
  if (!pedido) {
    const endereco = enderecos[`./gerado/gente/${arquivo}`];
    pedido = new Promise<HTMLImageElement>((ok, falhou) => {
      if (!endereco) return falhou(new Error(`Peça sem arquivo: ${arquivo}`));
      const imagem = new Image();
      imagem.onload = () => ok(imagem);
      imagem.onerror = () => {
        // Esquece a falha para a próxima troca de roupa poder tentar de novo.
        imagens.delete(arquivo);
        falhou(new Error(`Não consegui carregar ${arquivo}`));
      };
      imagem.src = endereco;
    });
    imagens.set(arquivo, pedido);
  }
  return pedido;
}

function folha(largura: number, altura: number) {
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("O navegador não oferece canvas 2D.");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function pintar(ctx: CanvasRenderingContext2D, camada: Camada, aparencia: Aparencia, peca: Peca, movimento: Movimento) {
  if (!camada.material) return;
  const [nomeDaPaleta, cor] = corDoMaterial(camada.material as Material, aparencia, peca);
  const paleta = paletas[nomeDaPaleta];
  const original = camada.paleta ? paletas[camada.paleta as keyof typeof paletas] : paleta;
  const [de, para] = [(original.cores as Record<string, string[]>)[camada.base ?? original.base], (paleta.cores as Record<string, string[]>)[cor]];
  const estampas = recebeEstampa(camada.material) ? (peca.estampas ?? []) : [];
  if (!de || !para || (de === para && estampas.length === 0)) return;
  const { width, height } = ctx.canvas;
  const dados = ctx.getImageData(0, 0, width, height);
  recolorir(dados.data, tabelaDeCores(de, para));
  for (const pedido of estampas) estampar(dados.data, { largura: width, celula: camada.celula, cabecas: cabecasEm(movimento), rampa: para, pedido, pescoco: PESCOCO });
  ctx.putImageData(dados, 0, 0);
}

/** Anão e goblin são o mesmo corpo com algumas fileiras a menos; assim toda roupa já serve neles. */
function encurtar(original: HTMLCanvasElement, fileiras: readonly number[], celula: number, linhas: number): HTMLCanvasElement {
  const { canvas, ctx } = folha(original.width, original.height);
  const margem = (celula - CORPO) / 2;
  const cortes = fileiras.map((y) => y + margem);
  for (let linha = 0; linha < linhas; linha++) {
    let destino = celula - 1;
    for (let y = celula - 1; y >= 0; y--) {
      if (cortes.includes(y)) continue;
      ctx.drawImage(original, 0, linha * celula + y, original.width, 1, 0, linha * celula + destino, original.width, 1);
      destino -= 1;
    }
  }
  return canvas;
}

const doMeio = (qual: "metal" | "tecido", nome: string): string => {
  const cores = (paletas[qual].cores as Record<string, string[]>)[nome];
  return cores?.[Math.floor(cores.length * 0.6)] ?? "#9a9ab0";
};
const adornados = new Map<string, readonly { z: number; folha: HTMLCanvasElement; lado: number }[]>();
const GUARDAR = 40;

/** Os adornos da roupa já em folhas. Os últimos usados ficam prontos: uma multidão veste muita coisa igual. */
function folhasDosAdornos(aparencia: Aparencia, movimento: Movimento) {
  return adornosDe(aparencia, doMeio).flatMap((adorno) => {
    const chave = `${movimento} ${Object.values(adorno).join(" ")}`;
    let prontas = adornados.get(chave);
    adornados.delete(chave);
    prontas ??= folhasDoAdorno(adorno, movimento).map(({ z, pixels, largura, altura }) => {
      const { canvas, ctx } = folha(largura, altura);
      ctx.putImageData(new ImageData(pixels, largura), 0, 0);
      return { z, folha: canvas, lado: CORPO };
    });
    adornados.set(chave, prontas);
    for (const antiga of adornados.keys()) {
      if (adornados.size <= GUARDAR) break;
      adornados.delete(antiga);
    }
    return prontas;
  });
}

export const chaveDe = (a: Aparencia, movimento: Movimento = "andar") => `boneco:${movimento}:${Object.values(a).join(".")}`;

export async function montarBoneco(aparencia: Aparencia, movimento: Movimento = "andar"): Promise<Boneco> {
  const todas = fichas as unknown as Record<string, { m: Camada[]; f: Camada[] }>;
  const { quadros, linhas } = movimento === "andar" ? { quadros: COLUNAS, linhas: LINHAS } : GOLPES[movimento];
  const camadas = pecasDe(aparencia)
    .flatMap((peca) => {
      const ficha = todas[peca.nome];
      if (!ficha) throw new Error(`Peça desconhecida: ${peca.nome}`);
      return ficha[aparencia.corpo].map((camada) => ({ ...camada, peca }));
    })
    .flatMap((camada) => {
      if (movimento === "andar") return [camada];
      const golpe = camada.golpes[movimento];
      return golpe ? [{ ...camada, ...golpe }] : [];
    })
    .sort((a, b) => a.z - b.z);
  const prontas = await Promise.all(camadas.map((camada) => carregar(camada.arquivo)));

  const arma = armaNaMao(aparencia);
  const naMao = arma && (await folhasNaMao(arma.molde, movimento));
  const celula = Math.max(...camadas.map((c) => c.celula), naMao ? LADO_DA_MAO : 0);
  const final = folha(celula * quadros, celula * linhas);
  /** Põe uma folha sobre as outras, com os quadros centrados quando têm tamanhos diferentes. */
  const colar = (canvas: HTMLCanvasElement, lado: number) => {
    const margem = (celula - lado) / 2;
    if (margem === 0) return void final.ctx.drawImage(canvas, 0, 0);
    for (let l = 0; l < linhas; l++) for (let c = 0; c < quadros; c++) final.ctx.drawImage(canvas, c * lado, l * lado, lado, lado, c * celula + margem, l * celula + margem, lado, lado);
  };
  // A arma feita na forja e os adornos da roupa entram no meio das outras camadas, atrás e na frente do corpo.
  const daForja = [{ z: 9, folha: naMao?.tras, lado: celula }, { z: 140, folha: naMao?.frente, lado: celula }, ...folhasDosAdornos(aparencia, movimento)].sort((a, b) => a.z - b.z);
  const porArma = (ate: number) => {
    while (daForja[0] && daForja[0].z <= ate) {
      const { folha: pronta, lado = celula } = daForja.shift() ?? {};
      if (pronta) colar(pronta, lado);
    }
  };
  camadas.forEach((camada, i) => {
    porArma(camada.z);
    const imagem = prontas[i];
    if (!imagem) return;
    const { canvas, ctx } = folha(imagem.width, imagem.height);
    ctx.drawImage(imagem, 0, 0);
    pintar(ctx, camada, aparencia, camada.peca, movimento);
    colar(canvas, camada.celula);
  });
  porArma(Infinity);
  const fileiras = CORTES[aparencia.raca];
  const canvas = fileiras ? encurtar(final.canvas, fileiras, celula, linhas) : final.canvas;
  return { chave: chaveDe(aparencia, movimento), canvas, celula, quadros, linhas };
}
