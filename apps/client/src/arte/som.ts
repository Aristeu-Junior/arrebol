const CHAVE = "arrebol.som";

type Onda = { onda: OscillatorType; de: number; para: number; dura: number; volume: number; espera?: number };
type Chiado = { chiado: BiquadFilterType; de: number; para: number; dura: number; volume: number; espera?: number };

/** Cada som é uma soma de tons e chiados curtos, feitos na hora: não há arquivos para baixar. */
const SONS = {
  corte: [{ chiado: "bandpass", de: 2600, para: 700, dura: 0.12, volume: 0.5 }],
  pesado: [{ chiado: "bandpass", de: 1500, para: 300, dura: 0.2, volume: 0.7 }],
  disparo: [{ onda: "triangle", de: 620, para: 170, dura: 0.09, volume: 0.35 }, { chiado: "highpass", de: 1800, para: 3200, dura: 0.08, volume: 0.2 }],
  magia: [{ onda: "sawtooth", de: 880, para: 260, dura: 0.12, volume: 0.13 }, { onda: "sine", de: 1300, para: 500, dura: 0.16, volume: 0.2 }],
  gelo: [{ onda: "sine", de: 2100, para: 1100, dura: 0.18, volume: 0.22 }, { onda: "sine", de: 2800, para: 1500, dura: 0.14, volume: 0.12, espera: 0.03 }],
  luz: [{ onda: "sine", de: 520, para: 1040, dura: 0.22, volume: 0.25 }, { onda: "sine", de: 780, para: 1560, dura: 0.22, volume: 0.15 }],
  impacto: [{ chiado: "lowpass", de: 900, para: 160, dura: 0.09, volume: 0.8 }, { onda: "sine", de: 170, para: 70, dura: 0.1, volume: 0.6 }],
  critico: [
    { chiado: "lowpass", de: 1600, para: 200, dura: 0.12, volume: 0.9 }, { onda: "sine", de: 220, para: 60, dura: 0.14, volume: 0.7 },
    { onda: "triangle", de: 1250, para: 900, dura: 0.12, volume: 0.2 },
  ],
  esquiva: [{ chiado: "highpass", de: 900, para: 2600, dura: 0.16, volume: 0.28 }],
  ferido: [{ onda: "square", de: 210, para: 85, dura: 0.16, volume: 0.22 }, { chiado: "lowpass", de: 700, para: 150, dura: 0.12, volume: 0.6 }],
  caiu: [{ onda: "triangle", de: 330, para: 45, dura: 0.8, volume: 0.4 }],
  explosao: [{ chiado: "lowpass", de: 1300, para: 70, dura: 0.5, volume: 1 }, { onda: "sine", de: 110, para: 34, dura: 0.4, volume: 0.8 }],
  derrota: [{ onda: "sawtooth", de: 240, para: 50, dura: 0.32, volume: 0.18 }, { chiado: "lowpass", de: 600, para: 90, dura: 0.3, volume: 0.6 }],
  pulo: [{ onda: "sine", de: 240, para: 420, dura: 0.12, volume: 0.22 }],
  bencao: [{ onda: "triangle", de: 392, para: 588, dura: 0.2, volume: 0.25 }, { onda: "sine", de: 784, para: 880, dura: 0.22, volume: 0.14, espera: 0.06 }],
  bloqueio: [{ onda: "square", de: 880, para: 620, dura: 0.06, volume: 0.16 }, { chiado: "bandpass", de: 2400, para: 1500, dura: 0.08, volume: 0.4 }],
  raio: [{ chiado: "highpass", de: 3200, para: 900, dura: 0.22, volume: 0.45 }, { onda: "sawtooth", de: 1400, para: 120, dura: 0.18, volume: 0.16 }],
  nivel: [
    { onda: "triangle", de: 523, para: 523, dura: 0.14, volume: 0.3 }, { onda: "triangle", de: 659, para: 659, dura: 0.14, volume: 0.3, espera: 0.12 },
    { onda: "triangle", de: 784, para: 784, dura: 0.14, volume: 0.3, espera: 0.24 }, { onda: "triangle", de: 1046, para: 1046, dura: 0.42, volume: 0.32, espera: 0.36 },
  ],
  cura: [{ onda: "sine", de: 520, para: 560, dura: 0.12, volume: 0.22 }, { onda: "sine", de: 780, para: 820, dura: 0.18, volume: 0.22, espera: 0.09 }],
} as const satisfies Record<string, readonly (Onda | Chiado)[]>;

export type NomeDeSom = keyof typeof SONS;
const VOLUME_GERAL = 0.3;

function lerLigado(): boolean {
  try {
    return localStorage.getItem(CHAVE) !== "nao";
  } catch {
    return true;
  }
}

class Sons {
  ligado = lerLigado();
  private ctx: AudioContext | null = null;
  private saida: GainNode | null = null;
  private ruido: AudioBuffer | null = null;
  private readonly ultimos = new Map<NomeDeSom, number>();

  /** O navegador só libera o áudio depois de um clique, toque ou tecla. */
  acordar() {
    if (!this.ligado || !("AudioContext" in window)) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.saida = this.ctx.createGain();
      this.saida.gain.value = VOLUME_GERAL;
      // Segura os picos quando muita coisa soa junto.
      const teto = this.ctx.createDynamicsCompressor();
      this.saida.connect(teto).connect(this.ctx.destination);
      this.ruido = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const dados = this.ruido.getChannelData(0);
      for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  alternar(): boolean {
    this.ligado = !this.ligado;
    if (!this.ligado) void this.ctx?.suspend();
    else this.acordar();
    try {
      localStorage.setItem(CHAVE, this.ligado ? "sim" : "nao");
    } catch {
      // Sem armazenamento, a escolha vale só até fechar a página.
    }
    return this.ligado;
  }

  /** `volume` cai com a distância: 1 é aqui, 0 é longe demais para ouvir. */
  tocar(nome: NomeDeSom, volume = 1) {
    const { ctx, saida, ruido } = this;
    if (!this.ligado || !ctx || !saida || !ruido || ctx.state !== "running" || volume <= 0.05) return;
    // O mesmo som repetido no mesmo instante só soma volume.
    if (ctx.currentTime - (this.ultimos.get(nome) ?? -1) < 0.035) return;
    this.ultimos.set(nome, ctx.currentTime);
    const variacao = 0.93 + Math.random() * 0.14;
    for (const parte of SONS[nome] as readonly (Onda | Chiado)[]) {
      const inicio = ctx.currentTime + (parte.espera ?? 0);
      const fim = inicio + parte.dura;
      const ganho = ctx.createGain();
      ganho.gain.setValueAtTime(0.0001, inicio);
      ganho.gain.linearRampToValueAtTime(parte.volume * volume, inicio + 0.006);
      ganho.gain.exponentialRampToValueAtTime(0.0001, fim);
      ganho.connect(saida);
      if ("onda" in parte) {
        const tom = ctx.createOscillator();
        tom.type = parte.onda;
        tom.frequency.setValueAtTime(parte.de * variacao, inicio);
        tom.frequency.exponentialRampToValueAtTime(parte.para * variacao, fim);
        tom.connect(ganho);
        tom.start(inicio);
        tom.stop(fim);
      } else {
        const fonte = ctx.createBufferSource();
        const filtro = ctx.createBiquadFilter();
        fonte.buffer = ruido;
        filtro.type = parte.chiado;
        filtro.frequency.setValueAtTime(parte.de * variacao, inicio);
        filtro.frequency.exponentialRampToValueAtTime(parte.para * variacao, fim);
        fonte.connect(filtro).connect(ganho);
        fonte.start(inicio, Math.random() * 0.5, parte.dura);
      }
    }
  }
}

export const sons = new Sons();
