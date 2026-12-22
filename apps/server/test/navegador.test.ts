import { matchMaker } from "@colyseus/core";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { APARENCIA_PADRAO, VELOCIDADE } from "@arrebol/shared";
import { ConexaoDoVale } from "../../client/src/rede/vale.ts";
import { abrirTunel } from "../robos/atraso.ts";
import { criarServidor } from "../src/app.ts";

const PORTA = 20_000 + Math.floor(Math.random() * 20_000);
const servidor = criarServidor();
let tunel: Awaited<ReturnType<typeof abrirTunel>>;
const abertas: ConexaoDoVale[] = [];

beforeAll(async () => {
  await servidor.listen(PORTA);
  tunel = await abrirTunel({ destino: PORTA, atraso: 150, tremor: 40 });
});
afterEach(async () => {
  await Promise.all(abertas.splice(0).map((c) => c.sair()));
});
afterAll(async () => {
  await tunel.fechar();
  await servidor.gracefullyShutdown(false);
});

async function entrar(nome: string) {
  const conexao = new ConexaoDoVale(`http://127.0.0.1:${tunel.porta}`);
  abertas.push(conexao);
  await conexao.entrar(nome, APARENCIA_PADRAO);
  return conexao;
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
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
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
    expect(andando.length).toBeGreaterThan(60);
    const ritmos = andando.slice(5).map((v, i) => (v.andado - (andando[i]?.andado ?? 0)) / ((v.em - (andando[i]?.em ?? 0)) / 1000));
    expect(Math.min(...ritmos)).toBeGreaterThan(VELOCIDADE * 0.7);
    expect(Math.max(...ritmos)).toBeLessThan(VELOCIDADE * 1.35);
    await vi.waitFor(() => {
      expect(beto.verOutros(performance.now()).get(ana.id ?? "")?.pose.x).toBeCloseTo(ana.eu?.posicao.x ?? 0, 0);
    }, 2000);
  });

  it("mostra a fala por alguns segundos", async () => {
    const [ana, beto] = [await entrar("Ana"), await entrar("Beto")];
    const ouvidas: string[] = [];
    beto.aoFalar = (fala) => ouvidas.push(`${fala.nome}: ${fala.texto}`);
    ana.falar("bom dia");
    await vi.waitFor(() => expect(ouvidas).toEqual(["Ana: bom dia"]), 2000);
  });
});

describe("quando a internet cai", () => {
  it("volta sozinho para o mesmo personagem, no mesmo lugar, e continua andando", async () => {
    const ana = await entrar("Ana");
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

  it("se o servidor reiniciou, entra de novo como quem acabou de chegar", async () => {
    const ana = await entrar("Ana");
    const { id } = ana;
    for (const { roomId, name } of await matchMaker.query({})) {
      if (name === "vale") await matchMaker.getLocalRoomById(roomId)?.disconnect(4000);
    }
    await vi.waitFor(() => expect(ana.situacao).toBe("voltando"), 2000);
    await vi.waitFor(() => expect(ana.situacao).toBe("dentro"), 8000);
    expect(ana.id).not.toBe(id);
  }, 20_000);

  it("sair de propósito não tenta voltar", async () => {
    const ana = await entrar("Ana");
    await ana.sair();
    await new Promise((ok) => setTimeout(ok, 600));
    expect(ana.situacao).toBe("fora");
  });
});
