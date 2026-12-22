import * as Phaser from "phaser";
import { jogo as estado } from "../jogo/estado.ts";
import { Mundo } from "./Mundo.ts";
import { COR_DE_FUNDO, TelaDeTitulo } from "./TelaDeTitulo.ts";
import { enquadrar, type Medida, NO_MUNDO, NO_TITULO } from "./zoom.ts";

const medir = (medida: Medida) => enquadrar(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, medida);

export function abrirCenario(elemento: HTMLElement) {
  let medida = NO_TITULO;
  const quadro = medir(medida);
  const phaser = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: elemento,
    width: quadro.largura,
    height: quadro.altura,
    zoom: quadro.zoom,
    backgroundColor: COR_DE_FUNDO,
    pixelArt: true,
    roundPixels: true,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE },
    scene: [TelaDeTitulo, Mundo],
  });

  const ajustar = (): boolean => {
    const novo = medir(medida);
    const { width, height, zoom } = phaser.scale;
    if (novo.largura === width && novo.altura === height && novo.zoom === zoom) return false;
    // Nesta ordem: com zoom 1, o resize do Phaser deixa no canvas o tamanho antigo, e o setZoom corrige.
    phaser.scale.resize(novo.largura, novo.altura);
    phaser.scale.setZoom(novo.zoom);
    return true;
  };

  let espera: ReturnType<typeof setTimeout> | undefined;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!ajustar()) return;
      if (phaser.scene.isActive("mundo")) {
        const mundo = phaser.scene.getScene("mundo") as Mundo;
        mundo.scene.restart(mundo.situacao);
      } else if (phaser.scene.isActive("titulo")) {
        phaser.scene.getScene("titulo").scene.restart();
      }
    }, 150);
  });

  return {
    entrar() {
      if (estado.ler().tela !== "titulo") return;
      estado.mudar({ tela: "carregando", erro: null });
      medida = NO_MUNDO;
      ajustar();
      phaser.scene.stop("titulo");
      phaser.scene.start("mundo", {});
    },
    sair() {
      medida = NO_TITULO;
      ajustar();
      phaser.scene.stop("mundo");
      phaser.scene.start("titulo");
      estado.mudar({ tela: "titulo", painel: "nenhum", lugar: null });
    },
  };
}
