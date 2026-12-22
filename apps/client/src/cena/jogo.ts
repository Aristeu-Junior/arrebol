import * as Phaser from "phaser";
import { COR_DE_FUNDO, TelaDeTitulo } from "./TelaDeTitulo.ts";
import { enquadrar } from "./zoom.ts";

const medir = () => enquadrar(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);

export function abrirCenario(elemento: HTMLElement): Phaser.Game {
  const quadro = medir();
  const jogo = new Phaser.Game({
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
    scene: TelaDeTitulo,
  });

  let espera: ReturnType<typeof setTimeout> | undefined;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const novo = medir();
      if (novo.largura === jogo.scale.width && novo.altura === jogo.scale.height && novo.zoom === jogo.scale.zoom) return;
      // Nesta ordem: com zoom 1, o resize do Phaser deixa no canvas o tamanho antigo, e o setZoom corrige.
      jogo.scale.resize(novo.largura, novo.altura);
      jogo.scale.setZoom(novo.zoom);
      jogo.scene.getScene("titulo").scene.restart();
    }, 150);
  });
  return jogo;
}
