import * as Phaser from "phaser";
import { bencaosDe, decodificarAparencia, type NomeDeHabilidade, type Ponto } from "@arrebol/shared";
import { desenharBalao, desenharNome } from "../arte/letras.ts";
import type { ConexaoDoVale, OutroNaTela } from "../rede/vale.ts";
import { Personagem } from "./Personagem.ts";

/** Nomes e balões ficam por cima da penumbra, para se ler bem ao entardecer. */
const PROFUNDIDADE = { nome: 1_100_000, balao: 1_200_000 } as const;
const ALTURA_DO_NOME = 48;
const COR_DO_NOME = "#ffeccf";
const COR_DO_VISITANTE = "#bda3bb";
const corDe = (visto: OutroNaTela) => (visto.visitante ? COR_DO_VISITANTE : COR_DO_NOME);
const MARGEM_DO_BALAO = 3;

let numero = 0;

/** Texto que vira imagem uma vez e depois só muda de lugar. */
export class Letreiro {
  private readonly chave = `letreiro:${++numero}`;
  readonly desenho: Phaser.GameObjects.Image;

  constructor(
    private readonly cena: Phaser.Scene,
    canvas: HTMLCanvasElement,
    private readonly profundidade: number,
  ) {
    cena.textures.addCanvas(this.chave, canvas);
    this.desenho = cena.add.image(0, 0, this.chave).setOrigin(0);
  }

  /** `pe` é o meio da borda de baixo. */
  por(pe: Ponto, dentroDaTela = false) {
    const { width, height } = this.desenho;
    let x = Math.round(pe.x - width / 2);
    let y = Math.round(pe.y - height);
    if (dentroDaTela) {
      const { scrollX, scrollY, width: tela, height: alturaDaTela } = this.cena.cameras.main;
      // Balão sem dono à vista só confunde: quem está fora da tela aparece na lista da conversa.
      const dono = { x: pe.x - scrollX, y: pe.y - scrollY };
      this.desenho.setVisible(dono.x > -8 && dono.x < tela + 8 && dono.y > -ALTURA_DO_NOME && dono.y < alturaDaTela);
      x = Phaser.Math.Clamp(x, scrollX + MARGEM_DO_BALAO, Math.max(scrollX + MARGEM_DO_BALAO, scrollX + tela - width - MARGEM_DO_BALAO));
      y = Math.max(y, scrollY + MARGEM_DO_BALAO);
    }
    this.desenho.setPosition(x, y).setDepth(this.profundidade + pe.y);
  }

  destruir() {
    this.desenho.destroy();
    this.cena.textures.remove(this.chave);
  }
}

interface Vizinho {
  personagem: Personagem;
  nome: Letreiro;
  comoSeChama: string;
  vestida: string;
}

/** Desenha os outros jogadores e o que cada um diz. */
export class Gente {
  private readonly vizinhos = new Map<string, Vizinho>();
  private readonly baloes = new Map<string, { texto: string; letreiro: Letreiro }>();

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly vale: ConexaoDoVale,
  ) {}

  golpear(id: string, qual: number, nome: NomeDeHabilidade | null) {
    this.vizinhos.get(id)?.personagem.golpear(qual, nome, performance.now());
  }

  piscar(id: string) {
    this.vizinhos.get(id)?.personagem.piscar(performance.now());
  }

  onde(id: string): Ponto | null {
    return this.vale.verOutros(performance.now()).get(id)?.pose ?? null;
  }

  /** `lutando` apaga os nomes de quem está longe: na luta, o que importa é o inimigo. */
  atualizar(eu: Ponto, lutando: boolean, aoVer: (onde: Ponto, visto: OutroNaTela) => void) {
    const agora = performance.now();
    const vistos = this.vale.verOutros(agora);
    for (const [id, vizinho] of this.vizinhos) if (!vistos.has(id)) this.tirar(id, vizinho);
    const cabecas = new Map<string, Ponto>([[this.vale.id ?? "", { x: eu.x, y: eu.y - ALTURA_DO_NOME }]]);
    for (const [id, visto] of vistos) {
      const vizinho = this.vizinhos.get(id) ?? this.receber(id, visto);
      if (visto.aparencia !== vizinho.vestida) this.vestir(vizinho, visto.aparencia);
      if (`${visto.nome} ${visto.nivel}` !== vizinho.comoSeChama) this.batizar(vizinho, visto);
      const { x, y, direcao, andando } = visto.pose;
      const bencaos = bencaosDe(visto.bencaos);
      vizinho.personagem.petrificado = bencaos.includes("pedra");
      vizinho.personagem.atualizar({ x, y }, direcao, andando, agora, visto.vida > 0);
      if (visto.vida > 0) aoVer({ x, y }, visto);
      vizinho.nome.por({ x, y: y - ALTURA_DO_NOME });
      // Quem caiu e ainda pode voltar fica meio apagado.
      const alfa = visto.ausente ? 0.45 : bencaos.includes("sumido") ? 0.4 : 1;
      vizinho.personagem.desenho.setAlpha(alfa);
      vizinho.nome.desenho.setAlpha(lutando ? alfa * 0.25 : alfa);
      cabecas.set(id, { x, y: y - ALTURA_DO_NOME - 13 });
    }
    this.mostrarBaloes(cabecas, agora);
  }

  destruir() {
    for (const [id, vizinho] of this.vizinhos) this.tirar(id, vizinho);
    for (const { letreiro } of this.baloes.values()) letreiro.destruir();
    this.baloes.clear();
  }

  private receber(id: string, visto: OutroNaTela): Vizinho {
    const personagem = new Personagem(this.cena);
    const nome = new Letreiro(this.cena, desenharNome(`${visto.nome}  Nv ${visto.nivel}`, corDe(visto)), PROFUNDIDADE.nome);
    const vizinho = { personagem, nome, comoSeChama: `${visto.nome} ${visto.nivel}`, vestida: "" };
    this.vizinhos.set(id, vizinho);
    return vizinho;
  }

  private vestir(vizinho: Vizinho, aparencia: string) {
    vizinho.vestida = aparencia;
    vizinho.personagem.vestir(decodificarAparencia(aparencia)).catch((erro: unknown) => {
      console.warn("A roupa de alguém não carregou.", erro);
      // Tenta de novo daqui a pouco, sem insistir a cada quadro.
      setTimeout(() => {
        if (vizinho.vestida === aparencia) vizinho.vestida = "";
      }, 5000);
    });
  }

  private batizar(vizinho: Vizinho, visto: OutroNaTela) {
    vizinho.nome.destruir();
    vizinho.nome = new Letreiro(this.cena, desenharNome(`${visto.nome}  Nv ${visto.nivel}`, corDe(visto)), PROFUNDIDADE.nome);
    vizinho.comoSeChama = `${visto.nome} ${visto.nivel}`;
  }

  private tirar(id: string, { personagem, nome }: Vizinho) {
    personagem.destruir();
    nome.destruir();
    this.vizinhos.delete(id);
  }

  private mostrarBaloes(cabecas: ReadonlyMap<string, Ponto>, agora: number) {
    const falando = this.vale.verBaloes(agora);
    for (const [id, { texto, letreiro }] of this.baloes) {
      if (falando.get(id)?.texto === texto && cabecas.has(id)) continue;
      letreiro.destruir();
      this.baloes.delete(id);
    }
    for (const [id, { texto }] of falando) {
      const cabeca = cabecas.get(id);
      if (!cabeca) continue;
      let balao = this.baloes.get(id);
      if (!balao) {
        balao = { texto, letreiro: new Letreiro(this.cena, desenharBalao(texto), PROFUNDIDADE.balao) };
        this.baloes.set(id, balao);
      }
      balao.letreiro.por(cabeca, true);
    }
  }
}
