import * as Phaser from "phaser";
import {
  type Acerto, dentro, type Elemento, ESQUIVA, type Evento, type Forma, type Habilidade, habilidade, kitDaArma, type Ponto, rumo, rumosDoTiro, voo,
} from "@arrebol/shared";
import { COR_DO_ELEMENTO, emTexto } from "../arte/elementos.ts";
import { desenharNome } from "../arte/letras.ts";
import { type NomeDeSom, sons } from "../arte/som.ts";
import type { ConexaoDoVale } from "../rede/vale.ts";
import type { Luz } from "./Penumbra.ts";

/** Os avisos ficam no chão, embaixo de todo mundo; os números, por cima de tudo. */
const PROFUNDIDADE = { chao: -15, porCima: 1_020_000, numero: 1_150_000, brilho: 1_050_000 } as const;
/** Puxa para o rosa de propósito: vermelho puro sumiria no meio do outono do vale. */
const PERIGO = 0xff1450;
const SOBE_MS = 750;
const ALTURA_DO_TIRO = 18;
/** Distância em que um som ainda se ouve. */
const OUVIDO = 420;

interface Aviso {
  id: string;
  onde: Ponto;
  forma: Forma;
  mira: Ponto;
  inicio: number;
  fim: number;
  elemento: Elemento;
  amigo: boolean;
}

interface Tiro {
  id: string | null;
  origem: Ponto;
  vx: number;
  vy: number;
  distancia: number;
  elemento: Elemento;
  /** No relógio de quem o anima: o da página, para os próprios; o do servidor, para os outros. */
  inicio: number;
  meu: boolean;
  amigo: boolean;
}

interface Varrida {
  onde: Ponto;
  forma: Forma;
  mira: Ponto;
  cor: number;
  inicio: number;
  dura: number;
}

interface Numero {
  desenho: Phaser.GameObjects.Image;
  x: number;
  y: number;
  inicio: number;
  lado: number;
  forte: boolean;
}

/** Tudo o que a luta mostra além dos corpos: avisos no chão, tiros, rastros, números e tremor. */
export class Efeitos {
  private readonly chao: Phaser.GameObjects.Graphics;
  private readonly brilho: Phaser.GameObjects.Graphics;
  /** Repete o contorno do perigo por cima de árvores e casas, para nenhum golpe ficar escondido. */
  private readonly porCima: Phaser.GameObjects.Graphics;
  private readonly fagulhas: Phaser.GameObjects.Particles.ParticleEmitter;
  private avisos: Aviso[] = [];
  private tiros: Tiro[] = [];
  private varridas: Varrida[] = [];
  private numeros: Numero[] = [];
  private forcaDoTremor = 0;
  private readonly calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly vale: ConexaoDoVale,
  ) {
    this.chao = cena.add.graphics().setDepth(PROFUNDIDADE.chao);
    this.porCima = cena.add.graphics().setDepth(PROFUNDIDADE.porCima);
    this.brilho = cena.add.graphics().setDepth(PROFUNDIDADE.brilho);
    if (!cena.textures.exists("fagulha")) {
      const g = cena.make.graphics({}, false);
      g.fillStyle(0xffffff, 1).fillRect(0, 0, 2, 2);
      g.generateTexture("fagulha", 2, 2);
      g.destroy();
    }
    this.fagulhas = cena.add
      .particles(0, 0, "fagulha", { emitting: false, lifespan: { min: 180, max: 460 }, speed: { min: 30, max: 130 }, alpha: { start: 1, end: 0 }, gravityY: 90 })
      .setDepth(PROFUNDIDADE.brilho + 1);
  }

  private get eu(): Ponto {
    return this.vale.eu?.posicao ?? { x: 0, y: 0 };
  }

  som(nome: NomeDeSom, onde: Ponto, volume = 1) {
    const longe = Math.hypot(onde.x - this.eu.x, onde.y - this.eu.y);
    sons.tocar(nome, volume * Math.max(0, 1 - longe / OUVIDO));
  }

  tremer(forca: number) {
    if (!this.calmo) this.forcaDoTremor = Math.max(this.forcaDoTremor, forca);
  }

  /** Quanto a câmera sai do lugar neste quadro, em pixels inteiros. */
  desvioDaCamera(): Ponto {
    const f = this.forcaDoTremor;
    if (f < 0.5) return { x: 0, y: 0 };
    return { x: Math.round((Math.random() - 0.5) * 2 * f), y: Math.round((Math.random() - 0.5) * 2 * f) };
  }

  /** O próprio golpe aparece na hora; o servidor só confirma o dano. */
  meuGolpe({ fase, qual, arma, mira, de }: Acerto) {
    const aqui = { ...this.eu };
    if (qual === ESQUIVA) return this.som("esquiva", aqui);
    const nome = kitDaArma(arma)[qual];
    if (!nome) return;
    const h = habilidade(nome);
    if (fase === "acerto") this.mostrarGolpe(h, aqui, mira, de, true);
  }

  private mostrarGolpe(h: Habilidade, aqui: Ponto, mira: Ponto, de: Ponto, meu: boolean) {
    const { alcance, elemento } = h;
    const cor = COR_DO_ELEMENTO[elemento];
    const agora = performance.now();
    if (alcance.tipo === "area") {
      const circulo = alcance.forma.tipo === "circulo";
      this.varridas.push({ onde: aqui, forma: alcance.forma, mira, cor, inicio: agora, dura: circulo ? 220 : 150 });
      this.som(elemento === "luz" ? "luz" : h.dano > 18 ? "pesado" : "corte", aqui);
      if (elemento !== "fisico") this.estourar({ x: aqui.x + rumo(mira).x * 30, y: aqui.y + rumo(mira).y * 30 - 8 }, cor, 14);
    } else if (alcance.tipo === "rastro") {
      const forma = { tipo: "linha", comprimento: Math.hypot(aqui.x - de.x, aqui.y - de.y), largura: 14 } as const;
      this.varridas.push({ onde: de, forma, mira, cor, inicio: agora, dura: 200 });
      this.som("pesado", aqui);
    } else if (alcance.tipo === "projetil") {
      this.som(elemento === "gelo" ? "gelo" : elemento === "raio" ? "magia" : "disparo", aqui);
      // Os tiros dos outros chegam pelo servidor, com a distância certa.
      if (!meu) return;
      for (const { x, y } of rumosDoTiro(mira, alcance.quantos, alcance.leque)) {
        this.tiros.push({
          id: null, origem: aqui, vx: x * alcance.velocidade, vy: y * alcance.velocidade, distancia: voo(this.vale.mapa, aqui, { x, y }, alcance.distancia),
          elemento, inicio: agora, meu: true, amigo: true,
        });
      }
    } else {
      this.som(elemento === "natureza" ? "disparo" : "magia", aqui);
      if (!meu) return;
      const parte = Math.min(1, alcance.distancia / (Math.hypot(mira.x, mira.y) || 1));
      const la = this.vale.agoraLa();
      this.avisos.push({
        id: `meu${agora}`, onde: { x: aqui.x + mira.x * parte, y: aqui.y + mira.y * parte }, forma: { tipo: "circulo", raio: alcance.raio }, mira,
        inicio: la, fim: la + alcance.demora * 1000, elemento, amigo: true,
      });
    }
  }

  /** Acontecimentos que chegaram do servidor. */
  receber(e: Evento) {
    const { vale } = this;
    const onde = { x: e.x, y: e.y };
    switch (e.t) {
      case "golpe": {
        if (e.de === vale.id) return;
        if (e.qual === ESQUIVA) return this.som("esquiva", onde, 0.5);
        const nome = kitDaArma(e.arma)[e.qual];
        if (!nome) return;
        const h = habilidade(nome);
        const mira = { x: e.mx, y: e.my };
        // O corpo dos outros anda um pouco atrás do servidor; o clarão espera o braço descer.
        this.cena.time.delayedCall((h.acerto / 60) * 1000, () => this.mostrarGolpe(h, onde, mira, onde, false));
        return;
      }
      case "aviso":
        if (e.de === vale.id) return;
        this.avisos.push({ id: e.id, onde, forma: e.forma, mira: { x: e.mx, y: e.my }, inicio: e.inicio, fim: e.fim, elemento: e.elemento, amigo: e.amigo });
        return;
      case "cancela":
        this.avisos = this.avisos.filter((a) => a.id !== e.id);
        return;
      case "projetil": {
        // O próprio tiro já está voando: só ganha o nome que o servidor deu a ele.
        const meu = e.de === vale.id ? this.tiros.find((t) => t.meu && t.id === null) : undefined;
        if (meu) meu.id = e.id;
        else if (e.de !== vale.id) {
          this.tiros.push({ id: e.id, origem: onde, vx: e.vx, vy: e.vy, distancia: e.distancia, elemento: e.elemento, inicio: e.inicio, meu: false, amigo: e.amigo });
          if (!e.amigo) this.som("magia", onde, 0.7);
        }
        return;
      }
      case "some":
        this.tiros = this.tiros.filter((t) => t.id !== e.id);
        this.estourar({ x: e.x, y: e.y - ALTURA_DO_TIRO }, 0xffeccf, 6);
        return;
      case "cura":
        if (e.em === vale.id) {
          this.escrever(`+${e.quanto}`, "#8fe388", onde, false);
          this.som("cura", onde);
        }
        return;
      default:
    }
  }

  /** Número que salta de quem apanhou. Só o que a pessoa causou ou sofreu, para não virar uma nuvem. */
  dano(e: Extract<Evento, { t: "dano" }>, onde: Ponto) {
    const meu = e.de === this.vale.id;
    const emMim = e.em === this.vale.id;
    const cor = COR_DO_ELEMENTO[e.elemento];
    if (!e.continuo) this.estourar({ x: onde.x, y: onde.y - 20 }, emMim ? 0xff7a6b : cor, e.critico ? 16 : 8);
    if (emMim) {
      this.escrever(`-${e.quanto}`, "#ff7a6b", onde, !e.continuo);
      if (!e.continuo) {
        this.som("ferido", onde);
        this.tremer(Math.min(5, 1.5 + e.quanto / 8));
      }
      return;
    }
    if (!e.continuo) this.som(e.critico ? "critico" : "impacto", onde, meu ? 1 : 0.45);
    if (!meu) return;
    const sinal = e.critico ? "!" : e.relacao === 1 ? " fraco!" : e.relacao === -1 ? " resiste" : "";
    this.escrever(`${e.quanto}${sinal}`, e.critico ? "#ffd84a" : e.relacao === -1 ? "#a894b0" : emTexto(cor), onde, e.critico || e.relacao === 1);
    if (e.critico) this.tremer(2);
  }

  atualizar(delta: number): Luz[] {
    this.forcaDoTremor = Math.max(0, this.forcaDoTremor - delta / 28);
    const agora = performance.now();
    this.desenharAvisos();
    this.brilho.clear();
    this.desenharVarridas(agora);
    const luzes = this.desenharTiros(agora);
    this.numeros = this.numeros.filter((n) => {
      const t = (agora - n.inicio) / SOBE_MS;
      if (t >= 1) {
        const { key } = n.desenho.texture;
        n.desenho.destroy();
        this.cena.textures.remove(key);
        return false;
      }
      // Salta rápido e assenta; some no fim.
      const sobe = (1 - (1 - t) ** 3) * (n.forte ? 30 : 22);
      n.desenho.setPosition(Math.round(n.x + n.lado * t * 10 - n.desenho.width / 2), Math.round(n.y - sobe)).setAlpha(t > 0.7 ? (1 - t) / 0.3 : 1);
      return true;
    });
    return luzes;
  }

  destruir() {
    for (const { desenho } of this.numeros) {
      const { key } = desenho.texture;
      desenho.destroy();
      this.cena.textures.remove(key);
    }
    this.numeros = [];
  }

  estourar({ x, y }: Ponto, cor: number, quantas: number) {
    this.fagulhas.setParticleTint(cor);
    this.fagulhas.explode(this.calmo ? Math.ceil(quantas / 3) : quantas, x, y);
  }

  private escrever(texto: string, cor: string, onde: Ponto, forte: boolean) {
    const chave = `numero:${++contador}`;
    this.cena.textures.addCanvas(chave, desenharNome(texto, cor));
    const desenho = this.cena.add.image(0, 0, chave).setOrigin(0).setDepth(PROFUNDIDADE.numero + contador);
    // Números seguidos no mesmo lugar abrem para os lados.
    const lado = ((contador % 3) - 1) * 1.4;
    this.numeros.push({ desenho, x: onde.x + lado * 6, y: onde.y - 62, inicio: performance.now(), lado, forte });
  }

  private tracar(g: Phaser.GameObjects.Graphics, forma: Forma, { x, y }: Ponto, mira: Ponto, parte: number, contorno: boolean) {
    if (forma.tipo === "circulo") {
      if (contorno) g.strokeCircle(x, y, forma.raio * parte);
      else g.fillCircle(x, y, forma.raio * parte);
      return;
    }
    const { x: rx, y: ry } = rumo(mira);
    if (forma.tipo === "cone") {
      const [meio, metade] = [Math.atan2(ry, rx), (forma.abertura * Math.PI) / 360];
      g.slice(x, y, forma.alcance * parte, meio - metade, meio + metade);
      if (contorno) g.strokePath();
      else g.fillPath();
      return;
    }
    const [lx, ly] = [(-ry * forma.largura) / 2, (rx * forma.largura) / 2];
    const [fx, fy] = [x + rx * forma.comprimento * parte, y + ry * forma.comprimento * parte];
    const canto = (cx: number, cy: number) => new Phaser.Math.Vector2(cx, cy);
    const cantos = [canto(x + lx, y + ly), canto(fx + lx, fy + ly), canto(fx - lx, fy - ly), canto(x - lx, y - ly)];
    if (contorno) g.strokePoints(cantos, true, true);
    else g.fillPoints(cantos, true, true);
  }

  /** A área toda aparece logo, clara; uma mancha mais forte cresce de dentro e a completa no instante do golpe. */
  private desenharAvisos() {
    const la = this.vale.agoraLa();
    this.chao.clear();
    this.porCima.clear();
    this.avisos = this.avisos.filter((a) => {
      if (la >= a.fim) {
        this.terminarAviso(a);
        return false;
      }
      const parte = Phaser.Math.Clamp((la - a.inicio) / (a.fim - a.inicio), 0, 1);
      const cor = a.amigo ? COR_DO_ELEMENTO[a.elemento] : PERIGO;
      const quase = !a.amigo && a.fim - la < 130;
      this.chao.fillStyle(cor, a.amigo ? 0.14 : 0.34);
      this.tracar(this.chao, a.forma, a.onde, a.mira, 1, false);
      this.chao.fillStyle(quase ? 0xffe0c0 : cor, a.amigo ? 0.22 : quase ? 0.75 : 0.55);
      this.tracar(this.chao, a.forma, a.onde, a.mira, parte, false);
      if (a.amigo) {
        this.chao.lineStyle(1, cor, 0.6);
        this.tracar(this.chao, a.forma, a.onde, a.mira, 1, true);
      } else {
        this.chao.lineStyle(3, PERIGO, 1);
        this.tracar(this.chao, a.forma, a.onde, a.mira, 1, true);
        this.porCima.lineStyle(1, 0xffd9e2, 0.9);
        this.tracar(this.porCima, a.forma, a.onde, a.mira, 1, true);
      }
      return true;
    });
  }

  private terminarAviso({ onde, forma, mira, elemento, amigo }: Aviso) {
    const cor = COR_DO_ELEMENTO[elemento];
    this.varridas.push({ onde, forma, mira, cor: amigo ? cor : 0xffb08a, inicio: performance.now(), dura: 190 });
    if (forma.tipo !== "circulo") return this.som("pesado", onde, 0.7);
    this.som("explosao", onde, 0.8);
    for (let i = 0; i < 5; i++) {
      const angulo = (i / 5) * Math.PI * 2;
      this.estourar({ x: onde.x + Math.cos(angulo) * forma.raio * 0.5, y: onde.y + Math.sin(angulo) * forma.raio * 0.5 - 6 }, cor, 9);
    }
    if (dentro({ tipo: "circulo", raio: 220 }, onde, mira, this.eu, 0)) this.tremer(3);
  }

  private desenharVarridas(agora: number) {
    this.varridas = this.varridas.filter(({ onde, forma, mira, cor, inicio, dura }) => {
      const t = (agora - inicio) / dura;
      if (t >= 1) return false;
      const alfa = [0.7, 0.45, 0.2][Math.floor(t * 3)] ?? 0.2;
      const g = this.brilho;
      if (forma.tipo === "cone") {
        // Uma meia-lua que varre o arco de um lado ao outro.
        const { x, y } = rumo(mira);
        const [meio, metade] = [Math.atan2(y, x), (forma.abertura * Math.PI) / 360];
        const ate = meio - metade + 2 * metade * Math.min(1, t * 1.6);
        const desde = Math.max(meio - metade, ate - metade * 1.3);
        for (const [raio, grossura] of [[0.82, 5], [0.94, 3]] as const) {
          g.lineStyle(grossura, cor, alfa);
          g.beginPath();
          g.arc(onde.x, onde.y - 14, forma.alcance * raio, desde, ate);
          g.strokePath();
        }
      } else if (forma.tipo === "circulo") {
        g.lineStyle(4, cor, alfa).strokeCircle(onde.x, onde.y - 4, forma.raio * (0.45 + 0.55 * t));
        g.lineStyle(2, 0xffffff, alfa * 0.8).strokeCircle(onde.x, onde.y - 4, forma.raio * (0.35 + 0.55 * t));
      } else {
        g.fillStyle(cor, alfa * 0.8);
        this.tracar(g, { ...forma, largura: forma.largura * (1 - t) }, { x: onde.x, y: onde.y - 12 }, mira, 1, false);
      }
      return true;
    });
  }

  private desenharTiros(agora: number): Luz[] {
    const la = this.vale.agoraLa();
    const luzes: Luz[] = [];
    this.tiros = this.tiros.filter((tiro) => {
      const segundos = ((tiro.meu ? agora : la) - tiro.inicio) / 1000;
      const velocidade = Math.hypot(tiro.vx, tiro.vy);
      if (segundos * velocidade >= tiro.distancia) return false;
      if (segundos < 0) return true;
      const x = Math.round(tiro.origem.x + tiro.vx * segundos);
      const y = Math.round(tiro.origem.y + tiro.vy * segundos) - ALTURA_DO_TIRO;
      const [dx, dy] = [tiro.vx / velocidade, tiro.vy / velocidade];
      const cor = COR_DO_ELEMENTO[tiro.elemento];
      const g = this.brilho;
      if (tiro.amigo && tiro.elemento !== "raio") {
        // Flecha ou lança: haste, ponta e rastro.
        const lanca = tiro.elemento === "gelo";
        g.lineStyle(lanca ? 3 : 2, lanca ? cor : 0x7a4a25, 1).lineBetween(x - dx * 13, y - dy * 13, x, y);
        g.lineStyle(lanca ? 5 : 3, lanca ? 0xe8f8ff : 0xe6e2da, 1).lineBetween(x - dx * 4, y - dy * 4, x, y);
        g.lineStyle(1, cor, 0.35).lineBetween(x - dx * 32, y - dy * 32, x - dx * 13, y - dy * 13);
      } else {
        const pulso = Math.floor(agora / 70) % 2;
        const raio = tiro.amigo ? 4 : 6;
        g.fillStyle(cor, 0.35).fillCircle(x - dx * 9, y - dy * 9, raio - 1);
        g.fillStyle(cor, 0.9).fillCircle(x, y, raio + pulso);
        g.fillStyle(0xfffbe0, 1).fillCircle(x, y, raio - 3 + pulso);
        // Sombra no chão, para dar para medir onde o tiro passa.
        this.chao.fillStyle(tiro.amigo ? 0x17112b : PERIGO, 0.4).fillEllipse(x, y + ALTURA_DO_TIRO, 12, 6);
        luzes.push({ x, y, raio: 40, cor: "fogo", fase: 0 });
      }
      return true;
    });
    return luzes;
  }
}

let contador = 0;
