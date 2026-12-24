import { Client, type Room } from "@colyseus/sdk";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { matchMaker } from "@colyseus/core";
import { bolsaNova, lerBolsa, lerFicha, MORADORES, vestirClasse,
  APARENCIA_PADRAO, codificarAparencia, decodificarCorpo, ERRO_PASSE, type EstadoDoVale, limparAparencia, Mensagem, type RespostaDaConta, SALA_VALE,
  SUBSTITUIDO, VERSAO_DO_PROTOCOLO,
} from "@arrebol/shared";
import { criarServidor } from "../src/app.ts";
import type { Banco } from "../src/banco/Banco.ts";
import type { Vale } from "../src/salas/Vale.ts";
import { bancoDeTeste } from "./ajuda.ts";

const PORTA = 20_000 + Math.floor(Math.random() * 20_000);
const ENDERECO = `http://127.0.0.1:${PORTA}`;
const SENHA = "um dragão na ponte";
type Sala = Room<any, EstadoDoVale>;

let banco: Banco;
let servidor: ReturnType<typeof criarServidor>;
const abertas: Sala[] = [];
let numero = 0;

beforeAll(async () => {
  banco = await bancoDeTeste();
  servidor = criarServidor({ banco, guardarACadaMs: 300 });
  await servidor.listen(PORTA);
}, 30_000);
afterEach(async () => {
  await Promise.all(abertas.splice(0).map((sala) => sala.leave().catch(() => undefined)));
});
afterAll(async () => {
  await servidor.gracefullyShutdown(false);
});

/** Um navegador com a própria gaveta de cookies. */
class Aparelho {
  biscoito = "";
  ultimoCabecalho = "";
  async pedir(caminho: string, corpo?: object, cabecalhos: Record<string, string> = {}) {
    const resposta = await fetch(`${ENDERECO}/api${caminho}`, {
      method: corpo ? "POST" : "GET",
      headers: { cookie: this.biscoito, ...(corpo ? { "content-type": "application/json", origin: ENDERECO } : {}), ...cabecalhos },
      ...(corpo ? { body: JSON.stringify(corpo) } : {}),
    });
    this.ultimoCabecalho = resposta.headers.get("set-cookie") ?? "";
    if (this.ultimoCabecalho) this.biscoito = this.ultimoCabecalho.split(";")[0] ?? "";
    return { status: resposta.status, corpo: (await resposta.json()) as RespostaDaConta & { erro?: string; passe?: string } };
  }
  async jogar(id: string) {
    const { corpo } = await this.pedir(`/personagens/${id}/passe`, {});
    return entrarNoVale({ passe: corpo.passe });
  }
}

async function entrarNoVale(opcoes: object): Promise<Sala> {
  const sala = await new Client(ENDERECO).joinOrCreate<EstadoDoVale>(SALA_VALE, { protocolo: VERSAO_DO_PROTOCOLO, ...opcoes });
  sala.reconnection.enabled = false;
  for (const tipo of [Mensagem.Falar, Mensagem.Recado]) sala.onMessage(tipo, () => undefined);
  abertas.push(sala);
  await vi.waitFor(() => expect(eu(sala)).toBeDefined(), 3000);
  return sala;
}
const onde = (sala: Sala) => {
  const { x, y } = decodificarCorpo(eu(sala)?.corpo ?? "");
  return { x, y };
};
const eu = (sala: Sala) => sala.state.jogadores?.get(sala.sessionId);

async function comPersonagem() {
  const n = ++numero;
  const aparelho = new Aparelho();
  const usuario = `jogador${n}`;
  await aparelho.pedir("/conta/criar", { usuario, senha: SENHA });
  const nome = `Heroi ${"abcdefghijklmnopqrstuvwxyz"[n]}`;
  const { corpo } = await aparelho.pedir("/personagens", { nome, aparencia: APARENCIA_PADRAO, classe: "guardiao" });
  return { aparelho, usuario, nome, id: corpo.conta?.personagens[0]?.id ?? "" };
}

async function andar(sala: Sala, passos: number) {
  const inicio = (eu(sala)?.ultimo ?? 0) + 1;
  sala.send(Mensagem.Andar, [inicio, 0, Array.from({ length: passos }, () => [0, 127]).flat()]);
  await vi.waitFor(() => expect(eu(sala)?.ultimo).toBe(inicio + passos - 1), 3000);
  return onde(sala);
}

describe("rotas da conta", () => {
  it("cria a conta com um cookie que o código da página não lê", async () => {
    const a = new Aparelho();
    expect((await a.pedir("/conta")).corpo).toEqual({ disponivel: true, conta: null });
    const { corpo } = await a.pedir("/conta/criar", { usuario: "rotas", senha: SENHA }, { "x-forwarded-proto": "https" });
    expect(corpo).toMatchObject({ conta: { usuario: "rotas", personagens: [] }, codigo: expect.stringMatching(/^.{5}-/) });
    for (const marca of ["HttpOnly", "SameSite=Strict", "Secure", "Path=/"]) expect(a.ultimoCabecalho).toContain(marca);
    const { corpo: depois } = await a.pedir("/conta");
    expect(depois).toEqual({ disponivel: true, conta: { usuario: "rotas", personagens: [] } });
    await a.pedir("/conta/sair", {});
    expect((await a.pedir("/conta")).corpo.conta).toBeNull();
  });

  it("explica as recusas em português e exige sessão para o resto", async () => {
    const a = new Aparelho();
    expect(await a.pedir("/conta/criar", { usuario: "x", senha: SENHA })).toMatchObject({ status: 400, corpo: { erro: expect.stringContaining("usuário") } });
    expect(await a.pedir("/conta/entrar", { usuario: "ninguem", senha: "nada disso" })).toMatchObject({ status: 400 });
    expect((await a.pedir("/personagens", { nome: "Ana" })).status).toBe(401);
    expect((await a.pedir("/personagens/1/passe", {})).status).toBe(401);
  });

  it("não aceita pedido vindo de outro site nem corpo que não seja JSON", async () => {
    const a = new Aparelho();
    expect((await a.pedir("/conta/criar", { usuario: "intruso", senha: SENHA }, { origin: "https://outro.site" })).status).toBe(403);
    const texto = await fetch(`${ENDERECO}/api/conta/criar`, { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
    expect(texto.status).toBe(415);
    const quebrado = await fetch(`${ENDERECO}/api/conta/criar`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
    expect(quebrado.status).toBe(400);
    expect(await quebrado.json()).toHaveProperty("erro");
  });

  it("segura quem fica tentando senhas na mesma conta, sem travar as outras", async () => {
    const a = new Aparelho();
    await a.pedir("/conta/criar", { usuario: "alvo", senha: SENHA });
    const respostas = [];
    for (let i = 0; i < 12; i++) respostas.push((await a.pedir("/conta/entrar", { usuario: i % 2 ? "ALVO " : "alvo", senha: `tentativa ${i}` })).status);
    expect(respostas.at(0)).toBe(400);
    expect(respostas.at(-1)).toBe(429);
    await a.pedir("/conta/criar", { usuario: "vizinho", senha: SENHA });
    expect((await a.pedir("/conta/entrar", { usuario: "vizinho", senha: SENHA })).status).toBe(200);
  }, 30_000);
});

describe("personagem no mundo", () => {
  it("sair e voltar em outro aparelho mantém posição, nível e aparência", async () => {
    const { aparelho, usuario, nome, id } = await comPersonagem();
    const sala = await aparelho.jogar(id);
    expect(eu(sala)).toMatchObject({ nome, visitante: false });
    const deMalha = vestirClasse(limparAparencia({ ...APARENCIA_PADRAO, tronco: "malha" }), "guardiao");
    // Raça e arma não se trocam por fora: o servidor guarda só a roupa.
    sala.send(Mensagem.Vestir, codificarAparencia({ ...deMalha, raca: "elfo", arma: "cajado" }));
    sala.send(Mensagem.TrocarClasse, "mago");
    const lugar = await andar(sala, 20);
    await sala.leave();

    const celular = new Aparelho();
    const { corpo } = await celular.pedir("/conta/entrar", { usuario, senha: SENHA });
    expect(corpo.conta?.personagens).toEqual([expect.objectContaining({ id, nome, nivel: 1 })]);
    const volta = await celular.jogar(id);
    expect(eu(volta)).toMatchObject({ nome, aparencia: codificarAparencia(deMalha), classe: 0 });
    expect(onde(volta)).toEqual(lugar);
    expect((await celular.pedir("/conta")).corpo.conta?.personagens[0]).toMatchObject({ aparencia: deMalha, lugar: "Vila de Pouso Alto" });
  });

  it("a árvore e a barra ficam guardadas, e na vila dá para recomeçar", async () => {
    const { aparelho, id } = await comPersonagem();
    await banco.consultar("update arrebol.personagens set nivel = 6 where id = $1", [id]);
    const sala = await aparelho.jogar(id);
    const ficha = (s: Sala) => lerFicha(eu(s)?.ficha, "guardiao", "humano", eu(s)?.nivel ?? 1);
    for (const caminho of [1, 1, 1, 0, 7]) sala.send(Mensagem.Aprender, caminho);
    await vi.waitFor(() => expect(ficha(sala).caminhos).toEqual([1, 3, 0]), 3000);
    const barra = ["corte-de-espada", "terremoto", "golpe-de-escudo", "redemoinho", "investida", "grito-de-guerra"];
    sala.send(Mensagem.Barra, ["meteoro", ...barra.slice(1)]);
    sala.send(Mensagem.Barra, barra);
    await vi.waitFor(() => expect(ficha(sala).barra).toEqual(barra), 3000);
    expect(eu(sala)?.caminho).toBe(2);
    await sala.leave();

    const volta = await aparelho.jogar(id);
    expect(ficha(volta)).toMatchObject({ caminhos: [1, 3, 0], barra });
    volta.send(Mensagem.Esquecer);
    await vi.waitFor(() => expect(ficha(volta).caminhos).toEqual([0, 0, 0]), 3000);
    expect(ficha(volta).barra).not.toContain("terremoto");
  });

  it("ouro, coisas e objetivos ficam guardados, e o visitante também tem os seus", async () => {
    const { aparelho, id } = await comPersonagem();
    const sala = await aparelho.jogar(id);
    expect(lerBolsa(eu(sala)?.bolsa)).toEqual(bolsaNova());
    const { x, y } = MORADORES.marta.onde;
    (matchMaker.getLocalRoomById(sala.roomId) as unknown as Vale).levar(sala.sessionId, { x, y: y + 30 });
    sala.send(Mensagem.Tratar, { com: "marta", acao: "entregar", objetivo: "boas-vindas" });
    await vi.waitFor(() => expect(lerBolsa(eu(sala)?.bolsa).feitos).toEqual(["boas-vindas"]), 3000);
    sala.send(Mensagem.Tratar, { com: "marta", acao: "aceitar", objetivo: "javalis" });
    await vi.waitFor(() => expect(lerBolsa(eu(sala)?.bolsa).ativos).toEqual({ javalis: 0 }), 3000);
    const antes = eu(sala)?.bolsa;
    await sala.leave();
    abertas.splice(0);
    const volta = await aparelho.jogar(id);
    expect(eu(volta)?.bolsa).toBe(antes);
  });

  it("entrar por outro aparelho sem ter saído tira o primeiro e continua do mesmo ponto", async () => {
    const { aparelho, id } = await comPersonagem();
    const primeira = await aparelho.jogar(id);
    const lugar = await andar(primeira, 12);
    const saiu = new Promise<number>((ok) => primeira.onLeave((codigo) => ok(codigo)));
    const segunda = await aparelho.jogar(id);
    expect(await saiu).toBe(SUBSTITUIDO);
    expect(onde(segunda)).toEqual(lugar);
    await vi.waitFor(() => expect(segunda.state.pessoas).toBe(1), 3000);
  });

  it("nem dois pedidos juntos põem a mesma conta duas vezes no mundo", async () => {
    const { aparelho, id } = await comPersonagem();
    const salas = await Promise.allSettled([aparelho.jogar(id), aparelho.jogar(id), aparelho.jogar(id)]);
    const ultima = salas.flatMap((s) => (s.status === "fulfilled" ? [s.value] : [])).filter((s) => s.connection.isOpen);
    await vi.waitFor(() => expect(ultima.filter((s) => s.connection.isOpen)).toHaveLength(1), 3000);
    expect(ultima.find((s) => s.connection.isOpen)?.state.pessoas).toBe(1);
  });

  it("guarda de tempos em tempos, sem esperar a pessoa sair", async () => {
    const { aparelho, id } = await comPersonagem();
    const sala = await aparelho.jogar(id);
    const lugar = await andar(sala, 15);
    await vi.waitFor(async () => {
      const [linha] = await banco.consultar("select x, y from arrebol.personagens where id = $1", [id]);
      expect(linha).toEqual({ x: lugar.x, y: lugar.y });
    }, 3000);
  });

  it("o passe vale uma vez, para o personagem da própria conta", async () => {
    const [ana, beto] = [await comPersonagem(), await comPersonagem()];
    expect((await beto.aparelho.pedir(`/personagens/${ana.id}/passe`, {})).status).toBe(404);
    const { corpo } = await ana.aparelho.pedir(`/personagens/${ana.id}/passe`, {});
    await entrarNoVale({ passe: corpo.passe });
    await expect(entrarNoVale({ passe: corpo.passe })).rejects.toMatchObject({ code: ERRO_PASSE });
    await expect(entrarNoVale({ passe: "inventado" })).rejects.toMatchObject({ code: ERRO_PASSE });
    await expect(entrarNoVale({ passe: { a: 1 } })).rejects.toMatchObject({ code: ERRO_PASSE });
  });

  it("apagar o personagem ou a conta tira do mundo quem está jogando", async () => {
    const { aparelho, id, nome } = await comPersonagem();
    const sala = await aparelho.jogar(id);
    const saiu = new Promise((ok) => sala.onLeave(ok));
    const { corpo } = await aparelho.pedir(`/personagens/${id}/apagar`, { nome });
    expect(corpo.conta?.personagens).toEqual([]);
    await saiu;
    const outra = await comPersonagem();
    const sala2 = await outra.aparelho.jogar(outra.id);
    const saiu2 = new Promise((ok) => sala2.onLeave(ok));
    expect((await outra.aparelho.pedir("/conta/apagar", { senha: "errada mesmo" })).status).toBe(400);
    expect((await outra.aparelho.pedir("/conta/apagar", { senha: SENHA })).corpo.conta).toBeNull();
    await saiu2;
  });

  it("visitante entra sem conta, com nome que ninguém mais pode ter", async () => {
    const [a, b] = [await entrarNoVale({}), await entrarNoVale({ nome: "Admin", aparencia: "lixo" })];
    expect([eu(a)?.nome, eu(b)?.nome]).toEqual(["Visitante 1", "Visitante 2"]);
    expect(eu(a)?.visitante).toBe(true);
    expect((await banco.consultar("select 1 from arrebol.personagens where nome like 'Visitante%'")).length).toBe(0);
  });
});
