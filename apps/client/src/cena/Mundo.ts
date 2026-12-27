import * as Phaser from "phaser";
import { ALCANCE_DA_PROSA, alcanceDaClasse, bencaosDe, biomaEm, BIOMAS, BLOCO, CEU, codificarAparencia, ESPACOS, ESPERA_DO_APARAR, type Evento, habilidade, habilidadeDoCorpo, fichaDe, invulneravel, MARCAS, type Mapa, morador, type NomeDeMorador, type Objeto, PASSO, type Ponto, SEGUNDOS_CAIDO, tipoDe, type TipoDeObjeto, zonaEm } from "@arrebol/shared";
import { BLOCOS_POR_BIOMA, type Chao, montarChao } from "../arte/chao.ts";
import recortes from "../arte/gerado/cenario.json";
import enderecoDoCenario from "../arte/gerado/cenario.png?url";
import { carregarLetras } from "../arte/letras.ts";
import { Pincel } from "../arte/pincel.ts";
import { sons } from "../arte/som.ts";
import { type Demonstracao, comoAparece, jogo, seguindo } from "../jogo/estado.ts";
import { luta } from "../jogo/luta.ts";
import type { ConexaoDoVale } from "../rede/vale.ts";
import { Bichos, elementosDe } from "./Bichos.ts";
import { Controles } from "./Controles.ts";
import { type Abencoado, Efeitos } from "./Efeitos.ts";
import { Ambiente } from "./Ambiente.ts";
import { Clima } from "./Clima.ts";
import { Perto } from "./perto.ts";
import { ajustes, andarComACamera } from "../jogo/ajustes.ts";
import { Moradores } from "./Moradores.ts";
import { Gente } from "./Gente.ts";
import { type Luz, Penumbra } from "./Penumbra.ts";
import { Personagem } from "./Personagem.ts";

const enderecosDoChao = import.meta.glob<string>("../arte/gerado/chao/*.png", { query: "?url", import: "default", eager: true });

const PROFUNDIDADE = { chao: -40, agua: -39, grama: -38, penhasco: -37, rasteiro: -30, marca: -20 } as const;
/** Sem bater nem apanhar por este tempo, a luta acabou e os menus voltam. */
const FIM_DA_LUTA_MS = 4500;
/** Só as árvores têm a sombra redonda embaixo da copa. */
const ARVORE = /^(arvore|pinheiro|cerejeira)/;
const ANIMADOS: Readonly<Record<string, number>> = { fogueira: 9, cachoeira: 7 };

/** Traz para o navegador, ainda na tela inicial, o que entrar no mundo vai pedir. Se falhar, a cena pede de novo. */
export function aquecer() {
  for (const endereco of [enderecoDoCenario, ...Object.values(enderecosDoChao)]) if (!endereco.startsWith("blob:")) void fetch(endereco).catch(() => undefined);
}

/** Quando a roda do mouse mexeu na câmera. Fica fora da cena, que é recriada a cada mudança. */
let rodou = -Infinity;

export class Mundo extends Phaser.Scene {
  private vale!: ConexaoDoVale;
  private mapa!: Mapa;
  private gente: Gente | null = null;
  private moradores: Moradores | null = null;
  /** Morador em que a pessoa clicou e ainda não alcançou. */
  private procurado: NomeDeMorador | null = null;
  private procuradoEm = 0;
  private bichos!: Bichos;
  private efeitos!: Efeitos;
  private levantaEm: number | null = null;
  private ultimoAlvo: { id: string; em: number } | null = null;
  private mostradoEm = 0;
  private lutouEm = -Infinity;
  /** O último golpe sofrido, para contar quem derrubou a pessoa. */
  private ultimoSofrido = "";
  private heroi!: Personagem;
  private controles!: Controles;
  private penumbra!: Penumbra;
  private marca!: Phaser.GameObjects.Image;
  /** Onde o próprio personagem aparece na tela agora. */
  private posicao: Ponto = { x: 0, y: 0 };
  private luzes: Luz[] = [];
  private ambiente!: Ambiente;
  /** O que fica parado no cenário: só existe o que está perto da câmera. */
  private paisagem!: Perto<Objeto & { ordem: number }>;
  private readonly pedacos = new Map<string, { desenhos: Phaser.GameObjects.Image[]; copas: Phaser.GameObjects.Sprite[]; luzes: Luz[] }>();
  private recorte = { x: Infinity, y: Infinity };
  private copas: Phaser.GameObjects.Sprite[] = [];
  private clima!: Clima;
  private quadrosDaAgua: Phaser.Tilemaps.TilemapLayer[] = [];
  private pararDeOuvir: (() => void) | null = null;

  constructor() {
    super("mundo");
  }

  /** Mudar o tamanho da janela recria a cena; quem guarda as posições é a conexão. */
  init({ vale }: { vale: ConexaoDoVale }) {
    this.vale = vale;
    this.mapa = vale.mapa;
    this.posicao = vale.eu?.naTela() ?? this.mapa.nascer;
    this.gente = null;
    this.moradores = null;
    this.procurado = null;
    this.levantaEm = null;
    this.ultimoAlvo = null;
    this.luzes = [];
    this.copas = [];
    this.pedacos.clear();
    this.recorte = { x: Infinity, y: Infinity };
    this.quadrosDaAgua = [];
    this.ensaio = [];
    this.fantasma = null;
  }

  preload() {
    for (const bioma of BIOMAS) {
      const endereco = enderecosDoChao[`../arte/gerado/chao/${bioma}.png`];
      if (endereco && !this.textures.exists(`chao-${bioma}`)) this.load.image(`chao-${bioma}`, endereco);
    }
    if (!this.textures.exists("cenario")) this.load.image("cenario", enderecoDoCenario);
    Bichos.preload(this);
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.game.events.emit("mundo-falhou", "Não consegui carregar o mundo. Confira a internet e tente de novo.");
    });
  }

  create() {
    if (!this.textures.exists("cenario") || BIOMAS.some((b) => !this.textures.exists(`chao-${b}`))) return;
    this.criarRecortes();
    const chao = this.criarChao();
    this.paisagem = new Perto(this.mapa.objetos.map((o, ordem) => ({ ...o, ordem })));
    this.ambiente = new Ambiente(this, this.mapa, chao);
    this.clima = new Clima(this);
    this.marca = this.add.image(0, 0, this.desenharMarca()).setDepth(PROFUNDIDADE.marca).setVisible(false);
    this.bichos = new Bichos(this, this.vale);
    this.efeitos = new Efeitos(this, this.vale);
    this.bichos.aoMarcar = (onde, elemento) => this.efeitos.marca(onde, elemento);
    const arena = {
      inimigoEm: (ponto: Ponto) => this.bichos.em(ponto),
      proximo: (de: Ponto, alcance: number, atual: string | null) => this.bichos.proximo(de, alcance, atual),
      maisPerto: (de: Ponto, alcance: number) => this.bichos.maisPerto(de, alcance),
      onde: (id: string) => this.bichos.onde(id),
      alcance: () => alcanceDaClasse(this.vale.minha.classe),
      agir: (qual: number, mira: Ponto) => this.vale.agir(qual, mira),
      moradorEm: (ponto: Ponto, soAoAlcance = false) => {
        const quem = this.moradores?.em(ponto) ?? null;
        if (!quem || (soAoAlcance && !this.aoAlcance(quem))) {
          this.procurado = null;
          return null;
        }
        this.procurado = quem;
        this.procuradoEm = soAoAlcance ? -Infinity : performance.now();
        return morador(quem).onde;
      },
    };
    this.controles = new Controles(this, this.mapa, arena, (p) => this.mostrarMarca(p));
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => sons.acordar());
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, () => sons.acordar());
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (_: unknown, __: unknown, ___: number, dy: number) => {
      // Um giro da roda manda vários avisos: vale um passo de cada vez.
      const agora = performance.now();
      if (dy === 0 || agora - rodou < 450) return;
      rodou = agora;
      andarComACamera(dy > 0 ? 1 : -1);
    });
    const pedir = (qual: number) => {
      sons.acordar();
      this.controles.pedir(qual);
    };
    this.game.events.on("agir", pedir);
    this.vale.aoAgir = (acerto) => {
      if (acerto.fase === "comeco") {
        this.heroi.golpear(acerto.qual, acerto.habilidade, performance.now(), this.vale.eu?.corpo.ritmo);
        if (acerto.qual < ESPACOS) jogo.mudar({ jaLutou: true });
      }
      this.efeitos.meuGolpe(acerto);
    };
    this.vale.aoAcontecer = (eventos) => {
      for (const evento of eventos) this.acontecer(evento);
    };
    this.penumbra = new Penumbra(this);

    const heroi = new Personagem(this);
    this.heroi = heroi;
    let vestida = comoAparece(jogo.ler());
    const vestir = () =>
      this.heroi.vestir(vestida).then(() => heroi.aquecer(this.vale.minha.classe)).catch((erro: unknown) => {
        console.error(erro);
        jogo.mudar({ erro: "Uma peça do personagem não carregou. Tente trocar de novo." });
      });
    void vestir().then(() => {
      if (jogo.ler().tela === "carregando" && this.scene.isActive()) jogo.mudar({ tela: "mundo" });
    });
    // Sem as letras certas os nomes sairiam em outra fonte, então os outros esperam por elas.
    void carregarLetras().then(() => {
      if (heroi !== this.heroi || !heroi.desenho.scene) return;
      this.gente = new Gente(this, this.vale);
      this.moradores = new Moradores(this);
    });
    let mostrando: Demonstracao | null = null;
    this.pararDeOuvir = jogo.ouvir(() => {
      const { demonstracao } = jogo.ler();
      if (demonstracao !== mostrando) {
        mostrando = demonstracao;
        this.demonstrar(demonstracao);
      }
      const nova = comoAparece(jogo.ler());
      if (codificarAparencia(nova) === codificarAparencia(vestida)) return;
      vestida = nova;
      void vestir();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pararDeOuvir?.();
      this.gente?.destruir();
      this.moradores?.destruir();
      this.game.events.off("agir", pedir);
      this.controles.destruir();
      this.vale.aoAgir = () => undefined;
      this.vale.aoAcontecer = () => undefined;
      this.bichos.destruir();
      this.efeitos.destruir();
      heroi.destruir();
      this.penumbra.destruir();
    });
    this.enquadrarHeroi();
  }

  override update(tempo: number, delta: number) {
    if (!this.heroi?.desenho.scene) return;
    const antes = this.posicao;
    const { eu } = this.vale;
    if (eu) {
      this.vale.avancar(delta / 1000, () => this.controles.ler(eu.posicao, eu.direcao, tempo, PASSO * 1000));
      this.posicao = eu.naTela();
    }
    const andou = Math.hypot(this.posicao.x - antes.x, this.posicao.y - antes.y) > 0.1;
    const agora = performance.now();
    const minhas = bencaosDe(this.vale.minha.bencaos);
    this.heroi.petrificado = minhas.includes("pedra");
    this.heroi.atualizar(this.posicao, this.fantasma ? "direita" : (eu?.direcao ?? "baixo"), andou, agora, eu?.corpo.vivo ?? true);
    this.heroi.desenho.setAlpha(minhas.includes("sumido") ? 0.4 : eu && invulneravel(eu.corpo) ? 0.7 : 1);
    if (!eu?.andando) this.marca.setVisible(false);

    this.enquadrarHeroi();
    this.trazerDePerto();
    this.ambiente.atualizar(tempo);
    const alvo = this.alvoDaTela(agora);
    this.efeitos.heroi = this.posicao;
    const luzesDaLuta = this.efeitos.atualizar(delta);
    const ameacas = this.efeitos.ameacas();
    if ([...ameacas.values()].some((a) => a.contraMim)) this.lutouEm = agora;
    const brilhos = [...this.bichos.atualizar(agora, alvo, ameacas), ...luzesDaLuta];
    const lutando = agora - this.lutouEm < FIM_DA_LUTA_MS && ajustes.ler().telaLimpa;
    const { minha } = this.vale;
    const comHalo: Abencoado[] = eu?.corpo.vivo ? [{ onde: this.posicao, bencaos: minha.bencaos, escudo: minha.escudo / minha.vidaMaxima }] : [];
    if (eu?.corpo.vivo) this.bichos.marcasEm(this.posicao, minha.marcas, agora);
    this.gente?.atualizar(this.posicao, lutando, ({ x, y }, visto) => {
      const { vida, vidaMaxima, escudo, bencaos, marcas } = visto;
      if (vida < vidaMaxima || escudo > 0) this.bichos.barra(x, y - 70, vida / vidaMaxima, 0x8fe388, escudo / vidaMaxima);
      this.bichos.marcasEm({ x, y }, marcas, agora);
      if (bencaos || escudo) comHalo.push({ onde: { x, y }, bencaos, escudo: escudo / vidaMaxima });
    });
    this.efeitos.halos(comHalo, agora);
    this.conversar(lutando, agora);
    this.mostrarLuta(agora, alvo, lutando);
    // Inimigo escondido numa árvore não pode bater em ninguém às cegas.
    const importam = [alvo, ...ameacas.keys()].flatMap((id) => (id && this.bichos.onde(id)) || []);
    this.revelar([this.posicao, ...importam], delta);
    this.quadrosDaAgua.forEach((camada, i) => camada.setVisible(Math.floor(tempo / 620) % 2 === i));
    const aqui = biomaEm(this.mapa, this.posicao.x, this.posicao.y);
    this.clima.atualizar(aqui);
    this.penumbra.desenhar(
      [...this.luzes, ...brilhos, { x: this.posicao.x, y: this.posicao.y - 24, raio: 70, cor: "pessoa", fase: 0 }],
      tempo,
      CEU[aqui],
    );
    jogo.mudar({
      lugar: zonaEm(this.mapa, this.posicao.x, this.posicao.y)?.nome ?? null,
      pessoas: Math.max(1, this.vale.pessoas),
      ficha: this.vale.ficha,
      bolsa: this.vale.bolsa,
      ...(andou && !jogo.ler().jaAndou ? { jaAndou: true } : {}),
    });
    const bloco = { x: Math.floor(this.posicao.x / BLOCO), y: Math.floor(this.posicao.y / BLOCO) };
    const atual = jogo.ler().bloco;
    if (bloco.x !== atual.x || bloco.y !== atual.y) jogo.mudar({ bloco });
  }

  /** O personagem mostra o que aprendeu contra um boneco que só ele vê, duas vezes, e para. */
  private demonstrar(mostra: Demonstracao | null) {
    for (const relogio of this.ensaio) relogio.remove();
    this.ensaio = [];
    this.fantasma?.destroy();
    this.fantasma = null;
    if (!mostra) return;
    const mira = { x: 84, y: 0 };
    const alvo = { x: this.posicao.x + mira.x, y: this.posicao.y };
    this.fantasma = this.add.image(alvo.x, alvo.y + 2, "bicho-boneco").setOrigin(0.5, 1).setDepth(alvo.y).setAlpha(0.8).setTint(0xbfd4ff);
    const depois = (ms: number, fazer: () => void) => this.ensaio.push(this.time.delayedCall(ms, fazer));
    const volta = mostra.nomes.length * 800 + 2400;
    for (const vez of [0, 1]) {
      mostra.nomes.forEach((nome, i) => {
        const quando = 350 + vez * volta + i * 800;
        depois(quando, () => this.heroi.golpear(1, nome, performance.now()));
        depois(quando + (habilidade(nome).acerto / 60) * 1000, () => {
          this.efeitos.demonstrar(nome, mira, alvo);
          if (mostra.combo && i === mostra.nomes.length - 1) this.efeitos.receber({ t: "combo", de: this.vale.id ?? "", nome: mostra.combo, ...this.posicao });
        });
      });
    }
  }
  private ensaio: Phaser.Time.TimerEvent[] = [];
  private fantasma: Phaser.GameObjects.Image | null = null;

  /** Moradores: quem está perto, quem a pessoa procurava e o fim da prosa quando ela se afasta. */
  private conversar(lutando: boolean, agora: number) {
    if (!this.moradores) return;
    const estado = jogo.ler();
    this.moradores.atualizar(this.posicao, this.vale.bolsa, this.vale.minha.nivel, seguindo(estado), lutando, agora);
    const vivo = this.vale.eu?.corpo.vivo ?? false;
    const perto = vivo ? this.moradores.perto(this.posicao) : null;
    if (this.procurado && !this.vale.eu?.andando && agora - this.procuradoEm > 250) {
      // Parou de andar: ou chegou, ou desistiu no caminho.
      if (this.procurado === perto || (vivo && this.aoAlcance(this.procurado))) jogo.mudar({ prosa: this.procurado, painel: "nenhum" });
      this.procurado = null;
    }
    const { prosa } = estado;
    const afastou = prosa !== null && (!vivo || !this.aoAlcance(prosa));
    if (perto !== estado.perto || afastou) jogo.mudar({ perto, ...(afastou ? { prosa: null } : {}) });
  }

  private aoAlcance(quem: NomeDeMorador) {
    const { x, y } = morador(quem).onde;
    return Math.hypot(x - this.posicao.x, y - this.posicao.y) <= ALCANCE_DA_PROSA;
  }

  private acontecer(evento: Evento) {
    const agora = performance.now();
    if (evento.t === "golpe" && evento.de !== this.vale.id) this.gente?.golpear(evento.de, evento.qual, evento.habilidade);
    if (evento.t === "dano") {
      const emMim = evento.em === this.vale.id;
      const onde = emMim ? this.posicao : (this.bichos.onde(evento.em) ?? this.gente?.onde(evento.em) ?? evento);
      const origem = evento.de === this.vale.id ? this.posicao : (this.bichos.onde(evento.de) ?? this.gente?.onde(evento.de) ?? onde);
      this.efeitos.dano(evento, onde, origem, this.vale.minha.vidaMaxima);
      const contraBicho = this.bichos.ver(evento.em)?.tipo ?? null;
      if (emMim) {
        this.heroi.piscar(agora);
        this.lutouEm = agora;
        const quem = this.bichos.ver(evento.de)?.tipo;
        const nome = quem ? fichaDe(quem).nome : "Um inimigo";
        this.ultimoSofrido = evento.golpe ? `${nome} derrubou você com ${evento.golpe}` : `${MARCAS[evento.elemento]?.nome ?? "Ferido"}: o dano aos poucos derrubou você`;
      } else {
        this.bichos.ferir(evento, origem, agora);
        this.gente?.piscar(evento.em);
        if (evento.de === this.vale.id && contraBicho !== "boneco") this.lutouEm = agora;
        // Golpe forte prende o gesto por um instante, como quem bate em algo de verdade.
        if (evento.de === this.vale.id && !evento.continuo && ajustes.ler().pausa) this.heroi.segurar(evento.critico ? 85 : evento.quanto > 22 ? 55 : 0, agora);
      }
      if (evento.de === this.vale.id) this.ultimoAlvo = { id: evento.em, em: agora };
      return;
    }
    if (evento.t === "morte") {
      const eu = evento.quem === this.vale.id;
      this.efeitos.som(eu ? "caiu" : "derrota", evento);
      this.efeitos.estourar({ x: evento.x, y: evento.y - 18 }, 0xffb545, 22);
      this.efeitos.derrubado(eu ? this.posicao : evento);
      if (eu) {
        this.levantaEm = agora + SEGUNDOS_CAIDO * 1000;
        luta.mudar({ derrubadoPor: this.ultimoSofrido });
        this.efeitos.tremer(6);
      }
      return;
    }
    this.efeitos.receber(evento);
  }

  /** Inimigo mostrado no alto: o escolhido ou, por uns segundos, o último em que se bateu. */
  private alvoDaTela(agora: number): string | null {
    if (this.controles.alvo) return this.controles.alvo;
    const { ultimoAlvo } = this;
    return ultimoAlvo && agora - ultimoAlvo.em < 4000 && this.bichos.onde(ultimoAlvo.id) ? ultimoAlvo.id : null;
  }

  private mostrarLuta(agora: number, idDoAlvo: string | null, lutando: boolean) {
    const { eu } = this.vale;
    if (!eu || agora - this.mostradoEm < 50) return;
    this.mostradoEm = agora;
    const { corpo } = eu;
    if (corpo.vivo) this.levantaEm = null;
    else {
      this.controles.alvo = null;
      this.ultimoAlvo = null;
    }
    const recargas = corpo.barra.map((_, i) => {
      const falta = Math.min(1, (corpo.recargas[i] ?? 0) / ((habilidadeDoCorpo(corpo, i)?.recarga ?? 1) * corpo.presteza));
      // Em degraus, para a tela só redesenhar quando algo muda de verdade.
      return i === 0 ? 0 : Math.ceil(falta * 24) / 24;
    });
    const antes = luta.ler();
    const { minha } = this.vale;
    const marcas = elementosDe(minha.marcas);
    const bencaos = bencaosDe(minha.bencaos);
    const visto = idDoAlvo ? this.bichos.ver(idDoAlvo) : null;
    const mesmoAlvo = antes.alvo?.id === idDoAlvo && antes.alvo?.vida === visto?.vida;
    luta.mudar({
      vida: minha.vida, vidaMaxima: minha.vidaMaxima, escudo: minha.escudo, folego: Math.round(corpo.folego / 2) * 2, esperaDaGuarda: Math.ceil((corpo.esperaDaGuarda / ESPERA_DO_APARAR) * 9) / 9, classe: corpo.classe, nivel: minha.nivel,
      lutando, abertos: corpo.abertos, presteza: corpo.presteza, levantaEm: this.levantaEm,
      ...(recargas.some((r, i) => r !== antes.recargas[i]) ? { recargas } : {}),
      ...(marcas.join() === antes.marcas.join() ? {} : { marcas }),
      ...(bencaos.join() === antes.bencaos.join() ? {} : { bencaos }),
      ...(mesmoAlvo ? {} : { alvo: idDoAlvo && visto ? { id: idDoAlvo, tipo: visto.tipo, nivel: visto.nivel, vida: visto.vida } : null }),
    });
  }

  private criarRecortes() {
    const textura = this.textures.get("cenario");
    for (const [nome, { x, y, l, a }] of Object.entries(recortes)) if (!textura.has(nome)) textura.add(nome, 0, x, y, l, a);
    for (const [nome, ritmo] of Object.entries(ANIMADOS)) {
      if (this.anims.exists(nome)) continue;
      this.anims.create({
        key: nome,
        frames: [0, 1, 2, 3].map((i) => ({ key: "cenario", frame: `${nome}-${i}` })),
        frameRate: ritmo,
        repeat: -1,
      });
    }
  }

  private criarChao(): Chao {
    const chao = montarChao(this.mapa);
    const camada = (data: number[][], profundidade: number) => {
      // `insertNull`: onde não há bloco não se guarda nada, e o mapa é enorme.
      const grade = this.make.tilemap({ data, tileWidth: BLOCO, tileHeight: BLOCO, insertNull: true });
      const folhas = BIOMAS.flatMap((bioma, i) => grade.addTilesetImage(`chao-${bioma}`, `chao-${bioma}`, BLOCO, BLOCO, 0, 0, i * BLOCOS_POR_BIOMA) ?? []);
      const pronta = grade.createLayer(0, folhas, 0, 0);
      if (!pronta) throw new Error("Não consegui montar o chão.");
      return (pronta as Phaser.Tilemaps.TilemapLayer).setDepth(profundidade);
    };
    camada(chao.base, PROFUNDIDADE.chao);
    this.quadrosDaAgua = chao.agua.map((dados) => camada(dados, PROFUNDIDADE.agua));
    camada(chao.grama, PROFUNDIDADE.grama);
    camada(chao.penhasco, PROFUNDIDADE.penhasco);
    return chao;
  }

  /** Põe na cena um pedaço do cenário. */
  private montarPedaco(chave: string, objetos: readonly (Objeto & { ordem: number })[]) {
    const pedaco = { desenhos: [] as Phaser.GameObjects.Image[], copas: [] as Phaser.GameObjects.Sprite[], luzes: [] as Luz[] };
    for (const { tipo, x, y, ordem } of objetos) {
      const ficha = tipoDe(tipo);
      const animado = tipo in ANIMADOS;
      const desenho = this.add.sprite(x, y - (ficha.suspenso ?? 0), "cenario", animado ? `${tipo}-0` : tipo).setOrigin(0.5, 1);
      // O meio de um desenho de largura ímpar cairia em meio pixel.
      desenho.x = Math.round(x - desenho.width / 2) + desenho.width / 2;
      desenho.setDepth(ficha.rasteiro ? PROFUNDIDADE.rasteiro + ordem / 10_000 : y);
      pedaco.desenhos.push(desenho);
      if (animado) desenho.play({ key: tipo, startFrame: ordem % 4 });
      if (ficha.copa) {
        pedaco.copas.push(desenho);
        if (ARVORE.test(tipo)) pedaco.desenhos.push(this.add.image(x, y + 10, "cenario", "sombra-de-arvore").setOrigin(0.5, 1).setDepth(PROFUNDIDADE.rasteiro));
      }
      if (ficha.luz) {
        const { raio, altura, cor, dx = 0 } = ficha.luz as NonNullable<TipoDeObjeto["luz"]>;
        pedaco.luzes.push({ x: x + dx, y: y - altura, raio, cor, fase: ordem });
      }
    }
    this.pedacos.set(chave, pedaco);
  }

  /** Quando a copa cobre o personagem ou quem luta com ele, ela fica transparente para ninguém se perder. */
  private revelar(quem: readonly Ponto[], delta: number) {
    for (const copa of this.copas) {
      const cobre = quem.some(({ x, y }) => y < copa.y && y > copa.y - copa.height + 8 && Math.abs(x - copa.x) < copa.width / 2 + 2);
      const alvo = cobre ? 0.42 : 1;
      if (copa.alpha !== alvo) copa.setAlpha(Phaser.Math.Clamp(copa.alpha + Math.sign(alvo - copa.alpha) * (delta / 260), 0.42, 1));
    }
  }

  /** São dezenas de milhares de objetos no mundo; só os de perto existem. */
  private trazerDePerto() {
    const camera = this.cameras.main;
    const { scrollX, scrollY } = camera;
    if (Math.abs(scrollX - this.recorte.x) < 32 && Math.abs(scrollY - this.recorte.y) < 32) return;
    this.recorte = { x: scrollX, y: scrollY };
    this.paisagem.atualizar(camera, (chave, objetos) => this.montarPedaco(chave, objetos), (chave) => {
      for (const d of this.pedacos.get(chave)?.desenhos ?? []) d.destroy();
      this.pedacos.delete(chave);
    });
    const acesos = [...this.pedacos.values()];
    this.copas = acesos.flatMap((p) => p.copas);
    this.luzes = acesos.flatMap((p) => p.luzes);
  }

  private enquadrarHeroi() {
    const camera = this.cameras.main;
    const limite = (centro: number, tela: number, mundo: number) =>
      tela >= mundo ? Math.round((mundo - tela) / 2) : Math.round(Phaser.Math.Clamp(centro - tela / 2, 0, mundo - tela));
    const tremor = this.efeitos.desvioDaCamera();
    // Câmera e personagem arredondam a mesma posição; assim um não treme em relação ao outro.
    camera.setScroll(
      limite(Math.round(this.posicao.x), camera.width, this.mapa.largura * BLOCO) + tremor.x,
      limite(Math.round(this.posicao.y) - 20, camera.height, this.mapa.altura * BLOCO) + tremor.y,
    );
  }

  private desenharMarca() {
    if (!this.textures.exists("marca")) {
      const p = new Pincel(15, 9);
      p.disco(7.5, 4.5, 7.5, "#ffd98a", 4.5);
      const furo = new Pincel(15, 9);
      furo.disco(7.5, 4.5, 5.5, "#000", 2.8);
      const ctx = p.canvas.getContext("2d");
      if (ctx) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(furo.canvas, 0, 0);
      }
      this.textures.addCanvas("marca", p.canvas);
    }
    return "marca";
  }

  private mostrarMarca({ x, y }: Ponto) {
    this.marca.setPosition(Math.round(x) + 0.5, Math.round(y) - 3.5).setVisible(true);
  }
}
