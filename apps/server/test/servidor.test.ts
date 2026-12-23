import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "@colyseus/sdk";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ERRO_VERSAO,
  type EstadoDoPortal,
  Mensagem,
  type RespostaDeStatus,
  SALA_PORTAL,
  VERSAO_DO_PROTOCOLO,
} from "@arrebol/shared";
import { criarServidor } from "../src/app.ts";

const PORTA = 20_000 + Math.floor(Math.random() * 20_000);
const ENDERECO = `http://127.0.0.1:${PORTA}`;
let servidor: ReturnType<typeof criarServidor>;

beforeAll(async () => {
  const pasta = mkdtempSync(path.join(tmpdir(), "arrebol-"));
  mkdirSync(path.join(pasta, "assets"));
  writeFileSync(path.join(pasta, "index.html"), "<title>Arrebol</title>");
  writeFileSync(path.join(pasta, "assets", "a.js"), "1");
  servidor = criarServidor({ pastaDoCliente: pasta });
  await servidor.listen(PORTA);
});

afterAll(async () => {
  await servidor.gracefullyShutdown(false);
});

const entrar = () =>
  new Client(ENDERECO).joinOrCreate<EstadoDoPortal>(SALA_PORTAL, { protocolo: VERSAO_DO_PROTOCOLO });

describe("rotas", () => {
  it("responde o status com a versão do protocolo", async () => {
    const resposta = await fetch(`${ENDERECO}/api/status`);
    const corpo = (await resposta.json()) as RespostaDeStatus;
    expect(resposta.status).toBe(200);
    expect(corpo).toMatchObject({ ok: true, jogo: "Arrebol", protocolo: VERSAO_DO_PROTOCOLO });
  });

  it("entrega o jogo com cabeçalhos de segurança e cache corretos", async () => {
    const pagina = await fetch(`${ENDERECO}/`);
    expect(await pagina.text()).toContain("Arrebol");
    expect(pagina.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(pagina.headers.get("cache-control")).toBe("no-cache");
    const arquivo = await fetch(`${ENDERECO}/assets/a.js`);
    expect(arquivo.headers.get("cache-control")).toContain("immutable");
  });
});

describe("portal", () => {
  it("conta quem entra e quem sai", async () => {
    const primeira = await entrar();
    const segunda = await entrar();
    expect(segunda.roomId).toBe(primeira.roomId);
    await vi.waitFor(() => expect(primeira.state.online).toBe(2), 3000);
    await segunda.leave();
    await vi.waitFor(() => expect(primeira.state.online).toBe(1), 3000);
    await primeira.leave();
  });

  it("responde ao ping", async () => {
    const sala = await entrar();
    const pong = new Promise<boolean>((ok) => sala.onMessage(Mensagem.Pong, () => ok(true)));
    sala.send(Mensagem.Ping);
    expect(await pong).toBe(true);
    await sala.leave();
  });

  it("recusa um cliente desatualizado", async () => {
    await expect(new Client(ENDERECO).joinOrCreate(SALA_PORTAL, { protocolo: 0 })).rejects.toMatchObject({
      code: ERRO_VERSAO,
    });
  });
});
