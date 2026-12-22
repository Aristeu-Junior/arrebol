import { createConnection, createServer, type Socket } from "node:net";

/**
 * Túnel que imita uma internet lenta: tudo o que passa espera metade do atraso
 * na ida e metade na volta, com um tremor, e sem trocar a ordem.
 */
export async function abrirTunel({ destino, porta = 0, atraso, tremor = 0 }: {
  destino: number;
  porta?: number;
  /** Ida e volta, em milissegundos. */
  atraso: number;
  tremor?: number;
}) {
  const conexoes = new Set<Socket>();
  const passar = (de: Socket, para: Socket) => {
    let livreEm = 0;
    const depois = (fazer: () => void) => {
      const agora = performance.now();
      livreEm = Math.max(livreEm, agora + (atraso + Math.random() * tremor) / 2);
      setTimeout(fazer, livreEm - agora);
    };
    de.on("data", (dados) => depois(() => para.writable && para.write(dados)));
    de.on("end", () => depois(() => para.end()));
    de.on("error", () => para.destroy());
    de.on("close", () => depois(() => para.destroy()));
  };
  const servidor = createServer((entrada) => {
    const saida = createConnection(destino, "127.0.0.1");
    for (const ponta of [entrada, saida]) {
      ponta.setNoDelay(true);
      conexoes.add(ponta);
      ponta.on("close", () => conexoes.delete(ponta));
    }
    passar(entrada, saida);
    passar(saida, entrada);
  });
  await new Promise<void>((ok) => servidor.listen(porta, ok));
  const endereco = servidor.address();
  return {
    porta: typeof endereco === "object" && endereco ? endereco.port : porta,
    /** Derruba todas as conexões de uma vez, como quando a internet cai. */
    derrubar: () => conexoes.forEach((ponta) => ponta.destroy()),
    fechar: () => {
      conexoes.forEach((ponta) => ponta.destroy());
      return new Promise<void>((ok) => servidor.close(() => ok()));
    },
  };
}
