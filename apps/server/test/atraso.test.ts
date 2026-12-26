import { createConnection, createServer } from "node:net";
import { expect, it } from "vitest";
import { abrirTunel } from "../robos/atraso.ts";

it("o túnel atrasa sem trocar a ordem dos dados", async () => {
  const eco = createServer((s) => void s.setNoDelay(true).pipe(s));
  await new Promise<void>((ok) => eco.listen(0, ok));
  const tunel = await abrirTunel({ destino: (eco.address() as { port: number }).port, atraso: 60, tremor: 30 });
  const cliente = createConnection(tunel.porta, "127.0.0.1").setNoDelay(true);
  let recebido = "";
  cliente.on("data", (d) => (recebido += d));
  let enviado = "";
  const inicio = performance.now();
  let primeiro = 0;
  cliente.once("data", () => (primeiro = performance.now() - inicio));
  for (let i = 0; i < 400; i++) {
    cliente.write(`${i};`);
    enviado += `${i};`;
    await new Promise((ok) => setTimeout(ok, i % 3 ? 0 : 1));
  }
  await expect.poll(() => recebido.length, { timeout: 5000 }).toBe(enviado.length);
  expect(recebido).toBe(enviado);
  expect(primeiro).toBeGreaterThanOrEqual(58);
  cliente.destroy();
  await tunel.fechar();
  eco.close();
});
