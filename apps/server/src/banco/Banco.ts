import type { PGlite } from "@electric-sql/pglite";
import pg from "pg";

type Linha = Record<string, unknown>;

export interface Consultas {
  consultar<T extends Linha = Linha>(sql: string, valores?: unknown[]): Promise<T[]>;
}

/** O pouco que o jogo pede de um banco. Tudo o que é Postgres serve. */
export interface Banco extends Consultas {
  /** Tudo o que `fazer` escrever vale junto, ou nada vale. */
  transacao<T>(fazer: (dentro: Consultas) => Promise<T>): Promise<T>;
  /** Vários comandos de uma vez, sem valores. Só para as migrações. */
  executar(sql: string): Promise<void>;
  fechar(): Promise<void>;
}

/** Violação de "não pode repetir". */
export const ehRepetido = (erro: unknown): boolean => (erro as { code?: string } | null)?.code === "23505";

export function bancoPostgres(endereco: string): Banco {
  const piscina = new pg.Pool({
    connectionString: endereco,
    max: 5,
    // Sem conexões paradas, o banco gratuito pode dormir quando ninguém joga.
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    // Contado aqui e não no banco: os intermediários de conexão recusam limites pedidos na abertura.
    query_timeout: 15_000,
  });
  // O banco pode fechar uma conexão parada a qualquer momento; sem isto, o servidor inteiro cairia junto.
  piscina.on("error", (erro) => console.warn("Uma conexão parada com o banco se fechou.", erro.message));
  return {
    consultar: async <T extends Linha>(sql: string, valores?: unknown[]) => (await piscina.query<T>(sql, valores)).rows,
    async transacao(fazer) {
      const conexao = await piscina.connect();
      let quebrada: Error | undefined;
      try {
        await conexao.query("begin");
        const resultado = await fazer({
          consultar: async <T extends Linha>(sql: string, valores?: unknown[]) => (await conexao.query<T>(sql, valores)).rows,
        });
        await conexao.query("commit");
        return resultado;
      } catch (erro) {
        await conexao.query("rollback").catch((outro: Error) => (quebrada = outro));
        throw erro;
      } finally {
        conexao.release(quebrada);
      }
    },
    executar: async (sql) => void (await piscina.query(sql)),
    fechar: () => piscina.end(),
  };
}

/** Um Postgres dentro do próprio processo, para desenvolver e testar sem instalar nada. */
export function bancoEmbutido(pglite: PGlite): Banco {
  return {
    consultar: async <T extends Linha>(sql: string, valores?: unknown[]) => (await pglite.query<T>(sql, valores)).rows,
    transacao: (fazer) =>
      pglite.transaction((t) =>
        fazer({ consultar: async <T extends Linha>(sql: string, valores?: unknown[]) => (await t.query<T>(sql, valores)).rows }),
      ),
    executar: async (sql) => void (await pglite.exec(sql)),
    fechar: () => pglite.close(),
  };
}
