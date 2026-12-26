import path from "node:path";
import { fileURLToPath } from "node:url";
import { criarServidor } from "./app.ts";
import { abrirBanco } from "./banco/abrir.ts";

const ENTRE_TENTATIVAS_MS = 20_000;

const aqui = path.dirname(fileURLToPath(import.meta.url));
const porta = Number(process.env.PORT ?? 2567);
const pastaDoCliente = process.env.PASTA_DO_CLIENTE ?? path.resolve(aqui, "../../client/dist");

const servidor = criarServidor({ pastaDoCliente });

/** O jogo abre mesmo com o banco fora do ar: quem chega joga como visitante até ele responder. */
async function ligarBanco(): Promise<void> {
  try {
    const banco = await abrirBanco(process.env);
    if (!banco) return console.warn("Sem DATABASE_URL: as contas estão desligadas e todos jogam como visitantes.");
    servidor.ligarBanco(banco);
    console.log("Banco ligado: as contas estão funcionando.");
  } catch (erro) {
    // Só a mensagem: o endereço do banco tem a senha dentro.
    console.error(`O banco não abriu: ${(erro as Error).message}. Tento de novo em ${ENTRE_TENTATIVAS_MS / 1000} s.`);
    setTimeout(() => void ligarBanco(), ENTRE_TENTATIVAS_MS).unref();
  }
}

await ligarBanco();
await servidor.listen(porta);
console.log(`Arrebol no ar: http://localhost:${porta}`);
