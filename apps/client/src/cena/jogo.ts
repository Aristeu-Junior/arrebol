import * as Phaser from "phaser";
import { decodificarAparencia, ERRO_VERSAO } from "@arrebol/shared";
import { anotarNaConversa, jogo as estado } from "../jogo/estado.ts";
import { atualizarConta } from "../rede/conta.ts";
import type { ConexaoDoVale, Ingresso } from "../rede/vale.ts";
import { aquecer, Mundo } from "./Mundo.ts";
import { COR_DE_FUNDO, TelaDeTitulo } from "./TelaDeTitulo.ts";
import { ajustes } from "../jogo/ajustes.ts";
import { enquadrar, enquadrarMundo } from "./zoom.ts";

const medir = (noMundo: boolean) => {
  const janela = [window.innerWidth, window.innerHeight, window.devicePixelRatio || 1] as const;
  return noMundo ? enquadrarMundo(...janela, ajustes.ler().distancia) : enquadrar(...janela);
};

export function abrirCenario(elemento: HTMLElement, vale: ConexaoDoVale) {
  let noMundo = false;
  const quadro = medir(noMundo);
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

  phaser.events.once(Phaser.Core.Events.READY, () => setTimeout(aquecer, 400));

  const ajustar = (): boolean => {
    const novo = medir(noMundo);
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
      // Num celular, abrir o teclado encolhe a tela; recriar o mundo aí só atrapalharia quem escreve.
      if (document.activeElement instanceof HTMLInputElement && window.matchMedia("(pointer: coarse)").matches) {
        document.activeElement.addEventListener("blur", () => window.dispatchEvent(new Event("resize")), { once: true });
        return;
      }
      if (!ajustar()) return;
      if (phaser.scene.isActive("mundo")) phaser.scene.getScene("mundo").scene.restart({ vale });
      else if (phaser.scene.isActive("titulo")) phaser.scene.getScene("titulo").scene.restart();
    }, 150);
  });

  let distancia = ajustes.ler().distancia;
  ajustes.ouvir(() => {
    if (ajustes.ler().distancia === distancia) return;
    distancia = ajustes.ler().distancia;
    if (ajustar() && phaser.scene.isActive("mundo")) phaser.scene.getScene("mundo").scene.restart({ vale });
  });

  const mostrarTitulo = (erro: string | null) => {
    if (noMundo) {
      noMundo = false;
      ajustar();
      phaser.scene.stop("mundo");
      phaser.scene.start("titulo");
      // O servidor guarda o personagem logo depois da saída; um instante e a lista já vem certa.
      setTimeout(() => void atualizarConta(), 600);
    }
    estado.mudar({ tela: "titulo", painel: "nenhum", lugar: null, voltando: false, conversa: [], erro });
  };

  vale.aoFalar = ({ de, nome, texto }) => anotarNaConversa({ nome, texto, minha: de === vale.id });
  vale.aoReceberRecado = (texto) =>
    vale.situacao === "fora" ? mostrarTitulo(texto) : anotarNaConversa({ nome: null, texto });
  vale.aoMudar = (situacao) => estado.mudar({ voltando: situacao === "voltando" });
  phaser.events.on("mundo-falhou", (erro: string) => {
    void vale.sair();
    mostrarTitulo(erro);
  });

  let vestida = estado.ler().aparencia;
  estado.ouvir(() => {
    const { aparencia } = estado.ler();
    if (aparencia === vestida) return;
    vestida = aparencia;
    vale.vestir(aparencia);
  });

  return {
    async entrar(ingresso: Ingresso) {
      if (estado.ler().tela !== "titulo") return;
      const visitante = ingresso.tipo === "visitante";
      estado.mudar({ tela: "carregando", erro: null, visitante, ...(visitante ? { aparencia: ingresso.aparencia } : {}) });
      try {
        await vale.entrar(ingresso);
      } catch (erro) {
        console.warn("Não entrou no vale.", erro);
        mostrarTitulo(
          (erro as { code?: number }).code === ERRO_VERSAO
            ? "Saiu uma versão nova do jogo. Recarregue a página para continuar."
            : (erro as { definitivo?: boolean }).definitivo
              ? (erro as Error).message
              : "O servidor não abriu a porta do vale. Tente de novo em alguns segundos.",
        );
        return;
      }
      if (!visitante) estado.mudar({ aparencia: decodificarAparencia(vale.aparencia) });
      estado.mudar({ ficha: vale.ficha });
      noMundo = true;
      ajustar();
      phaser.scene.stop("titulo");
      phaser.scene.start("mundo", { vale });
    },
    /** Golpe ou esquiva pedidos pelos botões da tela. */
    agir(qual: number) {
      phaser.events.emit("agir", qual);
    },
    sair() {
      void vale.sair();
      mostrarTitulo(null);
    },
  };
}
