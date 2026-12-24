import { parseArgs } from "node:util";
import { abrirTunel } from "./atraso.ts";
import { Robo } from "./Robo.ts";

const { values } = parseArgs({
  options: {
    quantos: { type: "string", default: "50" },
    segundos: { type: "string", default: "0" },
    endereco: { type: "string", default: "http://localhost:2567" },
    atraso: { type: "string", default: "0" },
    /** Procuram covis e lutam. */
    luta: { type: "boolean", default: false },
    "sem-esquiva": { type: "boolean", default: false },
    tremor: { type: "string", default: "0" },
  },
});
const quantos = Number(values.quantos);
const segundos = Number(values.segundos);
const atraso = Number(values.atraso);

let endereco = values.endereco;
if (atraso > 0) {
  const { port, hostname } = new URL(endereco);
  if (!["localhost", "127.0.0.1"].includes(hostname)) throw new Error("O atraso simulado só funciona com o servidor neste computador.");
  const tunel = await abrirTunel({ destino: Number(port), atraso, tremor: Number(values.tremor) });
  endereco = `http://127.0.0.1:${tunel.porta}`;
}

const robos = Array.from({ length: quantos }, () => new Robo(endereco, values.luta, !values["sem-esquiva"]));
for (const robo of robos) {
  await robo.entrar();
  await new Promise((ok) => setTimeout(ok, 40));
}
console.log(`${quantos} robôs no vale${atraso ? `, com ${atraso} ms de atraso` : ""}. ${segundos ? "" : "Ctrl+C para tirar."}`);

function resumo() {
  const soma = (de: (r: Robo) => number) => robos.reduce((total, r) => total + de(r), 0);
  return {
    dentro: robos.filter((r) => r.vale.situacao === "dentro").length,
    quedas: soma((r) => r.quedas),
    correcoes: soma((r) => r.vale.eu?.correcoes ?? 0),
    ajustes: soma((r) => r.vale.eu?.ajustes ?? 0),
    passosSemResposta: Math.max(...robos.map((r) => r.vale.eu?.aguardando ?? 0)),
    blocosAndados: Math.round(soma((r) => r.andado) / 32),
    ...(values.luta ? { vitorias: soma((r) => r.vitorias), derrotas: soma((r) => r.derrotas), danoSofrido: soma((r) => r.danoSofrido) } : {}),
    piorQuadroMs: Math.round(Math.max(...robos.map((r) => r.piorQuadro))),
  };
}

async function encerrar() {
  console.log(JSON.stringify(resumo()));
  await Promise.all(robos.map((r) => r.sair()));
  process.exit(0);
}
process.on("SIGINT", () => void encerrar());
process.on("SIGTERM", () => void encerrar());
if (segundos > 0) setTimeout(() => void encerrar(), segundos * 1000);
