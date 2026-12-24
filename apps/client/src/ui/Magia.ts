import type { Ponto } from "@arrebol/shared";
import { emTexto } from "../arte/elementos.ts";
import { Enxame } from "../cena/enxame.ts";

const misturar = (cor: number, claro: number) => {
  const c = [16, 8, 0].map((s) => (cor >> s) & 255).map((v) => Math.round(v + (255 - v) * claro));
  return ((c[0] ?? 0) << 16) | ((c[1] ?? 0) << 8) | (c[2] ?? 0);
};

/** As faíscas da árvore: a energia que se junta ao segurar, e o estouro ao aprender. */
export class Magia {
  private readonly enxame = new Enxame(700);
  private readonly ctx: CanvasRenderingContext2D | null;
  private quadro = 0;
  private antes = performance.now();
  private carga: { onde: Ponto; cor: number; parte: number } | null = null;
  private aneis: { onde: Ponto; cor: number; inicio: number; dura: number; ate: number }[] = [];
  private fios: { de: Ponto; ate: Ponto; cor: number; inicio: number }[] = [];
  private readonly calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private readonly tela: HTMLCanvasElement) {
    this.ctx = tela.getContext("2d");
    const passo = () => {
      this.desenhar();
      this.quadro = requestAnimationFrame(passo);
    };
    this.quadro = requestAnimationFrame(passo);
  }

  parar() {
    cancelAnimationFrame(this.quadro);
  }

  private rampa = (cor: number) => [0xffffff, misturar(cor, 0.6), cor, cor, misturar(cor, 0)];

  carregar(onde: Ponto, cor: number, parte: number) {
    this.carga = parte > 0 ? { onde, cor, parte } : null;
  }

  estalar(onde: Ponto, cor: number) {
    this.aneis.push({ onde, cor: 0xffffff, inicio: performance.now(), dura: 260, ate: 46 });
    this.enxame.soltar({ ...onde, quantas: this.calmo ? 6 : 24, cores: this.rampa(cor), vel: [60, 260], freio: 4, vida: [200, 460], tamanho: [4, 1] });
  }

  /** A luz corre do vizinho até o nó novo e ele se abre. */
  acender(de: Ponto, ate: Ponto, cor: number, forca: 1 | 2 | 3) {
    const agora = performance.now();
    this.fios.push({ de, ate, cor, inicio: agora });
    for (let i = 0; i <= forca; i++) this.aneis.push({ onde: ate, cor: i % 2 ? 0xffffff : cor, inicio: agora + 240 + i * 110, dura: 620, ate: 50 + forca * 46 + i * 14 });
    const n = this.calmo ? 14 : 60 * forca;
    this.enxame.soltar({ ...ate, quantas: n, cores: this.rampa(cor), vel: [60, 200 + forca * 130], freio: 2.6, vida: [500, 900 + forca * 260], tamanho: [5, 1], espera: 180 });
    this.enxame.soltar({ ...ate, quantas: Math.round(n / 3), cores: [0xffffff, 0xfff3c8, cor], raio: 26, rumo: -Math.PI / 2, abre: 0.9, vel: [40, 200], gravidade: 90, vida: [700, 1500], tamanho: [3, 1], espera: 300 });
  }

  private desenhar() {
    const { ctx, tela, enxame, carga } = this;
    const agora = performance.now();
    const ms = Math.min(50, agora - this.antes);
    this.antes = agora;
    if (!ctx) return;
    if (carga && !this.calmo) {
      const { onde, cor, parte } = carga;
      enxame.soltar({ ...onde, quantas: 5 + Math.round(parte * 12), cores: [cor, cor, misturar(cor, 0.5), 0xffffff], raio: 110 - parte * 40, borda: true, achata: 1, vel: [0, 0], para: () => onde, vida: [320, 700], tamanho: [2, 5] });
    }
    enxame.avancar(ms);
    ctx.clearRect(0, 0, tela.width, tela.height);
    ctx.globalCompositeOperation = "lighter";
    for (const p of enxame.vivas) {
      if (p.idade < 0) continue;
      const u = p.idade / p.vida;
      const t = Math.max(1, Math.round(p.t0 + (p.t1 - p.t0) * u)) + 1;
      ctx.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      ctx.fillStyle = emTexto(p.cores[Math.min(p.cores.length - 1, Math.floor(u * p.cores.length))] ?? 0xffffff);
      ctx.fillRect(Math.round(p.x - t / 2), Math.round(p.y - t / 2), t, t);
    }
    if (carga) {
      const { onde, cor, parte } = carga;
      const treme = parte * 3;
      const [x, y] = [onde.x + (Math.random() - 0.5) * treme, onde.y + (Math.random() - 0.5) * treme];
      ctx.globalAlpha = 0.25 + 0.4 * parte;
      const luz = ctx.createRadialGradient(x, y, 0, x, y, 30 + 60 * parte);
      luz.addColorStop(0, emTexto(misturar(cor, 0.5)));
      luz.addColorStop(1, "transparent");
      ctx.fillStyle = luz;
      ctx.fillRect(x - 100, y - 100, 200, 200);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = emTexto(misturar(cor, 0.6));
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * parte);
      ctx.stroke();
    }
    this.aneis = this.aneis.filter((a) => agora - a.inicio < a.dura);
    for (const { onde, cor, inicio, dura, ate } of this.aneis) {
      const t = (agora - inicio) / dura;
      if (t < 0) continue;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = emTexto(cor);
      ctx.lineWidth = 12 * (1 - t) + 1;
      ctx.beginPath();
      // O estouro tem seis pontas, como o floco.
      for (let i = 0; i <= 12; i++) {
        const raio = ate * (1 - (1 - t) ** 3) * (i % 2 ? 0.72 : 1);
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(onde.x + Math.cos(a) * raio, onde.y + Math.sin(a) * raio);
      }
      ctx.stroke();
    }
    this.fios = this.fios.filter((f) => agora - f.inicio < 520);
    for (const { de, ate, cor, inicio } of this.fios) {
      const t = (agora - inicio) / 520;
      const [a, b] = [Math.max(0, t * 2 - 1), Math.min(1, t * 2)];
      ctx.globalAlpha = 1;
      for (const [largura, tinta] of [[14, cor], [6, 0xffffff]] as const) {
        ctx.strokeStyle = emTexto(tinta);
        ctx.lineWidth = largura * (1 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(de.x + (ate.x - de.x) * a, de.y + (ate.y - de.y) * a);
        ctx.lineTo(de.x + (ate.x - de.x) * b, de.y + (ate.y - de.y) * b);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}
