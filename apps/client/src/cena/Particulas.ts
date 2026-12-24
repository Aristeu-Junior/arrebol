import * as Phaser from "phaser";
import type { Ponto } from "@arrebol/shared";
import { FIGURAS_DE_CARIMBO } from "../arte/carimbos.ts";
import { ajustes } from "../jogo/ajustes.ts";
import { Enxame, type Jorro } from "./enxame.ts";

const CHAVE = "particulas";
const TAMANHOS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
const LUZES = [8, 12, 18, 26, 38, 54, 76, 108] as const;

/** Uma folha só, em branco: a cor vem depois, por tinta. */
function criarFolha(cena: Phaser.Scene) {
  if (cena.textures.exists(CHAVE)) return;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  if (!c) return;
  const textura = cena.textures.addCanvas(CHAVE, canvas);
  if (!textura) return;
  let [x, y, linha] = [0, 0, 0];
  const lugar = (nome: string, l: number, a: number, desenhar: (x: number, y: number) => void) => {
    if (x + l + 1 > canvas.width) [x, y, linha] = [0, y + linha + 1, 0];
    desenhar(x, y);
    textura.add(nome, 0, x, y, l, a);
    x += l + 1;
    linha = Math.max(linha, a);
  };
  c.fillStyle = "#fff";
  for (const t of TAMANHOS) {
    lugar(`ponto${t}`, t, t, (px, py) => (t < 4 ? c.fillRect(px, py, t, t) : (c.fillRect(px + 1, py, t - 2, t), c.fillRect(px, py + 1, t, t - 2))));
    // Estrela de quatro pontas: o miolo cheio e braços finos.
    const l = t * 2 + 1;
    lugar(`brilho${t}`, l, l, (px, py) => {
      c.globalAlpha = 0.75;
      c.fillRect(px + t, py, 1, l);
      c.fillRect(px, py + t, l, 1);
      c.globalAlpha = 1;
      const m = Math.max(1, Math.floor(t / 2));
      c.fillRect(px + t - m + 1, py + t - m + 1, m * 2 - 1, m * 2 - 1);
    });
    lugar(`risco${t}`, 2, t * 3, (px, py) => c.fillRect(px, py, t > 4 ? 2 : 1, t * 3));
  }
  for (const [nome, { tiras, largura, altura }] of Object.entries(FIGURAS_DE_CARIMBO)) {
    for (const escala of [1, 2, 3]) {
      lugar(`${nome}${escala}`, largura * escala, altura * escala, (px, py) => {
        for (const t of tiras) {
          c.globalAlpha = t.claro ? 1 : 0.86;
          c.fillRect(px + t.x * escala, py + t.y * escala, t.l * escala, escala);
        }
        c.globalAlpha = 1;
      });
    }
  }
  // Luz em degraus, para continuar sendo pixel art.
  LUZES.forEach((d, i) =>
    lugar(`luz${i + 1}`, d, d, (px, py) => {
      for (const [parte, alfa] of [[1, 0.1], [0.78, 0.14], [0.56, 0.2], [0.34, 0.3]] as const) {
        c.globalAlpha = alfa;
        const r = (d / 2) * parte;
        for (let k = 0; k < d; k++) {
          const dy = k + 0.5 - d / 2;
          if (Math.abs(dy) >= r) continue;
          const meia = Math.round(Math.sqrt(r * r - dy * dy));
          c.fillRect(px + d / 2 - meia, py + k, meia * 2, 1);
        }
      }
      c.globalAlpha = 1;
    }),
  );
  textura.refresh();
}

const PROFUNDIDADE = { chao: -13, ar: 1_050_010, luz: 1_050_020 } as const;

/** Partículas na tela. Tudo sai da mesma imagem, em lotes: chão, ar, faíscas e luz. */
export class Particulas {
  private readonly lotes;
  private readonly calmo: boolean;
  private readonly medidas = new Map<string, readonly [number, number]>();

  constructor(cena: Phaser.Scene, calmo: boolean) {
    this.calmo = calmo;
    criarFolha(cena);
    const textura = cena.textures.get(CHAVE);
    for (const nome of textura.getFrameNames()) this.medidas.set(nome, [textura.get(nome).width, textura.get(nome).height]);
    const lote = (profundidade: number, maximo: number, luz: boolean) => {
      const blitter = cena.add.blitter(0, 0, CHAVE).setDepth(profundidade);
      if (luz) blitter.setBlendMode(Phaser.BlendModes.ADD);
      return { blitter, enxame: new Enxame(maximo), bobs: [] as Phaser.GameObjects.Bob[], quadros: [] as string[] };
    };
    this.lotes = { chao: lote(PROFUNDIDADE.chao, 260, false), ar: lote(PROFUNDIDADE.ar, 620, false), faisca: lote(PROFUNDIDADE.luz + 1, 760, false), luz: lote(PROFUNDIDADE.luz, 60, true) };
  }

  soltar(j: Jorro) {
    const quanto = ajustes.ler().particulas;
    if (quanto === 0) return;
    const { chao, ar, faisca, luz } = this.lotes;
    const parte = (this.calmo ? 0.3 : 1) * (quanto === 1 ? 0.45 : 1);
    // Só os clarões somam luz: faísca somada ao chão claro do vale viraria branca, sem cor nenhuma.
    (j.chao ? chao : j.figura === "luz" ? luz : j.luz ? faisca : ar).enxame.soltar(parte === 1 ? j : { ...j, quantas: Math.ceil(j.quantas * parte) });
  }

  /** Um clarão que cresce e some. `raio` em pixels. */
  clarao(onde: Ponto, raio: number, cor: number, vida = 240) {
    const t = Math.max(1, LUZES.findIndex((d) => d >= raio * 2) + 1 || LUZES.length);
    this.soltar({ ...onde, quantas: 1, figura: "luz", cores: [0xffffff, cor], vida: [vida, vida], vel: [0, 0], tamanho: [t, Math.max(1, t - 2)], luz: true });
  }

  atualizar(ms: number) {
    for (const lote of Object.values(this.lotes)) {
      const { enxame, blitter, bobs, quadros } = lote;
      enxame.avancar(Math.min(ms, 50));
      const { vivas } = enxame;
      for (let i = 0; i < vivas.length; i++) {
        const p = vivas[i];
        if (!p) continue;
        const u = Math.max(0, p.idade / p.vida);
        const t = Math.round(p.t0 + (p.t1 - p.t0) * u);
        const maximo = p.figura in FIGURAS_DE_CARIMBO ? 3 : 8;
        const quadro = `${p.figura}${Math.max(1, Math.min(maximo, t))}`;
        const bob = bobs[i] ?? (bobs[i] = blitter.create(0, 0, quadro));
        if (quadros[i] !== quadro) {
          bob.setFrame(quadro);
          quadros[i] = quadro;
        }
        const [l, a] = this.medidas.get(quadro) ?? [2, 2];
        bob.setPosition(Math.round(p.x - l / 2), Math.round(p.y - a / 2));
        const n = p.cores.length;
        bob.setTint(p.cores[Math.min(n - 1, Math.floor(u * n))] ?? 0xffffff);
        bob.setAlpha(p.idade < 0 ? 0 : p.alfa * (u > 0.7 ? (1 - u) / 0.3 : 1));
        bob.setVisible(p.idade >= 0);
      }
      for (let i = vivas.length; i < bobs.length; i++) bobs[i]?.setVisible(false);
    }
  }
}
