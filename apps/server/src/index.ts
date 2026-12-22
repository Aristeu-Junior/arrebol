import path from "node:path";
import { fileURLToPath } from "node:url";
import { criarServidor } from "./app.ts";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const porta = Number(process.env.PORT ?? 2567);
const pastaDoCliente = process.env.PASTA_DO_CLIENTE ?? path.resolve(aqui, "../../client/dist");

const servidor = criarServidor({ pastaDoCliente });
await servidor.listen(porta);
console.log(`Arrebol no ar: http://localhost:${porta}`);
