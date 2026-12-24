import { type Banco, bancoEmbutido, bancoPostgres } from "./Banco.ts";
import { migrar } from "./migracoes.ts";

/**
 * `DATABASE_URL` é um Postgres de verdade. `BANCO_EMBUTIDO` é uma pasta (ou "memoria")
 * e só serve para desenvolver: na hospedagem gratuita o disco é apagado a cada publicação.
 */
export async function abrirBanco(ambiente: NodeJS.ProcessEnv): Promise<Banco | null> {
  const { DATABASE_URL, BANCO_EMBUTIDO } = ambiente;
  if (DATABASE_URL?.trim()) return pronto(bancoPostgres(DATABASE_URL.trim()));
  if (!BANCO_EMBUTIDO) return null;
  const { PGlite } = await import("@electric-sql/pglite");
  return pronto(bancoEmbutido(await PGlite.create(BANCO_EMBUTIDO === "memoria" ? undefined : BANCO_EMBUTIDO)));
}

async function pronto(banco: Banco): Promise<Banco> {
  try {
    await migrar(banco);
    return banco;
  } catch (erro) {
    await banco.fechar().catch(() => undefined);
    throw erro;
  }
}
