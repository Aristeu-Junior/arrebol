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
  esquivou: [{ onda: "sine", de: 700, para: 1500, dura: 0.1, volume: 0.2 }, { chiado: "highpass", de: 2200, para: 5200, dura: 0.14, volume: 0.16 }],
  erguer: [{ chiado: "bandpass", de: 1400, para: 2600, dura: 0.08, volume: 0.3 }],
  aparou: [{ onda: "square", de: 1760, para: 1320, dura: 0.07, volume: 0.2 }, { onda: "triangle", de: 2640, para: 2480, dura: 0.45, volume: 0.26 }, { chiado: "highpass", de: 5200, para: 2400, dura: 0.12, volume: 0.45 }],
  interrompeu: [{ onda: "square", de: 520, para: 130, dura: 0.12, volume: 0.16 }, { onda: "triangle", de: 1300, para: 1700, dura: 0.12, volume: 0.2, espera: 0.04 }],
  "aviso-pesado": [{ onda: "sawtooth", de: 130, para: 190, dura: 0.3, volume: 0.2 }, { onda: "square", de: 98, para: 98, dura: 0.24, volume: 0.1 }],
  "aviso-area": [{ onda: "sine", de: 220, para: 440, dura: 0.4, volume: 0.24 }],
  almas: [{ onda: "sine", de: 880, para: 1320, dura: 0.14, volume: 0.12 }, { onda: "sine", de: 1320, para: 1760, dura: 0.16, volume: 0.1, espera: 0.08 }],

  // Um som por habilidade; as que não estão aqui usam o som geral do tipo delas.
  "corte-de-espada": [{ chiado: "bandpass", de: 2400, para: 800, dura: 0.12, volume: 0.5 }, { onda: "triangle", de: 1900, para: 1500, dura: 0.05, volume: 0.06 }],
  "corte-de-cimitarra": [{ chiado: "bandpass", de: 3400, para: 1400, dura: 0.08, volume: 0.45 }, { chiado: "bandpass", de: 3800, para: 1700, dura: 0.07, volume: 0.3, espera: 0.05 }],
  "golpe-de-maca": [{ chiado: "lowpass", de: 900, para: 120, dura: 0.16, volume: 0.8 }, { onda: "sine", de: 140, para: 55, dura: 0.16, volume: 0.6 }],
  investida: [{ chiado: "bandpass", de: 500, para: 1900, dura: 0.2, volume: 0.6 }, { onda: "sine", de: 120, para: 50, dura: 0.2, volume: 0.6, espera: 0.12 }],
  "golpe-de-escudo": [{ onda: "square", de: 420, para: 300, dura: 0.09, volume: 0.2 }, { onda: "triangle", de: 1150, para: 1080, dura: 0.35, volume: 0.16 }, { chiado: "lowpass", de: 1200, para: 200, dura: 0.1, volume: 0.7 }],
  muralha: [{ chiado: "lowpass", de: 300, para: 130, dura: 0.4, volume: 1 }, { onda: "square", de: 90, para: 70, dura: 0.3, volume: 0.12 }],
  redemoinho: [{ chiado: "bandpass", de: 700, para: 2200, dura: 0.16, volume: 0.5 }, { chiado: "bandpass", de: 2200, para: 600, dura: 0.2, volume: 0.6, espera: 0.13 }],
  "grito-de-guerra": [{ onda: "sawtooth", de: 180, para: 260, dura: 0.45, volume: 0.22 }, { onda: "sawtooth", de: 270, para: 390, dura: 0.45, volume: 0.14 }],
  "passo-sombrio": [{ chiado: "lowpass", de: 2400, para: 200, dura: 0.3, volume: 0.6 }, { onda: "sine", de: 420, para: 110, dura: 0.3, volume: 0.24 }],
  "leque-de-facas": [0, 0.03, 0.06, 0.09].map((espera) => ({ chiado: "highpass" as const, de: 3000, para: 5200, dura: 0.06, volume: 0.28, espera })),
  "lamina-envenenada": [{ onda: "sine", de: 260, para: 180, dura: 0.12, volume: 0.25 }, { onda: "sine", de: 340, para: 220, dura: 0.12, volume: 0.25, espera: 0.1 }, { onda: "sine", de: 300, para: 480, dura: 0.12, volume: 0.2, espera: 0.2 }],
  "sede-de-sangue": [{ onda: "sine", de: 62, para: 48, dura: 0.16, volume: 1 }, { onda: "sine", de: 62, para: 44, dura: 0.22, volume: 1, espera: 0.2 }],
  execucao: [{ chiado: "bandpass", de: 3000, para: 400, dura: 0.16, volume: 0.6 }, { onda: "sine", de: 130, para: 32, dura: 0.4, volume: 0.9, espera: 0.08 }],
  flecha: [{ onda: "triangle", de: 620, para: 170, dura: 0.09, volume: 0.35 }, { chiado: "highpass", de: 1800, para: 3200, dura: 0.08, volume: 0.2 }],
  "olho-de-aguia": [{ onda: "sine", de: 1900, para: 2500, dura: 0.14, volume: 0.16 }, { onda: "sine", de: 2500, para: 1700, dura: 0.26, volume: 0.16, espera: 0.12 }],
  armadilha: [{ onda: "square", de: 900, para: 300, dura: 0.05, volume: 0.16 }, { onda: "square", de: 700, para: 240, dura: 0.05, volume: 0.16, espera: 0.09 }],
  faisca: [{ chiado: "highpass", de: 4200, para: 2000, dura: 0.07, volume: 0.3 }, { onda: "sawtooth", de: 1500, para: 500, dura: 0.07, volume: 0.1 }],
  clarao: [{ chiado: "highpass", de: 900, para: 5200, dura: 0.3, volume: 0.35 }, { onda: "sine", de: 660, para: 1320, dura: 0.3, volume: 0.28 }],
  "passo-do-vento": [{ chiado: "bandpass", de: 500, para: 3200, dura: 0.24, volume: 0.6 }],
  prece: [{ onda: "sine", de: 523, para: 523, dura: 0.4, volume: 0.16 }, { onda: "sine", de: 659, para: 659, dura: 0.4, volume: 0.16, espera: 0.07 }, { onda: "sine", de: 784, para: 784, dura: 0.5, volume: 0.16, espera: 0.14 }],
  "escudo-de-fe": [{ onda: "triangle", de: 330, para: 660, dura: 0.3, volume: 0.24 }, { onda: "sine", de: 1320, para: 1320, dura: 0.5, volume: 0.1, espera: 0.12 }],
  "chao-sagrado": [{ onda: "sine", de: 294, para: 440, dura: 0.5, volume: 0.26 }, { onda: "sine", de: 587, para: 880, dura: 0.5, volume: 0.12 }],
  julgamento: [{ onda: "sine", de: 1760, para: 440, dura: 0.5, volume: 0.16 }, { chiado: "lowpass", de: 1800, para: 90, dura: 0.5, volume: 0.9 }, { onda: "sine", de: 98, para: 49, dura: 0.5, volume: 0.6 }],
  "chuva-de-espinhos": [0, 0.04, 0.09, 0.13, 0.18].map((espera) => ({ chiado: "bandpass" as const, de: 2600, para: 900, dura: 0.05, volume: 0.4, espera })),
  nota: [{ onda: "triangle", de: 659, para: 659, dura: 0.16, volume: 0.22 }],
  "acorde-cortante": [{ onda: "sawtooth", de: 330, para: 320, dura: 0.3, volume: 0.13 }, { onda: "sawtooth", de: 415, para: 405, dura: 0.3, volume: 0.11 }, { onda: "sawtooth", de: 494, para: 480, dura: 0.3, volume: 0.11 }],
  marcha: [{ onda: "triangle", de: 392, para: 392, dura: 0.1, volume: 0.26 }, { onda: "triangle", de: 523, para: 523, dura: 0.1, volume: 0.26, espera: 0.11 }, { onda: "triangle", de: 659, para: 659, dura: 0.18, volume: 0.26, espera: 0.22 }],
  acalanto: [{ onda: "sine", de: 659, para: 640, dura: 0.3, volume: 0.2 }, { onda: "sine", de: 523, para: 505, dura: 0.3, volume: 0.2, espera: 0.18 }, { onda: "sine", de: 440, para: 415, dura: 0.5, volume: 0.2, espera: 0.36 }],
  balada: [{ onda: "triangle", de: 440, para: 440, dura: 0.3, volume: 0.18 }, { onda: "triangle", de: 554, para: 554, dura: 0.3, volume: 0.18, espera: 0.12 }, { onda: "triangle", de: 659, para: 659, dura: 0.5, volume: 0.18, espera: 0.24 }],
  "grande-final": [
    { onda: "sawtooth", de: 262, para: 262, dura: 0.5, volume: 0.13 }, { onda: "sawtooth", de: 392, para: 392, dura: 0.5, volume: 0.12 }, { onda: "sawtooth", de: 523, para: 523, dura: 0.6, volume: 0.12 },
    { chiado: "lowpass", de: 2400, para: 100, dura: 0.5, volume: 0.9 }, { onda: "sine", de: 110, para: 40, dura: 0.4, volume: 0.7 },
  ],

  // Abertas pela árvore.
  estandarte: [{ chiado: "lowpass", de: 700, para: 140, dura: 0.14, volume: 0.9 }, { onda: "triangle", de: 262, para: 262, dura: 0.2, volume: 0.24, espera: 0.08 }, { onda: "triangle", de: 392, para: 392, dura: 0.4, volume: 0.24, espera: 0.22 }],
  terremoto: [{ chiado: "lowpass", de: 420, para: 60, dura: 0.7, volume: 1 }, { onda: "sine", de: 80, para: 30, dura: 0.6, volume: 0.9 }, { chiado: "bandpass", de: 1200, para: 300, dura: 0.2, volume: 0.5, espera: 0.1 }],
  vinganca: [{ onda: "sawtooth", de: 110, para: 330, dura: 0.16, volume: 0.2 }, { chiado: "bandpass", de: 2600, para: 260, dura: 0.24, volume: 0.8, espera: 0.1 }, { onda: "sine", de: 160, para: 40, dura: 0.3, volume: 0.8, espera: 0.1 }],
  "nuvem-toxica": [{ chiado: "highpass", de: 5200, para: 2600, dura: 0.08, volume: 0.4 }, { chiado: "lowpass", de: 900, para: 300, dura: 0.6, volume: 0.45, espera: 0.06 }, { onda: "sine", de: 220, para: 140, dura: 0.2, volume: 0.2, espera: 0.14 }],
  "corte-rubro": [{ chiado: "bandpass", de: 900, para: 3000, dura: 0.14, volume: 0.55 }, { chiado: "bandpass", de: 2600, para: 500, dura: 0.2, volume: 0.6, espera: 0.11 }, { onda: "sine", de: 70, para: 48, dura: 0.26, volume: 0.8, espera: 0.12 }],
  fumaca: [{ chiado: "lowpass", de: 3000, para: 300, dura: 0.5, volume: 0.75 }, { onda: "sine", de: 180, para: 70, dura: 0.16, volume: 0.5 }],
  "flecha-serpente": [{ chiado: "highpass", de: 3400, para: 5200, dura: 0.34, volume: 0.24 }, { onda: "triangle", de: 480, para: 150, dura: 0.12, volume: 0.32 }],
  "flecha-rubra": [{ onda: "sine", de: 90, para: 60, dura: 0.2, volume: 0.8 }, { onda: "triangle", de: 760, para: 120, dura: 0.16, volume: 0.36, espera: 0.04 }, { chiado: "highpass", de: 1500, para: 3600, dura: 0.14, volume: 0.3, espera: 0.04 }],
  rede: [{ chiado: "bandpass", de: 700, para: 1700, dura: 0.22, volume: 0.6 }, { onda: "square", de: 240, para: 160, dura: 0.05, volume: 0.12, espera: 0.02 }],
  "bola-de-fogo": [{ chiado: "lowpass", de: 500, para: 1600, dura: 0.28, volume: 0.7 }, { onda: "sawtooth", de: 220, para: 110, dura: 0.24, volume: 0.14 }],
  "nova-de-gelo": [0, 0.05, 0.1, 0.15].map((espera, i) => ({ onda: "sine" as const, de: 2600 - i * 380, para: 1700 - i * 300, dura: 0.22, volume: 0.18, espera })),
  "nuvem-de-trovao": [{ chiado: "lowpass", de: 300, para: 80, dura: 0.8, volume: 0.9 }, { chiado: "highpass", de: 3400, para: 1200, dura: 0.12, volume: 0.35, espera: 0.16 }],
  aurora: [{ onda: "sine", de: 392, para: 784, dura: 0.7, volume: 0.18 }, { onda: "sine", de: 588, para: 1176, dura: 0.7, volume: 0.12, espera: 0.12 }, { onda: "sine", de: 988, para: 988, dura: 0.6, volume: 0.08, espera: 0.3 }],
  "martelo-celeste": [{ onda: "triangle", de: 1320, para: 1290, dura: 0.6, volume: 0.24 }, { onda: "sine", de: 120, para: 42, dura: 0.36, volume: 0.9 }, { chiado: "lowpass", de: 1500, para: 160, dura: 0.18, volume: 0.9 }],
  praga: [{ onda: "sawtooth", de: 190, para: 90, dura: 0.4, volume: 0.14 }, { onda: "sine", de: 233, para: 220, dura: 0.4, volume: 0.22 }, { chiado: "bandpass", de: 1400, para: 500, dura: 0.4, volume: 0.3 }],
  "passo-de-danca": [{ chiado: "bandpass", de: 800, para: 2800, dura: 0.2, volume: 0.45 }, { onda: "triangle", de: 784, para: 784, dura: 0.08, volume: 0.22 }, { onda: "triangle", de: 988, para: 988, dura: 0.12, volume: 0.22, espera: 0.09 }],
  hino: [{ onda: "triangle", de: 392, para: 392, dura: 0.5, volume: 0.2 }, { onda: "triangle", de: 494, para: 494, dura: 0.5, volume: 0.18, espera: 0.1 }, { onda: "triangle", de: 587, para: 587, dura: 0.6, volume: 0.18, espera: 0.2 }, { onda: "sine", de: 784, para: 784, dura: 0.6, volume: 0.12, espera: 0.3 }],
  lamento: [{ onda: "sine", de: 740, para: 330, dura: 0.7, volume: 0.24 }, { onda: "sine", de: 700, para: 311, dura: 0.7, volume: 0.2 }, { chiado: "bandpass", de: 900, para: 400, dura: 0.6, volume: 0.25 }],

  // Das raças.
  "segundo-folego": [{ chiado: "bandpass", de: 400, para: 1500, dura: 0.4, volume: 0.6 }, { onda: "sine", de: 330, para: 660, dura: 0.35, volume: 0.2, espera: 0.08 }],
  "passo-leve": [{ chiado: "highpass", de: 2200, para: 6400, dura: 0.35, volume: 0.28 }, { onda: "sine", de: 990, para: 1480, dura: 0.3, volume: 0.1 }],
  "pele-de-pedra": [{ chiado: "lowpass", de: 1100, para: 220, dura: 0.2, volume: 0.9 }, { onda: "sine", de: 140, para: 90, dura: 0.24, volume: 0.6 }, { chiado: "bandpass", de: 2400, para: 900, dura: 0.08, volume: 0.4, espera: 0.12 }],
  urro: [{ onda: "sawtooth", de: 150, para: 70, dura: 0.7, volume: 0.3 }, { onda: "sawtooth", de: 158, para: 82, dura: 0.66, volume: 0.24 }, { chiado: "bandpass", de: 700, para: 260, dura: 0.6, volume: 0.6 }],
  "sopro-de-fogo": [{ chiado: "lowpass", de: 700, para: 2200, dura: 0.5, volume: 0.9 }, { chiado: "bandpass", de: 1800, para: 600, dura: 0.5, volume: 0.4, espera: 0.06 }],
  bomba: [{ chiado: "highpass", de: 4200, para: 6000, dura: 0.4, volume: 0.16 }, { onda: "square", de: 520, para: 900, dura: 0.08, volume: 0.08 }],
} as const satisfies Record<string, readonly (Onda | Chiado)[]>;

export type NomeDeSom = keyof typeof SONS;
export const temSom = (nome: string): nome is NomeDeSom => nome in SONS;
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
