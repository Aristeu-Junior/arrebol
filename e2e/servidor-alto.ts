/** Um servidor só para testes: igual ao outro, mas todo personagem novo nasce no nível 10, com algum ouro e coisas para vender. */
import { criarServidor } from "../apps/server/src/app.ts";
import { abrirBanco } from "../apps/server/src/banco/abrir.ts";

const banco = await abrirBanco({ BANCO_EMBUTIDO: "memoria" });
if (!banco) throw new Error("sem banco");
await banco.executar("alter table arrebol.personagens alter column nivel set default 10");
const bolsa = { ouro: 30, itens: { presa: 3, maca: 1 }, feitos: ["boas-vindas"], ativos: {} };
await banco.executar(`alter table arrebol.personagens alter column bolsa set default '${JSON.stringify(bolsa)}'::jsonb`);
await criarServidor({ banco, pastaDoCliente: "apps/client/dist" }).listen(Number(process.argv[2]));
console.log("no ar");
