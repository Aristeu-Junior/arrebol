import { sorteio } from "@arrebol/shared";

export { sorteio };

/** Desenha pixel por pixel, sem suavização, sobre um canvas comum. */
export type Cor = string;
export type Ponto = readonly [x: number, y: number];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Limiar entre 0 e 1 do pontilhado ordenado, o truque clássico para misturar duas cores. */
export function limiar(x: number, y: number): number {
  return ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;
}

/** Linha de relevo suave que se repete sem emenda a cada `largura` pixels. */
export function relevo(largura: number, semente: number, ondas: ReadonlyArray<readonly [ciclos: number, altura: number]>) {
  const acaso = sorteio(semente);
  const fases = ondas.map(() => acaso() * Math.PI * 2);
  return (x: number) =>
    ondas.reduce(
      (soma, [ciclos, altura], i) => soma + Math.sin((x / largura) * Math.PI * 2 * ciclos + (fases[i] ?? 0)) * altura,
      0,
    );
}

export class Pincel {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly largura: number,
    readonly altura: number,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = largura;
    this.canvas.height = altura;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("O navegador não oferece canvas 2D.");
    this.ctx = ctx;
  }

  ret(x: number, y: number, largura: number, altura: number, cor: Cor) {
    this.ctx.fillStyle = cor;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(largura), Math.round(altura));
  }

  ponto(x: number, y: number, cor: Cor) {
    this.ret(x, y, 1, 1, cor);
  }

  disco(cx: number, cy: number, raioX: number, cor: Cor, raioY = raioX) {
    for (let y = Math.floor(cy - raioY); y <= cy + raioY; y++) {
      const dy = (y + 0.5 - cy) / raioY;
      if (Math.abs(dy) >= 1) continue;
      const meia = Math.sqrt(1 - dy * dy) * raioX;
      const inicio = Math.round(cx - meia);
      this.ret(inicio, y, Math.round(cx + meia) - inicio, 1, cor);
    }
  }

  poligono(pontos: readonly Ponto[], cor: Cor) {
    const ys = pontos.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const meio = y + 0.5;
      const cortes: number[] = [];
      pontos.forEach(([x1, y1], i) => {
        const [x2, y2] = pontos[(i + 1) % pontos.length] ?? [x1, y1];
        if (y1 <= meio !== y2 <= meio) cortes.push(x1 + ((meio - y1) / (y2 - y1)) * (x2 - x1));
      });
      cortes.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cortes.length; i += 2) {
        const de = Math.round(cortes[i] ?? 0);
        this.ret(de, y, Math.round(cortes[i + 1] ?? 0) - de, 1, cor);
      }
    }
  }

  /** Traço que engrossa ou afina de uma ponta à outra. */
  traco(pontos: readonly Ponto[], raioInicial: number, raioFinal: number, cor: Cor) {
    const trechos = pontos.length - 1;
    for (let i = 0; i < trechos; i++) {
      const [x1, y1] = pontos[i] ?? [0, 0];
      const [x2, y2] = pontos[i + 1] ?? [0, 0];
      const passos = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2) || 1;
      for (let p = 0; p <= passos; p++) {
        const t = p / passos;
        const raio = raioInicial + (raioFinal - raioInicial) * ((i + t) / trechos);
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        if (raio < 1) this.ponto(x, y, cor);
        else this.disco(x, y, raio, cor);
      }
    }
  }

  /** Desenha a partir de um mapa de letras, onde cada letra é uma cor da paleta. */
  mapa(linhas: readonly string[], paleta: Readonly<Record<string, Cor>>, x0 = 0, y0 = 0) {
    linhas.forEach((linha, y) => {
      [...linha].forEach((letra, x) => {
        const cor = paleta[letra];
        if (cor) this.ponto(x0 + x, y0 + y, cor);
      });
    });
  }

  /** Recorta o que já foi desenhado para sobrar só onde `manter` disser. */
  pintarSobre(cor: (x: number, y: number) => Cor | null) {
    const dados = this.ctx.getImageData(0, 0, this.largura, this.altura).data;
    for (let y = 0; y < this.altura; y++) {
      for (let x = 0; x < this.largura; x++) {
        if ((dados[(y * this.largura + x) * 4 + 3] ?? 0) === 0) continue;
        const nova = cor(x, y);
        if (nova) this.ponto(x, y, nova);
      }
    }
  }

  /** Escreve com letras de pixel, sem as bordas esfumadas que o navegador põe. `y` é a linha em que as letras se apoiam. */
  escrever(texto: string, x: number, y: number, cor: Cor, fonte: string) {
    const folha = new Pincel(this.largura, this.altura);
    folha.ctx.font = fonte;
    folha.ctx.fillStyle = cor;
    folha.ctx.fillText(texto, x, y);
    const dados = folha.ctx.getImageData(0, 0, this.largura, this.altura);
    for (let i = 3; i < dados.data.length; i += 4) dados.data[i] = (dados.data[i] ?? 0) > 127 ? 255 : 0;
    folha.ctx.putImageData(dados, 0, 0);
    this.ctx.drawImage(folha.canvas, 0, 0);
  }

  /** Contorna o desenho com um pixel de borda. */
  contorno(cor: Cor) {
    const dados = this.ctx.getImageData(0, 0, this.largura, this.altura).data;
    const cheio = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.largura && y < this.altura && (dados[(y * this.largura + x) * 4 + 3] ?? 0) > 0;
    for (let y = 0; y < this.altura; y++) {
      for (let x = 0; x < this.largura; x++) {
        if (!cheio(x, y) && (cheio(x - 1, y) || cheio(x + 1, y) || cheio(x, y - 1) || cheio(x, y + 1))) {
          this.ponto(x, y, cor);
        }
      }
    }
  }
}
