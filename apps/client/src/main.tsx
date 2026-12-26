import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/jersey-15/latin-400.css";
import "./estilo.css";
import "./tela.css";
import { createRoot } from "react-dom/client";
import { abrirCenario } from "./cena/jogo.ts";
import { jogo } from "./jogo/estado.ts";
import { ConexaoDoPortal, endereco } from "./rede/portal.ts";
import { ConexaoDoVale } from "./rede/vale.ts";
import { Interface } from "./ui/Interface.tsx";

const elemento = document.getElementById("jogo");
const interfaceDoJogo = document.getElementById("interface");
if (!elemento || !interfaceDoJogo) throw new Error("A página está sem os elementos #jogo e #interface.");

// Se o computador não conseguir desenhar o cenário, a interface continua funcionando e explica o motivo.
const vale = new ConexaoDoVale(endereco());
let cenario: ReturnType<typeof abrirCenario> | null = null;
try {
  cenario = abrirCenario(elemento, vale);
} catch (erro) {
  console.error("Não foi possível abrir o cenário.", erro);
}

// Fechar a aba é sair: sem este aviso, o personagem ficaria parado no vale por mais vinte segundos.
window.addEventListener("pagehide", () => {
  if (vale.situacao !== "fora") cenario?.sair();
});

createRoot(interfaceDoJogo).render(
  <Interface
    portal={new ConexaoDoPortal()}
    aoEntrar={(ingresso) => {
      if (cenario) void cenario.entrar(ingresso);
      else jogo.mudar({ erro: "Este navegador não conseguiu ligar os gráficos (WebGL). Tente outro navegador." });
    }}
    acoes={{
      sair: () => cenario?.sair(),
      falar: (texto) => vale.falar(texto),
      agir: (qual) => cenario?.agir(qual),
      distribuir: (pontos) => vale.distribuir(pontos),
      redistribuir: () => vale.redistribuir(),
      aprender: (no) => vale.aprender(no),
      montarBarra: (barra) => vale.montarBarra(barra),
      tratar: (pedido) => vale.tratar(pedido),
      usar: (qual) => vale.usar(qual),
      viajar: (para) => vale.viajar(para),
      equipar: (troca) => vale.equipar(troca),
      trocarClasse: (classe) => vale.trocarClasse(classe),
    }}
  />,
);
