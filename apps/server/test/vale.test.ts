import { Client, type Room } from "@colyseus/sdk";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  APARENCIA_PADRAO, cabe, codificarAparencia, criarPousoAlto, ERRO_VERSAO, ESCALA_DA_POSICAO, type EstadoDoVale, type Fala, Mensagem,
  SALA_VALE, VERSAO_DO_PROTOCOLO,
} from "@arrebol/shared";
import { criarServidor } from "../src/app.ts";
import type { Vale } from "../src/salas/Vale.ts";
import { matchMaker } from "@colyseus/core";

const PORTA = 20_000 + Math.floor(Math.random() * 20_000);
const ENDERECO = `http://127.0.0.1:${PORTA}`;
const servidor = criarServidor();
const mapa = criarPousoAlto();
type Sala = Room<any, EstadoDoVale>;
const abertas: Sala[] = [];

beforeAll(() => servidor.listen(PORTA));
afterAll(() => servidor.gracefullyShutdown(false));
afterEach(async () => {
  await Promise.all(abertas.splice(0).map((sala) => sala.leave().catch(() => undefined)));
});

async function entrar(nome: string, opcoes: Record<string, unknown> = {}): Promise<Sala> {
  const sala = await new Client(ENDERECO).joinOrCreate<EstadoDoVale>(SALA_VALE, {
    protocolo: VERSAO_DO_PROTOCOLO, nome, aparencia: codificarAparencia(APARENCIA_PADRAO), ...opcoes,
  });
  sala.reconnection.enabled = false;
  for (const tipo of [Mensagem.Falar, Mensagem.Recado]) sala.onMessage(tipo, () => undefined);
  abertas.push(sala);
  await vi.waitFor(() => expect(sala.state.jogadores?.get(sala.sessionId)).toBeDefined(), 3000);
  return sala;
}

const eu = (sala: Sala) => {
  const jogador = sala.state.jogadores.get(sala.sessionId);
  if (!jogador) throw new Error("sem personagem");
  return { ...jogador, x: jogador.x / ESCALA_DA_POSICAO, y: jogador.y / ESCALA_DA_POSICAO, ultimo: jogador.ultimo };
};
const nomes = (sala: Sala) => [...sala.state.jogadores.values()].map((j) => j.nome).sort();
const naSala = (sala: Sala) => matchMaker.getLocalRoomById(sala.roomId) as unknown as Vale;
const levar = (sala: Sala, x: number, y: number) => naSala(sala).levar(sala.sessionId, { x, y });
const ouvir = (sala: Sala, tipo: string) => {
  const recebidas: any[] = [];
  sala.onMessage(tipo, (m: unknown) => recebidas.push(m));
  return recebidas;
};

describe("entrar no vale", () => {
  it("nasce em lugar livre, com o nome e a roupa conferidos", async () => {
    const ana = await entrar("  Ana\u200B ", { aparencia: "lixo" });
    expect(eu(ana)).toMatchObject({ nome: "Ana", aparencia: codificarAparencia(APARENCIA_PADRAO), ausente: false });
    expect(cabe(mapa, eu(ana).x, eu(ana).y)).toBe(true);
  });

  it("não nasce em cima de quem já está na praça", async () => {
    const salas = [];
    for (let i = 0; i < 6; i++) salas.push(await entrar(`Pessoa ${"abcdef"[i]}`));
    const lugares = salas.map(eu);
    for (const [i, a] of lugares.entries()) {
      for (const b of lugares.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(18);
    }
  });

  it("quem não manda nome entra como Viajante e nomes iguais ganham número", async () => {
    const salas = [await entrar(""), await entrar("Ana"), await entrar("ana")];
    await vi.waitFor(() => expect(nomes(salas[0] as Sala)).toEqual(["Ana", "Viajante", "ana 2"]), 3000);
  });

  it("recusa versão antiga", async () => {
    await expect(entrar("Ana", { protocolo: 1 })).rejects.toMatchObject({ code: ERRO_VERSAO });
  });
});

describe("andar", () => {
  it("anda o que foi pedido, e os outros veem", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    levar(ana, mapa.nascer.x, mapa.nascer.y);
    await vi.waitFor(() => expect(eu(ana).x).toBeCloseTo(mapa.nascer.x, 0), 3000);
    ana.send(Mensagem.Andar, [1, ...Array.from({ length: 15 }, () => [127, 0]).flat()]);
    await vi.waitFor(() => expect(eu(ana).ultimo).toBe(15), 3000);
    expect(eu(ana).x - mapa.nascer.x).toBeCloseTo(32, 0);
    await vi.waitFor(() => expect(beto.state.jogadores.get(ana.sessionId)?.x).toBe(ana.state.jogadores.get(ana.sessionId)?.x), 3000);
    // O número do passo só interessa ao dono.
    expect(beto.state.jogadores.get(ana.sessionId)?.ultimo).toBeFalsy();
  });

  it("anda na velocidade certa pelo relógio de verdade", async () => {
    const ana = await entrar("Ana");
    const inicio = performance.now();
    let seq = 1;
    const relogio = setInterval(() => {
      for (; seq < ((performance.now() - inicio) / 1000) * 60; seq += 3) ana.send(Mensagem.Andar, [seq, 0, 127, 0, 127, 0, 127]);
    }, 25);
    await new Promise((ok) => setTimeout(ok, 1500));
    clearInterval(relogio);
    // Sobram só os lotes a caminho e a batida de espera do começo.
    expect(seq - (eu(ana).ultimo ?? 0)).toBeLessThan(18);
  });

  it("aguenta mensagens malformadas sem cair nem mexer ninguém", async () => {
    const ana = await entrar("Ana");
    const antes = eu(ana);
    for (const lixo of [null, "x", {}, [1], [1, 9999, 0], [1, Number.NaN, 0], { x: 5000, y: 5000 }]) ana.send(Mensagem.Andar, lixo);
    for (const lixo of [null, 5, { a: 1 }]) {
      ana.send(Mensagem.Falar, lixo);
      ana.send(Mensagem.Vestir, lixo);
    }
    await new Promise((ok) => setTimeout(ok, 300));
    expect(eu(ana)).toMatchObject({ x: antes.x, y: antes.y });
    expect(ana.connection.isOpen).toBe(true);
  });
});

describe("ver só quem está perto", () => {
  it("quem se afasta some, quem volta aparece", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    await vi.waitFor(() => expect(nomes(ana)).toEqual(["Ana", "Beto"]), 3000);
    const { x, y } = eu(beto);
    levar(beto, 200, 1700);
    await vi.waitFor(() => expect(nomes(ana)).toEqual(["Ana"]), 3000);
    expect(nomes(beto)).toEqual(["Beto"]);
    expect(ana.state.pessoas).toBe(2);
    levar(beto, x, y);
    await vi.waitFor(() => expect(nomes(ana)).toEqual(["Ana", "Beto"]), 3000);
    expect(eu(beto).ultimo).toBeDefined();
  });

  it("quem sai do jogo some para todos", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    await vi.waitFor(() => expect(nomes(ana)).toHaveLength(2), 3000);
    await beto.leave();
    await vi.waitFor(() => expect(nomes(ana)).toEqual(["Ana"]), 3000);
  });
});

describe("conversa e roupa", () => {
  it("a fala chega limpa a quem está perto, e só a eles", async () => {
    const [ana, beto, caio] = [await entrar("Ana"), await entrar("Beto"), await entrar("Caio")];
    levar(caio, 200, 1700);
    await vi.waitFor(() => expect(nomes(ana)).toEqual(["Ana", "Beto"]), 3000);
    const [emAna, emBeto, emCaio] = [ana, beto, caio].map((s) => ouvir(s, Mensagem.Falar)) as [Fala[], Fala[], Fala[]];
    ana.send(Mensagem.Falar, "  oi,\n gente  ");
    await vi.waitFor(() => expect(emBeto).toEqual([{ de: ana.sessionId, nome: "Ana", texto: "oi, gente" }]), 3000);
    expect(emAna).toHaveLength(1);
    expect(emCaio).toHaveLength(0);
  });

  it("segura quem fala rápido demais e avisa", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    const falas = ouvir(beto, Mensagem.Falar);
    const recados = ouvir(ana, Mensagem.Recado);
    for (let i = 0; i < 15; i++) ana.send(Mensagem.Falar, `spam ${i}`);
    await vi.waitFor(() => expect(recados.length).toBeGreaterThan(0), 3000);
    await new Promise((ok) => setTimeout(ok, 200));
    expect(falas.length).toBeLessThanOrEqual(5);
    expect(recados).toHaveLength(1);
  });

  it("a roupa nova aparece para os outros, já conferida", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    const nova = codificarAparencia({ ...APARENCIA_PADRAO, raca: "elfo" });
    ana.send(Mensagem.Vestir, nova);
    await vi.waitFor(() => expect(beto.state.jogadores.get(ana.sessionId)?.aparencia).toContain("elfo"), 3000);
  });
});

describe("queda de conexão", () => {
  it("guarda o lugar, marca como ausente e devolve o personagem onde estava", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    levar(ana, mapa.nascer.x + 64, mapa.nascer.y);
    await vi.waitFor(() => expect(eu(ana).x).toBeCloseTo(mapa.nascer.x + 64, 0), 3000);
    const token = ana.reconnectionToken;
    ana.connection.close(4010);
    await vi.waitFor(() => expect(beto.state.jogadores.get(ana.sessionId)?.ausente).toBe(true), 3000);

    // Enquanto isso, Beto vai embora: Ana não pode voltar e ver um fantasma dele.
    await beto.leave();
    const volta = await new Client(ENDERECO).reconnect<EstadoDoVale>(token);
    abertas.push(volta as Sala);
    await vi.waitFor(() => expect(nomes(volta as Sala)).toEqual(["Ana"]), 3000);
    expect(eu(volta as Sala)).toMatchObject({ ausente: false });
    expect(eu(volta as Sala).x).toBeCloseTo(mapa.nascer.x + 64, 0);
    expect(eu(volta as Sala).ultimo).toBeDefined();
  });
});
