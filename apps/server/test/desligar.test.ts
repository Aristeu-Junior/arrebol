import { Client } from "@colyseus/sdk";
import { expect, it, vi } from "vitest";
import { decodificarCorpo, type EstadoDoVale, Mensagem, SALA_VALE, VERSAO_DO_PROTOCOLO } from "@arrebol/shared";
import { criarServidor } from "../src/app.ts";
import type { Banco } from "../src/banco/Banco.ts";
import { Contas } from "../src/contas/Contas.ts";
import { bancoDeTeste } from "./ajuda.ts";

it("desligar o servidor guarda quem está jogando e também quem caiu há pouco", async () => {
  const real = await bancoDeTeste();
  // O servidor fecha o banco ao desligar; aqui ele precisa continuar aberto para conferir.
  const fechar = vi.fn(async () => undefined);
  const banco: Banco = { ...real, fechar };
  const contas = new Contas(banco);
  const porta = 20_000 + Math.floor(Math.random() * 20_000);
  const servidor = criarServidor({ banco, guardarACadaMs: 1e9 });
  await servidor.listen(porta);

  const entrar = async (usuario: string, nome: string) => {
    const { id, sessao } = await contas.criar(usuario, "um dragão na ponte");
    const personagem = await contas.criarPersonagem(id, nome, {}, "bardo");
    const resposta = await fetch(`http://127.0.0.1:${porta}/api/personagens/${personagem.id}/passe`, {
      method: "POST", headers: { "content-type": "application/json", cookie: `arrebol_sessao=${sessao}` }, body: "{}",
    });
    const { passe } = (await resposta.json()) as { passe: string };
    const sala = await new Client(`http://127.0.0.1:${porta}`).joinOrCreate<EstadoDoVale>(SALA_VALE, { protocolo: VERSAO_DO_PROTOCOLO, passe });
    sala.reconnection.enabled = false;
    await vi.waitFor(() => expect(sala.state.jogadores?.get(sala.sessionId)).toBeDefined(), 3000);
    sala.send(Mensagem.Andar, [1, 0, Array.from({ length: 12 }, () => [0, 127]).flat()]);
    await vi.waitFor(() => expect(sala.state.jogadores.get(sala.sessionId)?.ultimo).toBe(12), 3000);
    const { x, y } = decodificarCorpo(sala.state.jogadores.get(sala.sessionId)?.corpo ?? "");
    return { sala, conta: id, personagem: personagem.id, lugar: { x, y } };
  };
  const ana = await entrar("ana", "Ana");
  const beto = await entrar("beto", "Beto");
  beto.sala.connection.close(4010);
  await vi.waitFor(() => expect(ana.sala.state.jogadores.get(beto.sala.sessionId)?.ausente).toBe(true), 3000);

  await servidor.gracefullyShutdown(false);
  expect(fechar).toHaveBeenCalledOnce();
  for (const { conta, personagem, lugar } of [ana, beto]) {
    expect((await contas.abrirPersonagem(conta, personagem))?.lugar).toMatchObject(lugar);
  }
  await real.fechar();
}, 30_000);
