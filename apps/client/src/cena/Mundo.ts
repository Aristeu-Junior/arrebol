import * as Phaser from "phaser";
import { BLOCO, type Mapa, PASSO, type Ponto, sorteio, tipoDe, zonaEm } from "@arrebol/shared";
import { montarChao } from "../arte/chao.ts";
import enderecoDosBlocos from "../arte/gerado/blocos.png?url";
import recortes from "../arte/gerado/cenario.json";
import enderecoDoCenario from "../arte/gerado/cenario.png?url";
import { carregarLetras } from "../arte/letras.ts";
import { Pincel } from "../arte/pincel.ts";
import { jogo } from "../jogo/estado.ts";
import type { ConexaoDoVale } from "../rede/vale.ts";
import { Controles } from "./Controles.ts";
import { Gente } from "./Gente.ts";
import { type Luz, Penumbra } from "./Penumbra.ts";
import { Personagem } from "./Personagem.ts";

const PROFUNDIDADE = { chao: -40, agua: -39, grama: -38, penhasco: -37, rasteiro: -30, marca: -20 } as const;
const ANIMADOS: Readonly<Record<string, number>> = { fogueira: 9, cachoeira: 7 };

export class Mundo extends Phaser.Scene {
  private vale!: ConexaoDoVale;
  private mapa!: Mapa;
  private gente: Gente | null = null;
  private heroi!: Personagem;
  private controles!: Controles;
  private penumbra!: Penumbra;
  private marca!: Phaser.GameObjects.Image;
  /** Onde o próprio personagem aparece na tela agora. */
  private posicao: Ponto = { x: 0, y: 0 };
  private luzes: Luz[] = [];
  private copas: Phaser.GameObjects.Sprite[] = [];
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
    this.luzes = [];
    this.copas = [];
    this.quadrosDaAgua = [];
  }

  preload() {
    if (!this.textures.exists("blocos")) this.load.image("blocos", enderecoDosBlocos);
    if (!this.textures.exists("cenario")) this.load.image("cenario", enderecoDoCenario);
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.game.events.emit("mundo-falhou", "Não consegui carregar o mundo. Confira a internet e tente de novo.");
    });
  }

  create() {
    if (!this.textures.exists("cenario") || !this.textures.exists("blocos")) return;
    this.criarRecortes();
    this.criarChao();
    this.criarObjetos();
    this.criarFolhas();
    this.marca = this.add.image(0, 0, this.desenharMarca()).setDepth(PROFUNDIDADE.marca).setVisible(false);
    this.controles = new Controles(this, this.mapa, (p) => this.mostrarMarca(p));
    this.penumbra = new Penumbra(this);

    const heroi = new Personagem(this);
    this.heroi = heroi;
    let vestida = jogo.ler().aparencia;
    const vestir = () =>
      this.heroi.vestir(vestida).catch((erro: unknown) => {
        console.error(erro);
        jogo.mudar({ erro: "Uma peça do personagem não carregou. Tente trocar de novo." });
      });
    void vestir().then(() => {
      if (jogo.ler().tela === "carregando" && this.scene.isActive()) jogo.mudar({ tela: "mundo" });
    });
    // Sem as letras certas os nomes sairiam em outra fonte, então os outros esperam por elas.
    void carregarLetras().then(() => {
      if (heroi === this.heroi && heroi.desenho.scene) this.gente = new Gente(this, this.vale);
    });
    this.pararDeOuvir = jogo.ouvir(() => {
      const nova = jogo.ler().aparencia;
      if (nova === vestida) return;
      vestida = nova;
      void vestir();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pararDeOuvir?.();
      this.gente?.destruir();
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
      this.vale.avancar(delta / 1000, () => this.controles.ler(eu.posicao, tempo, PASSO * 1000));
      this.posicao = eu.naTela();
    }
    const andou = Math.hypot(this.posicao.x - antes.x, this.posicao.y - antes.y) > 0.1;
    this.heroi.atualizar(this.posicao, eu?.direcao ?? "baixo", andou, tempo);
    if (!eu?.andando) this.marca.setVisible(false);

    this.enquadrarHeroi();
    this.gente?.atualizar(this.posicao, tempo);
    this.revelarHeroi(delta);
    this.quadrosDaAgua.forEach((camada, i) => camada.setVisible(Math.floor(tempo / 620) % 2 === i));
    this.penumbra.desenhar(
      [...this.luzes, { x: this.posicao.x, y: this.posicao.y - 24, raio: 70, cor: "pessoa", fase: 0 }],
      tempo,
    );
    jogo.mudar({
      lugar: zonaEm(this.mapa, this.posicao.x, this.posicao.y)?.nome ?? null,
      pessoas: Math.max(1, this.vale.pessoas),
      ...(andou && !jogo.ler().jaAndou ? { jaAndou: true } : {}),
    });
    const bloco = { x: Math.floor(this.posicao.x / BLOCO), y: Math.floor(this.posicao.y / BLOCO) };
    const atual = jogo.ler().bloco;
    if (bloco.x !== atual.x || bloco.y !== atual.y) jogo.mudar({ bloco });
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

  private criarChao() {
    const chao = montarChao(this.mapa);
    const camada = (data: number[][], profundidade: number) => {
      const grade = this.make.tilemap({ data, tileWidth: BLOCO, tileHeight: BLOCO });
      const blocos = grade.addTilesetImage("blocos", "blocos", BLOCO, BLOCO, 0, 0);
      const pronta = blocos && grade.createLayer(0, blocos, 0, 0);
      if (!pronta) throw new Error("Não consegui montar o chão.");
      return (pronta as Phaser.Tilemaps.TilemapLayer).setDepth(profundidade);
    };
    camada(chao.base, PROFUNDIDADE.chao);
    this.quadrosDaAgua = chao.agua.map((dados) => camada(dados, PROFUNDIDADE.agua));
    camada(chao.grama, PROFUNDIDADE.grama);
    camada(chao.penhasco, PROFUNDIDADE.penhasco);
  }

  private criarObjetos() {
    this.mapa.objetos.forEach(({ tipo, x, y }, i) => {
      const ficha = tipoDe(tipo);
      const animado = tipo in ANIMADOS;
      const desenho = this.add.sprite(x, y, "cenario", animado ? `${tipo}-0` : tipo).setOrigin(0.5, 1);
      // O meio de um desenho de largura ímpar cairia em meio pixel.
      desenho.x = Math.round(x - desenho.width / 2) + desenho.width / 2;
      desenho.setDepth(ficha.rasteiro ? PROFUNDIDADE.rasteiro + i / 10_000 : y);
      if (animado) desenho.play({ key: tipo, startFrame: i % 4 });
      if (ficha.copa) {
        this.copas.push(desenho);
        this.add
          .image(x, y + 10, "cenario", "sombra-de-arvore")
          .setOrigin(0.5, 1)
          .setDepth(PROFUNDIDADE.rasteiro);
      }
      if (ficha.luz) {
        const { raio, altura, cor } = ficha.luz;
        this.luzes.push({ x: x + (ficha.luz.dx ?? 0), y: y - altura, raio, cor, fase: i });
      }
    });
  }

  /** Quando a copa cobre o personagem, ela fica transparente para ninguém se perder. */
  private revelarHeroi(delta: number) {
    const { x, y } = this.posicao;
    for (const copa of this.copas) {
      const cobre = y < copa.y && y > copa.y - copa.height + 8 && Math.abs(x - copa.x) < copa.width / 2 + 2;
      const alvo = cobre ? 0.42 : 1;
      if (copa.alpha !== alvo) copa.setAlpha(Phaser.Math.Clamp(copa.alpha + Math.sign(alvo - copa.alpha) * (delta / 260), 0.42, 1));
    }
  }

  private enquadrarHeroi() {
    const camera = this.cameras.main;
    const limite = (centro: number, tela: number, mundo: number) =>
      tela >= mundo ? Math.round((mundo - tela) / 2) : Math.round(Phaser.Math.Clamp(centro - tela / 2, 0, mundo - tela));
    // Câmera e personagem arredondam a mesma posição; assim um não treme em relação ao outro.
    camera.setScroll(
      limite(Math.round(this.posicao.x), camera.width, this.mapa.largura * BLOCO),
      limite(Math.round(this.posicao.y) - 20, camera.height, this.mapa.altura * BLOCO),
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

  /** Folhas soltas no vento, em volta da câmera. */
  private criarFolhas() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!this.textures.exists("folha")) {
      const p = new Pincel(3, 2);
      p.ret(0, 0, 2, 1, "#ffffff");
      p.ret(1, 1, 2, 1, "#d8d8d8");
      this.textures.addCanvas("folha", p.canvas);
    }
    const { width, height } = this.scale;
    const acaso = sorteio(9);
    this.add
      .particles(0, 0, "folha", {
        x: { min: 0, max: width + 80 },
        y: { min: -10, max: height * 0.8 },
        speedX: { min: -34, max: -14 },
        speedY: { min: 8, max: 24 },
        lifespan: { min: 4000, max: 8000 },
        alpha: { values: [0, 0.9, 0.9, 0] },
        tint: [0xe8762c, 0xd23a1e, 0xf0c33c, 0xc7a73a],
        frequency: 420,
        advance: 3000 + acaso() * 2000,
      })
      .setScrollFactor(0)
      .setDepth(900_000);
  }
}
