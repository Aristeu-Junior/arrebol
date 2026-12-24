/** Um servidor só para os testes da árvore: igual ao outro, mas todo personagem novo nasce no nível 10. */
import { criarServidor } from "../apps/server/src/app.ts";
import { abrirBanco } from "../apps/server/src/banco/abrir.ts";

const banco = await abrirBanco({ BANCO_EMBUTIDO: "memoria" });
if (!banco) throw new Error("sem banco");
await banco.executar("alter table arrebol.personagens alter column nivel set default 10");
await criarServidor({ banco, pastaDoCliente: "apps/client/dist" }).listen(Number(process.argv[2]));
console.log("no ar");
