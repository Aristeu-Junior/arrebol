import * as Phaser from "phaser";
import {
  ALCANCE_DA_PROSA, type Bolsa, destinoDe, disponiveis, emAndamento, entregaveis, morador, type NomeDeMorador, type NomeDeObjetivo, NOMES_DE_MORADOR, type Ponto,
} from "@arrebol/shared";
import { desenharNome } from "../arte/letras.ts";
import { Pincel } from "../arte/pincel.ts";
import { Letreiro } from "./Gente.ts";
import { Personagem } from "./Personagem.ts";

const PROFUNDIDADE_DO_NOME = 1_100_000;
const ALTURA_DO_NOME = 50;
const RUMOS = 16;
/** Mais perto que isto, a seta do rumo já não ajuda. */
const CHEGOU = 150;

type Sinal = "pede" | "recebe" | null;

function olharPara(de: Ponto, ate: Ponto) {
  const [dx, dy] = [ate.x - de.x, ate.y - de.y];
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "direita" : "esquerda";
  return dy > 0 ? "baixo" : "cima";
}

/** Quem mora no vale. Não viaja pela rede: todos os navegadores os veem no mesmo lugar, e só o trato passa pelo servidor. */
export class Moradores {
  private readonly gente = new Map<NomeDeMorador, { personagem: Personagem; nome: Letreiro; sinal: Phaser.GameObjects.Image }>();
  private readonly seta: Phaser.GameObjects.Image;
  private sinais: Partial<Record<NomeDeMorador, Sinal>> = {};
  private lidos: { bolsa: Bolsa | null; nivel: number } = { bolsa: null, nivel: 0 };

  constructor(private readonly cena: Phaser.Scene) {
    this.desenharSinais();
    for (const quem of NOMES_DE_MORADOR) {
      const { aparencia, nome } = morador(quem);
      const personagem = new Personagem(cena);
      personagem.vestir(aparencia).catch((erro: unknown) => console.warn(`${nome} não carregou.`, erro));
      const letreiro = new Letreiro(cena, desenharNome(nome, "#9fe8c8"), PROFUNDIDADE_DO_NOME);
      const sinal = cena.add.image(0, 0, "sinal-pede").setDepth(PROFUNDIDADE_DO_NOME + 1).setVisible(false);
      this.gente.set(quem, { personagem, nome: letreiro, sinal });
    }
    this.seta = cena.add.image(0, 0, "rumo-0").setDepth(PROFUNDIDADE_DO_NOME).setVisible(false);
  }

  private desenharSinais() {
    const { textures } = this.cena;
    const nova = (chave: string, lado: number, pintar: (p: Pincel) => void) => {
      if (textures.exists(chave)) return;
      const p = new Pincel(lado, lado);
      pintar(p);
      p.contorno("#17112b");
      textures.addCanvas(chave, p.canvas);
    };
    nova("sinal-pede", 15, (p) => {
      p.poligono([[5, 1], [10, 1], [9, 9], [6, 9]], "#ffd24a");
      p.ret(6, 1, 1, 7, "#fff3b0");
      p.ret(6, 11, 3, 3, "#ffd24a");
    });
    nova("sinal-recebe", 15, (p) => {
      // Um visto: há algo a entregar aqui.
      p.traco([[2, 7], [6, 11], [12, 3]], 1.6, 1.6, "#8fe388");
      p.traco([[3, 7], [6, 10], [12, 3]], 0.6, 0.6, "#e4ffd8");
    });
    for (let i = 0; i < RUMOS; i++) {
      nova(`rumo-${i}`, 17, (p) => {
        const a = (i / RUMOS) * Math.PI * 2;
        const ponto = (longe: number, giro: number) => [8.5 + Math.cos(a + giro) * longe, 8.5 + Math.sin(a + giro) * longe] as const;
        p.poligono([ponto(7.4, 0), ponto(6.4, 2.45), ponto(2.6, Math.PI), ponto(6.4, -2.45)], "#ffd24a");
      });
    }
  }

  /** O morador debaixo de um ponto do mundo. */
  em({ x, y }: Ponto): NomeDeMorador | null {
    return NOMES_DE_MORADOR.find((quem) => {
      const { onde } = morador(quem);
      return Math.abs(x - onde.x) < 18 && y < onde.y + 8 && y > onde.y - 56;
    }) ?? null;
  }

  /** Quem está ao alcance da voz, o mais perto primeiro. */
  perto({ x, y }: Ponto): NomeDeMorador | null {
    let [melhor, menor]: [NomeDeMorador | null, number] = [null, ALCANCE_DA_PROSA];
    for (const quem of NOMES_DE_MORADOR) {
      const { onde } = morador(quem);
      const distancia = Math.hypot(onde.x - x, onde.y - y);
      if (distancia <= menor) [melhor, menor] = [quem, distancia];
    }
    return melhor;
  }

  private lerSinais(bolsa: Bolsa, nivel: number) {
    if (bolsa === this.lidos.bolsa && nivel === this.lidos.nivel) return;
    this.lidos = { bolsa, nivel };
    this.sinais = Object.fromEntries(
      NOMES_DE_MORADOR.map((quem) => [quem, entregaveis(bolsa, quem).length > 0 ? "recebe" : disponiveis(bolsa, nivel, quem).length > 0 ? "pede" : null]),
    );
  }

  atualizar(eu: Ponto, bolsa: Bolsa, nivel: number, seguindo: NomeDeObjetivo | null, lutando: boolean, agora: number) {
    this.lerSinais(bolsa, nivel);
    const { scrollX, scrollY, width, height } = this.cena.cameras.main;
    for (const [quem, { personagem, nome, sinal }] of this.gente) {
      const { onde, direcao } = morador(quem);
      const visivel = onde.x > scrollX - 60 && onde.x < scrollX + width + 60 && onde.y > scrollY - 20 && onde.y < scrollY + height + 90;
      nome.desenho.setVisible(visivel);
      const qual = this.sinais[quem] ?? null;
      sinal.setVisible(visivel && qual !== null);
      if (!visivel) continue;
      const conversando = Math.hypot(onde.x - eu.x, onde.y - eu.y) <= ALCANCE_DA_PROSA;
      personagem.atualizar(onde, conversando ? olharPara(onde, eu) : direcao, false, agora);
      nome.por({ x: onde.x, y: onde.y - ALTURA_DO_NOME });
      nome.desenho.setAlpha(lutando ? 0.25 : 1);
      if (qual) sinal.setTexture(`sinal-${qual}`).setPosition(Math.round(onde.x) + 0.5, Math.round(onde.y - ALTURA_DO_NOME - 24 + Math.sin(agora / 260) * 2) + 0.5).setAlpha(lutando ? 0.4 : 1);
    }
    this.apontar(eu, bolsa, seguindo, lutando);
  }

  /** Uma seta em volta da pessoa, para o lado do objetivo que ela segue. */
  private apontar(eu: Ponto, bolsa: Bolsa, seguindo: NomeDeObjetivo | null, lutando: boolean) {
    const qual = seguindo && bolsa.ativos[seguindo] !== undefined ? seguindo : (emAndamento(bolsa)[0] ?? null);
    const destino = qual && destinoDe(bolsa, qual).onde;
    const [dx, dy] = destino ? [destino.x - eu.x, destino.y - eu.y] : [0, 0];
    const mostrar = destino !== null && !lutando && Math.hypot(dx, dy) > CHEGOU;
    this.seta.setVisible(mostrar);
    if (!mostrar) return;
    const passo = (Math.round((Math.atan2(dy, dx) / (Math.PI * 2)) * RUMOS) + RUMOS) % RUMOS;
    const giro = (passo / RUMOS) * Math.PI * 2;
    this.seta.setTexture(`rumo-${passo}`).setPosition(Math.round(eu.x + Math.cos(giro) * 48) + 0.5, Math.round(eu.y - 22 + Math.sin(giro) * 44) + 0.5);
  }

  destruir() {
    for (const { personagem, nome, sinal } of this.gente.values()) {
      personagem.destruir();
      nome.destruir();
      sinal.destroy();
    }
    this.gente.clear();
    this.seta.destroy();
  }
}
