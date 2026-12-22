import "@fontsource/jersey-15/latin-400.css";
import "./estilo.css";
import { createRoot } from "react-dom/client";
import { abrirCenario } from "./cena/jogo.ts";
import { ConexaoDoPortal } from "./rede/portal.ts";
import { TelaInicial } from "./ui/TelaInicial.tsx";

const jogo = document.getElementById("jogo");
const interfaceDoJogo = document.getElementById("interface");
if (!jogo || !interfaceDoJogo) throw new Error("A página está sem os elementos #jogo e #interface.");

createRoot(interfaceDoJogo).render(<TelaInicial portal={new ConexaoDoPortal()} />);

// Se o computador não conseguir desenhar o cenário, a interface continua funcionando.
try {
  abrirCenario(jogo);
} catch (erro) {
  console.error("Não foi possível abrir o cenário.", erro);
}
