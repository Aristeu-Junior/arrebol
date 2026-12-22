import "@fontsource/jersey-15/latin-400.css";
import "./estilo.css";
import { createRoot } from "react-dom/client";
import { abrirCenario } from "./cena/jogo.ts";
import { jogo } from "./jogo/estado.ts";
import { ConexaoDoPortal } from "./rede/portal.ts";
import { Interface } from "./ui/Interface.tsx";

const elemento = document.getElementById("jogo");
const interfaceDoJogo = document.getElementById("interface");
if (!elemento || !interfaceDoJogo) throw new Error("A página está sem os elementos #jogo e #interface.");

// Se o computador não conseguir desenhar o cenário, a interface continua funcionando e explica o motivo.
let cenario: ReturnType<typeof abrirCenario> | null = null;
try {
  cenario = abrirCenario(elemento);
} catch (erro) {
  console.error("Não foi possível abrir o cenário.", erro);
}

createRoot(interfaceDoJogo).render(
  <Interface
    portal={new ConexaoDoPortal()}
    aoEntrar={() => {
      if (cenario) cenario.entrar();
      else jogo.mudar({ erro: "Este navegador não conseguiu ligar os gráficos (WebGL). Tente outro navegador." });
    }}
    aoSair={() => cenario?.sair()}
  />,
);
