import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { type Banco, bancoEmbutido, bancoPostgres } from "../src/banco/Banco.ts";
import { migrar } from "../src/banco/migracoes.ts";

/** Um banco vazio só para este teste: embutido por padrão, ou num Postgres de verdade se BANCO_DE_TESTE existir. */
export async function bancoDeTeste(): Promise<Banco> {
  const endereco = process.env.BANCO_DE_TESTE;
  if (!endereco) {
    const banco = bancoEmbutido(await PGlite.create());
    await migrar(banco);
    return banco;
  }
  const nome = `teste_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const chefe = new pg.Client(endereco);
  await chefe.connect();
  await chefe.query(`create database ${nome}`);
  await chefe.end();
  const url = new URL(endereco);
  url.pathname = `/${nome}`;
  const banco = bancoPostgres(url.href);
  await migrar(banco);
  return banco;
}
