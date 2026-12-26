import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { abrirBanco } from "../src/banco/abrir.ts";
import { Contas } from "../src/contas/Contas.ts";

it("sem configuração não há banco, e um endereço errado é recusado em vez de fingir que funcionou", async () => {
  expect(await abrirBanco({})).toBeNull();
  expect(await abrirBanco({ DATABASE_URL: "  " })).toBeNull();
  await expect(abrirBanco({ DATABASE_URL: "postgres://ninguem@127.0.0.1:1/nada" })).rejects.toThrow();
});

it("o banco de desenvolvimento lembra das contas depois de reabrir", async () => {
  const pasta = path.join(mkdtempSync(path.join(tmpdir(), "arrebol-")), "dados");
  const antes = await abrirBanco({ BANCO_EMBUTIDO: pasta });
  if (!antes) throw new Error("não abriu");
  await new Contas(antes).criar("ana", "um dragão na ponte");
  await antes.fechar();
  const depois = await abrirBanco({ BANCO_EMBUTIDO: pasta });
  if (!depois) throw new Error("não reabriu");
  await new Contas(depois).entrar("ana", "um dragão na ponte");
  await depois.fechar();
}, 30_000);
