import { matchMaker } from "@colyseus/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ESQUIVA, APARENCIA_PADRAO, type Evento, VELOCIDADE } from "@arrebol/shared";
import { ConexaoDoVale, type Ingresso } from "../../client/src/rede/vale.ts";
import { abrirTunel } from "../robos/atraso.ts";
import { criarServidor } from "../src/app.ts";
import { Contas } from "../src/contas/Contas.ts";
import { bancoDeTeste } from "./ajuda.ts";

const PORTA = 20_000 + Math.floor(Math.random() * 20_000);
let servidor: ReturnType<typeof criarServidor>;
let contas: Contas;
let tunel: Awaited<ReturnType<typeof abrirTunel>>;
const abertas: ConexaoDoVale[] = [];

beforeAll(async () => {
  const banco = await bancoDeTeste();
  contas = new Contas(banco);
  servidor = criarServidor({ banco });
  await servidor.listen(PORTA);
  tunel = await abrirTunel({ destino: PORTA, atraso: 150, tremor: 40 });
}, 30_000);
afterEach(async () => {
  await Promise.all(abertas.splice(0).map((c) => c.sair()));
});
afterAll(async () => {
  await tunel.fechar();
  await servidor.gracefullyShutdown(false);
});

async function entrar(ingresso: Ingresso = { tipo: "visitante", aparencia: APARENCIA_PADRAO, classe: "guardiao" }) {
  const conexao = new ConexaoDoVale(`http://127.0.0.1:${tunel.porta}`);
  abertas.push(conexao);
  await conexao.entrar(ingresso);
  return conexao;
}

/** Cria conta e personagem, e devolve o ingresso que o navegador usaria. */
async function comPersonagem(nome: string) {
  const { id, sessao } = await contas.criar(nome.toLowerCase(), "um dragão na ponte");
  const personagem = await contas.criarPersonagem(id, nome, APARENCIA_PADRAO, "guardiao");
  let pedidos = 0;
  return {
    tipo: "personagem" as const,
    pedidos: () => pedidos,
    pedirPasse: async () => {
      pedidos += 1;
      const resposta = await fetch(`http://127.0.0.1:${tunel.porta}/api/personagens/${personagem.id}/passe`, {
        method: "POST", headers: { "content-type": "application/json", cookie: `arrebol_sessao=${sessao}` }, body: "{}",
      });
      return ((await resposta.json()) as { passe: string }).passe;
    },
  };
}

/** Faz o papel dos quadros da tela durante alguns segundos. */
async function jogar(conexao: ConexaoDoVale, segundos: number, intencao: (t: number) => { x: number; y: number }, aCadaQuadro?: () => void) {
  const inicio = performance.now();
  let antes = inicio;
  while (performance.now() - inicio < segundos * 1000) {
    await new Promise((ok) => setTimeout(ok, 16));
    const agora = performance.now();
    conexao.avancar((agora - antes) / 1000, () => intencao((agora - inicio) / 1000));
    antes = agora;
    aCadaQuadro?.();
  }
}

describe("navegador com 150 ms de atraso", () => {
  it("anda na hora, sem correções, e o outro vê um movimento liso", async () => {
    const [ana, beto] = [await entrar(), await entrar()];
    const inicio = ana.eu?.posicao ?? { x: 0, y: 0 };
    let naHora = 0;
    const vistos: { em: number; x: number; andado: number }[] = [];
    let ultimo: { x: number; y: number } | null = null;
    let andado = 0;
    await jogar(ana, 3, () => ({ x: 1, y: 0 }), () => {
      naHora ||= (ana.eu?.posicao.x ?? 0) - inicio.x;
      const pose = beto.verOutros(performance.now()).get(ana.id ?? "")?.pose;
      if (!pose) return;
      // Conta o caminho inteiro, porque há um poste para contornar.
      if (ultimo) andado += Math.hypot(pose.x - ultimo.x, pose.y - ultimo.y);
      ultimo = pose;
      vistos.push({ em: performance.now(), x: pose.x, andado });
    });
    await jogar(ana, 0.6, () => ({ x: 0, y: 0 }));
    // O primeiro passo aparece em no máximo dois quadros, muito antes dos 150 ms.
    expect(naHora).toBeGreaterThan(0);
    expect(ana.eu?.correcoes).toBe(0);
    expect(ana.eu?.aguardando).toBe(0);

    const andando = vistos.filter(({ x }) => x > inicio.x + 20 && x < (ana.eu?.posicao.x ?? 0) - 20);
    expect(andando.length).toBeGreaterThan(40);
    const ritmos = andando.slice(5).map((v, i) => (v.andado - (andando[i]?.andado ?? 0)) / ((v.em - (andando[i]?.em ?? 0)) / 1000));
    expect(Math.min(...ritmos)).toBeGreaterThan(VELOCIDADE * 0.7);
    expect(Math.max(...ritmos)).toBeLessThan(VELOCIDADE * 1.35);
    await vi.waitFor(() => {
      expect(beto.verOutros(performance.now()).get(ana.id ?? "")?.pose.x).toBeCloseTo(ana.eu?.posicao.x ?? 0, 0);
    }, 2000);
  });

  it("luta: bate no boneco com tudo, sem nenhuma correção, e vê o dano", async () => {
    const ana = await entrar();
    const eventos: Evento[] = [];
    ana.aoAcontecer = (novos) => eventos.push(...novos);
    const [boneco] = [...ana.verBichos(performance.now())].filter(([, b]) => b.tipo === "boneco");
    if (!boneco) throw new Error("sem boneco por perto");
    const [id, { pose }] = boneco;
    const ate = () => ({ x: pose.x - 34 - (ana.eu?.posicao.x ?? 0), y: pose.y - (ana.eu?.posicao.y ?? 0) });
    await jogar(ana, 3, () => (Math.hypot(ate().x, ate().y) < 6 ? { x: 0, y: 0 } : { x: ate().x / 20, y: ate().y / 20 }));
    let vez = 0;
    await jogar(ana, 4, () => ({ x: 0, y: 0 }), () => {
      if (vez++ % 12 === 0) ana.agir([0, 0, 2, 0, 1][(vez / 12) % 5 | 0] ?? 0, pose);
    });
    ana.agir(ESQUIVA, { x: pose.x + 100, y: pose.y });
    await jogar(ana, 0.8, () => ({ x: 0, y: 0 }));
    const danos = eventos.filter((e) => e.t === "dano" && e.em === id && e.de === ana.id);
    expect(danos.length).toBeGreaterThanOrEqual(6);
    expect([...ana.verBichos(performance.now()).values()].length).toBeGreaterThan(0);
    expect(ana.eu?.corpo.recargas.filter((r) => r > 0).length).toBeGreaterThanOrEqual(2);
    expect(ana.eu?.correcoes).toBe(0);
  }, 20_000);

  it("mostra a fala por alguns segundos", async () => {
    const [ana, beto] = [await entrar(), await entrar()];
    const ouvidas: string[] = [];
    beto.aoFalar = (fala) => ouvidas.push(`${fala.nome}: ${fala.texto}`);
    ana.falar("bom dia");
    await vi.waitFor(() => expect(ouvidas).toEqual(["Visitante 1: bom dia"]), 2000);
  });
});

describe("quando a internet cai", () => {
  it("volta sozinho para o mesmo personagem, no mesmo lugar, e continua andando", async () => {
    const ana = await entrar();
    const situacoes: string[] = [];
    ana.aoMudar = (situacao) => situacoes.push(situacao);
    await jogar(ana, 1, () => ({ x: 1, y: 0 }));
    await jogar(ana, 0.5, () => ({ x: 0, y: 0 }));
    const { id } = ana;
    const lugar = ana.eu?.posicao.x ?? 0;
    tunel.derrubar();
    await vi.waitFor(() => expect(ana.situacao).toBe("voltando"), 2000);
    await vi.waitFor(() => expect(ana.situacao).toBe("dentro"), 8000);
    expect(ana.id).toBe(id);
    expect(ana.eu?.posicao.x).toBeCloseTo(lugar, 0);
    await jogar(ana, 1, () => ({ x: -1, y: 0 }));
    await jogar(ana, 0.5, () => ({ x: 0, y: 0 }));
    expect(ana.eu?.posicao.x).toBeLessThan(lugar - VELOCIDADE * 0.8);
    expect(ana.eu?.aguardando).toBe(0);
    expect(situacoes).toEqual(["voltando", "dentro"]);
  }, 20_000);

  it("se o servidor reiniciou, pede outro passe e continua do lugar guardado", async () => {
    const ingresso = await comPersonagem("Reinicio");
    const ana = await entrar(ingresso);
    await jogar(ana, 1, () => ({ x: 1, y: 0 }));
    await jogar(ana, 0.5, () => ({ x: 0, y: 0 }));
    const { id } = ana;
    const lugar = ana.eu?.posicao.x ?? 0;
    for (const { roomId, name } of await matchMaker.query({})) {
      if (name === "vale") await matchMaker.getLocalRoomById(roomId)?.disconnect(4000);
    }
    await vi.waitFor(() => expect(ana.situacao).toBe("voltando"), 2000);
    await vi.waitFor(() => expect(ana.situacao).toBe("dentro"), 8000);
    expect(ana.id).not.toBe(id);
    expect(ingresso.pedidos()).toBe(2);
    expect(ana.eu?.posicao.x).toBeCloseTo(lugar, 6);
  }, 20_000);

  it("quem foi substituído por outro aparelho sai avisado, sem brigar para voltar", async () => {
    const ingresso = await comPersonagem("Dupla");
    const casa = await entrar(ingresso);
    const recados: string[] = [];
    casa.aoReceberRecado = (texto) => recados.push(texto);
    const celular = await entrar(ingresso);
    await vi.waitFor(() => expect(casa.situacao).toBe("fora"), 2000);
    expect(recados.join()).toContain("outro aparelho");
    await new Promise((ok) => setTimeout(ok, 1200));
    expect([casa.situacao, celular.situacao]).toEqual(["fora", "dentro"]);
  }, 20_000);

  it("se a sessão terminou enquanto a internet estava fora, desiste e explica", async () => {
    const ingresso = await comPersonagem("Vencida");
    const ana = await entrar(ingresso);
    const recados: string[] = [];
    ana.aoReceberRecado = (texto) => recados.push(texto);
    ingresso.pedirPasse = async () => {
      throw Object.assign(new Error("Sua sessão terminou. Entre de novo."), { definitivo: true });
    };
    for (const { roomId, name } of await matchMaker.query({})) {
      if (name === "vale") await matchMaker.getLocalRoomById(roomId)?.disconnect(4000);
    }
    await vi.waitFor(() => expect(ana.situacao).toBe("fora"), 8000);
    expect(recados).toEqual(["Sua sessão terminou. Entre de novo."]);
  }, 20_000);

  it("sair de propósito não tenta voltar", async () => {
    const ana = await entrar();
    await ana.sair();
    await new Promise((ok) => setTimeout(ok, 600));
    expect(ana.situacao).toBe("fora");
  });
});
