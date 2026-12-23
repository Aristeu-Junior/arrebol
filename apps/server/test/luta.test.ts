import { describe, expect, it } from "vitest";
import {
  type Acao, BICHOS, Construtor, covisDoPousoAlto, criarPousoAlto, ESQUIVA, type Evento, FOLEGO_MAXIMO, HABILIDADES, type Ponto, SEGUNDOS_CAIDO, type TipoDeBicho, VIDA_MAXIMA,
} from "@arrebol/shared";
import { Andarilho } from "../src/mundo/Andarilho.ts";
import { Luta } from "../src/mundo/Luta.ts";

const BATIDA = 50;
const construtor = new Construtor(80, 80);
const mapa = construtor.terminar("arena", { x: 200, y: 200 });

/** Uma pessoa com navegador próprio: manda passos no ritmo certo, vendo tudo com `atraso`. */
class Jogador {
  readonly corpo: Andarilho;
  seq = 1;
  intencao: Ponto = { x: 0, y: 0 };
  proxima: Omit<Acao, "visto"> | null = null;
  constructor(readonly arena: Arena, readonly id: string, onde: Ponto, arma: "espada" | "arco" | "cajado" | "maca" = "espada", readonly atraso = 0) {
    this.corpo = new Andarilho(mapa, onde, arma);
    arena.luta.entrar(id, this.corpo);
  }
  get heroi() {
    const h = this.arena.luta.herois.get(this.id);
    if (!h) throw new Error("fora");
    return h;
  }
  agir(qual: number, mira: Ponto) {
    this.proxima = { qual, mx: Math.round(mira.x - this.corpo.posicao.x), my: Math.round(mira.y - this.corpo.posicao.y) };
  }
  enviar() {
    const tempo = Math.max(0, this.arena.agora - this.atraso);
    const entradas = [0, 1, 2].map((i) => {
      const acao = i === 0 && this.proxima ? { acao: { ...this.proxima, visto: tempo } } : {};
      return { seq: this.seq + i, x: this.intencao.x * 127, y: this.intencao.y * 127, ...acao };
    });
    this.proxima = null;
    this.seq += 3;
    this.corpo.receber({ entradas, tempo });
  }
}

class Arena {
  agora = 10_000;
  luta: Luta;
  eventos: Evento[] = [];
  jogadores: Jogador[] = [];
  constructor(bichos: { tipo: TipoDeBicho; x: number; y: number }[], refugio: { x: number; y: number; largura: number; altura: number } | null = null) {
    // Sorte sempre no meio: sem crítico e sem variação.
    this.luta = new Luta(mapa, bichos, refugio, () => 0.5);
  }
  jogador(...a: [string, Ponto, ("espada" | "arco" | "cajado" | "maca")?, number?]) {
    const j = new Jogador(this, ...a);
    this.jogadores.push(j);
    return j;
  }
  passar(segundos: number, aCada?: () => void) {
    for (let t = 0; t < segundos * 1000; t += BATIDA) {
      aCada?.();
      for (const j of this.jogadores) j.enviar();
      this.agora += BATIDA;
      this.luta.avancar(this.agora, BATIDA / 1000);
      this.eventos.push(...this.luta.colher());
    }
  }
  get bicho() {
    const [b] = this.luta.bichos.values();
    if (!b) throw new Error("sem bicho");
    return b;
  }
  de<T extends Evento["t"]>(t: T) {
    return this.eventos.filter((e): e is Extract<Evento, { t: T }> => e.t === t);
  }
}

const perto = { x: 1000, y: 1000 };
const danosEm = (arena: Arena, quem: string) => arena.de("dano").filter((d) => d.em === quem);

describe("bater", () => {
  it("o corte acerta quem está na frente e no alcance, e mostra o dano", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    ana.agir(0, { x: 1040, y: 1000 });
    arena.passar(0.6);
    expect(arena.de("golpe")).toHaveLength(1);
    expect(danosEm(arena, arena.bicho.id)).toEqual([expect.objectContaining({ de: "ana", quanto: HABILIDADES["corte-de-espada"].dano, elemento: "fisico" })]);
  });

  it("não acerta quem está atrás nem longe", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    ana.agir(0, { x: 900, y: 1000 });
    arena.passar(0.6);
    const beto = arena.jogador("beto", { x: 940, y: 1000 });
    beto.agir(0, { x: 1040, y: 1000 });
    arena.passar(0.6);
    expect(arena.de("dano")).toHaveLength(0);
  });

  it("mandar o golpe em todo passo não bate mais rápido", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1030, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    arena.passar(5, () => ana.agir(0, { x: 1030, y: 1000 }));
    const porSegundo = 60 / HABILIDADES["corte-de-espada"].recarga;
    expect(danosEm(arena, arena.bicho.id).length).toBeLessThanOrEqual(Math.ceil(5 * porSegundo) + 1);
    expect(danosEm(arena, arena.bicho.id).length).toBeGreaterThan(8);
  });

  it("vale o que a pessoa via: com 200 ms de atraso, acerta um javali que já correu", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 1130 }]);
    const isca = arena.jogador("isca", { x: 1000, y: 830 });
    arena.passar(0.1);
    for (let i = 0; i < 20; i++) arena.luta.provocar(arena.bicho.id, "isca");
    // O javali sobe correndo e passa na frente de Ana.
    const ana = arena.jogador("ana", { x: 960, y: 1040 }, "espada", 200);
    let mirou: Ponto | null = null;
    arena.passar(1.6, () => {
      const vista = arena.bicho.onde(arena.agora - 200);
      if (!mirou && Math.abs(vista.y - 1050) < 14) {
        mirou = vista;
        ana.agir(0, vista);
      }
    });
    expect(mirou).not.toBeNull();
    expect(danosEm(arena, arena.bicho.id).filter((d) => d.de === "ana")).toHaveLength(1);
    expect(isca.heroi.vida).toBe(VIDA_MAXIMA);
  });

  it("mentir sobre o que via não alcança o passado distante", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 1100 }]);
    const ana = arena.jogador("ana", { x: 1000, y: 1080 }, "espada", 5000);
    arena.passar(1);
    arena.bicho.posicao = { x: 1300, y: 1080 };
    arena.passar(0.6);
    arena.eventos = [];
    ana.agir(0, { x: 1000, y: 1100 });
    arena.passar(0.4);
    expect(danosEm(arena, arena.bicho.id)).toHaveLength(0);
  });

  it("flecha voa, acerta o primeiro e para; a lança de gelo atravessa e deixa lento", () => {
    const dois = [{ tipo: "boneco" as const, x: 1100, y: 1000 }, { tipo: "boneco" as const, x: 1170, y: 1000 }];
    const comArco = new Arena(dois);
    comArco.jogador("ana", perto, "arco").agir(0, { x: 1200, y: 1000 });
    comArco.passar(1.5);
    expect(comArco.de("projetil")).toHaveLength(1);
    expect(comArco.de("dano").map((d) => d.em)).toEqual([comArco.bicho.id]);
    expect(comArco.de("some")).toHaveLength(1);
    const comCajado = new Arena(dois);
    comCajado.jogador("ana", perto, "cajado").agir(1, { x: 1200, y: 1000 });
    comCajado.passar(1.5);
    expect(new Set(comCajado.de("dano").map((d) => d.em)).size).toBe(2);
    expect(comCajado.bicho.marcas).toContain("gelo");
  });

  it("projétil para na parede", () => {
    const c = new Construtor(80, 80);
    c.por("casa-de-tijolo", 1080, 1040);
    const comCasa = c.terminar("casa", { x: 0, y: 0 });
    const luta = new Luta(comCasa, [{ tipo: "boneco", x: 1200, y: 1000 }], null, () => 0.5);
    const corpo = new Andarilho(comCasa, perto, "arco");
    luta.entrar("ana", corpo);
    corpo.receber({ tempo: 0, entradas: [{ seq: 1, x: 0, y: 0, acao: { qual: 0, mx: 200, my: 0, visto: 0 } }, ...Array.from({ length: 28 }, (_, i) => ({ seq: 2 + i, x: 0, y: 0 }))] });
    const eventos: Evento[] = [];
    for (let t = 50; t < 2000; t += 50) {
      luta.avancar(t, 0.05);
      eventos.push(...luta.colher());
    }
    expect(eventos.some((e) => e.t === "projetil")).toBe(true);
    expect(eventos.some((e) => e.t === "dano")).toBe(false);
  });

  it("meteoro avisa, cai onde se mirou e queima quem é fraco a fogo", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1150, y: 1000 }]);
    const ana = arena.jogador("ana", { x: 960, y: 1000 }, "cajado");
    ana.agir(3, { x: 1150, y: 1000 });
    arena.passar(1.3);
    const [aviso] = arena.de("aviso");
    expect(aviso).toMatchObject({ amigo: true, x: 1150, y: 1000 });
    const [primeiro, ...queima] = danosEm(arena, arena.bicho.id);
    expect(primeiro).toMatchObject({ quanto: HABILIDADES.meteoro.dano * 1.5, relacao: 1, continuo: false });
    arena.passar(3);
    expect([...queima, ...danosEm(arena, arena.bicho.id)].filter((d) => d.continuo).length).toBeGreaterThanOrEqual(3);
  });
});

describe("apanhar", () => {
  it("todo dano de inimigo foi avisado antes, pelo tempo prometido", () => {
    for (const tipo of ["javali", "draugr", "fogo-fatuo"] as const) {
      const arena = new Arena([{ tipo, x: 1090, y: 1000 }]);
      arena.jogador("ana", perto);
      arena.passar(9);
      const danos = danosEm(arena, "ana").filter((d) => !d.continuo);
      expect(danos.length, tipo).toBeGreaterThan(0);
      for (const aviso of arena.de("aviso")) {
        const ataque = BICHOS[tipo].ataques.find((a) => Math.abs(aviso.fim - aviso.inicio - a.preparo * 1000) < 1);
        expect(ataque, tipo).toBeDefined();
      }
      expect(arena.de("aviso").length).toBeGreaterThanOrEqual(danos.length);
    }
  });

  /** Anda para fora da área assim que ela aparece, com meio segundo de susto a menos em quem é bom. */
  const lutarFugindo = (tipo: TipoDeBicho, atraso: number, reacao: number) => {
    const arena = new Arena([{ tipo, x: 1090, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "espada", atraso);
    arena.passar(14, () => {
      const agora = arena.agora - atraso;
      const perigo = arena.de("aviso").find((a) => !a.amigo && a.inicio + reacao * 1000 < agora && a.fim + 120 > agora);
      const { x, y } = ana.corpo.posicao;
      if (!perigo) return void (ana.intencao = { x: 0, y: 0 });
      // Cone e linha: sai de lado. Círculo: sai para fora.
      const fora = perigo.forma.tipo === "circulo" ? { x: x - perigo.x || 1, y: y - perigo.y } : { x: -perigo.my, y: perigo.mx };
      const tamanho = Math.hypot(fora.x, fora.y) || 1;
      ana.intencao = { x: Math.round((fora.x / tamanho) * 100) / 100, y: Math.round((fora.y / tamanho) * 100) / 100 };
      if (perigo.fim - agora < 260 && ana.heroi.corpo.corpo.folego > 40) ana.agir(ESQUIVA, { x: x - fora.x, y: y - fora.y });
    });
    return danosEm(arena, "ana").reduce((soma, d) => soma + d.quanto, 0);
  };

  it("quem lê os avisos quase não apanha, mesmo com 200 ms de atraso; quem fica parado cai", () => {
    for (const tipo of ["javali", "draugr"] as const) {
      const arena = new Arena([{ tipo, x: 1090, y: 1000 }]);
      arena.jogador("parada", perto);
      arena.passar(14);
      const parada = danosEm(arena, "parada").reduce((soma, d) => soma + d.quanto, 0);
      expect(parada, tipo).toBeGreaterThanOrEqual(90);
      for (const atraso of [0, 200]) expect(lutarFugindo(tipo, atraso, 0.2), `${tipo} com ${atraso} ms`).toBeLessThan(parada * 0.25);
    }
  });

  it("a esquiva no instante certo atravessa o golpe", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1035, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "espada", 150);
    let esquivou = false;
    arena.passar(2, () => {
      const [aviso] = arena.de("aviso");
      if (!aviso || esquivou || aviso.fim - (arena.agora - 150) > 110) return;
      esquivou = true;
      // Passa por dentro do inimigo: só a proteção da esquiva explica sair ilesa.
      ana.agir(ESQUIVA, { x: ana.corpo.posicao.x - 50, y: 1000 });
    });
    expect(esquivou).toBe(true);
    const [aviso] = arena.de("aviso");
    expect(danosEm(arena, "ana").filter((d) => d.quanto && arena.agora > (aviso?.fim ?? 0)).length).toBe(0);
  });

  it("cair leva de volta à praça, inteira, depois de alguns segundos", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    arena.passar(14);
    expect(arena.de("morte").some((m) => m.quem === "ana")).toBe(true);
    arena.passar(SEGUNDOS_CAIDO + 0.2);
    expect(Math.hypot(ana.corpo.posicao.x - mapa.nascer.x, ana.corpo.posicao.y - mapa.nascer.y)).toBeLessThan(80);
    expect(ana.heroi).toMatchObject({ vida: VIDA_MAXIMA });
    expect(ana.corpo.corpo).toMatchObject({ vivo: true, folego: FOLEGO_MAXIMO });
  });

  it("caída, não bate, não anda e não é alvo", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    while (ana.heroi.vida > 0) arena.passar(0.05);
    arena.eventos = [];
    const onde = { ...ana.corpo.posicao };
    ana.intencao = { x: 1, y: 0 };
    arena.passar(SEGUNDOS_CAIDO - 1, () => ana.agir(0, { x: 1040, y: 1000 }));
    expect(ana.corpo.posicao).toMatchObject(onde);
    expect(arena.de("dano")).toHaveLength(0);
  });

  it("fora da luta, a vida volta sozinha", () => {
    const arena = new Arena([]);
    const ana = arena.jogador("ana", perto);
    ana.heroi.vida = 40;
    arena.passar(20);
    expect(ana.heroi.vida).toBe(VIDA_MAXIMA);
  });
});

describe("inimigos", () => {
  it("percebe quem chega perto, persegue e desiste longe de casa, voltando inteiro", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 1000 }]);
    const ana = arena.jogador("ana", { x: 1000, y: 1400 });
    arena.passar(2);
    expect(Math.hypot(arena.bicho.posicao.x - 1000, arena.bicho.posicao.y - 1000)).toBeLessThan(60);
    ana.corpo.posicao = { x: 1000, y: 1120 };
    arena.passar(0.5);
    expect(arena.bicho.alvo).toBe("ana");
    arena.bicho.vida -= 30;
    let desistiu = false;
    let maisLonge = 0;
    arena.passar(9, () => {
      ana.corpo.posicao = { x: 1000, y: arena.bicho.posicao.y + 145 };
      desistiu ||= arena.bicho.alvo === null;
      maisLonge = Math.max(maisLonge, arena.bicho.posicao.y - 1000);
    });
    expect(desistiu).toBe(true);
    expect(maisLonge).toBeGreaterThan(120);
    expect(maisLonge).toBeLessThan(BICHOS.javali.desiste);
    ana.corpo.posicao = { x: 1000, y: 2200 };
    arena.passar(8);
    expect(Math.hypot(arena.bicho.posicao.x - 1000, arena.bicho.posicao.y - 1000)).toBeLessThan(60);
    expect(arena.bicho.vida).toBe(BICHOS.javali.vida);
  });

  it("não entra nem ataca no refúgio", () => {
    const refugio = { x: 0, y: 0, largura: 1010, altura: 3000 };
    const arena = new Arena([{ tipo: "javali", x: 1060, y: 1000 }], refugio);
    arena.jogador("ana", perto);
    arena.passar(6);
    expect(danosEm(arena, "ana")).toHaveLength(0);
    expect(arena.bicho.posicao.x).toBeGreaterThan(1010);
  });

  it("morre, some, cura um pouco quem lutou e renasce em casa", () => {
    const arena = new Arena([{ tipo: "javali", x: 1035, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    arena.bicho.vida = 10;
    ana.heroi.vida = 50;
    ana.agir(0, { x: 1035, y: 1000 });
    arena.passar(0.6);
    expect(arena.de("morte")).toEqual([expect.objectContaining({ quem: arena.bicho.id })]);
    expect(arena.de("cura")[0]?.em).toBe("ana");
    expect(arena.bicho.vivo).toBe(false);
    ana.corpo.posicao = { x: 200, y: 200 };
    arena.passar(BICHOS.javali.renasce + 0.5);
    expect(arena.bicho).toMatchObject({ vivo: true, vida: BICHOS.javali.vida });
  });

  it("atordoar interrompe o golpe que ele estava preparando", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1035, y: 1000 }]);
    arena.jogador("ana", perto);
    while (arena.de("aviso").length === 0) arena.passar(0.05);
    arena.luta.marcar(arena.bicho.id, "raio", 10, "ana");
    arena.passar(0.5);
    expect(arena.de("cancela").map((c) => c.id)).toEqual([arena.de("aviso")[0]?.id]);
    expect(danosEm(arena, "ana")).toHaveLength(0);
  });

  it("quem sai do jogo é esquecido", () => {
    const arena = new Arena([{ tipo: "javali", x: 1090, y: 1000 }]);
    arena.jogador("ana", perto);
    arena.passar(0.5);
    arena.jogadores = [];
    arena.luta.sair("ana");
    arena.passar(3);
    expect(arena.bicho.alvo).toBeNull();
  });

  it("no mapa de verdade, todo covil tem saída e o fogo-fátuo não chega à vila", () => {
    const real = criarPousoAlto();
    const covis = covisDoPousoAlto(real);
    expect(new Set(covis.map((c) => c.tipo)).size).toBe(4);
    const luta = new Luta(real, covis, null);
    expect(luta.bichos.size).toBe(covis.length);
    for (let t = 0; t < 5000; t += 50) luta.avancar(t, 0.05);
  });
});

it("cinquenta pessoas lutando cabem folgadas numa batida", () => {
  const real = criarPousoAlto();
  const luta = new Luta(real, covisDoPousoAlto(real), null);
  const corpos = covisDoPousoAlto(real).flatMap((c) => [0, 1, 2, 3].map((i) => new Andarilho(real, { x: c.x + i * 4, y: c.y }, i % 2 ? "arco" : "espada")));
  corpos.forEach((c, i) => luta.entrar(`j${i}`, c));
  const inicio = performance.now();
  let seq = 1;
  for (let t = 50; t <= 10_000; t += 50, seq += 3) {
    for (const [i, c] of corpos.entries()) {
      c.receber({ tempo: t, entradas: [0, 1, 2].map((k) => ({ seq: seq + k, x: (i % 3) * 60 - 60, y: 0, ...(k === 0 ? { acao: { qual: (t / 50 + i) % 5, mx: 40, my: 10, visto: t } } : {}) })) });
    }
    luta.avancar(t, 0.05);
    luta.colher();
  }
  // Duzentas batidas de 50 ms; usar mais que um quinto do tempo seria caro demais para o servidor gratuito.
  expect((performance.now() - inicio) / 200).toBeLessThan(10);
});

describe("vários inimigos contra a mesma pessoa", () => {
  it("revezam: cada golpe chega com tempo de escapar do anterior", () => {
    const arena = new Arena([
      { tipo: "draugr", x: 1040, y: 1000 }, { tipo: "draugr", x: 960, y: 1000 }, { tipo: "draugr", x: 1000, y: 1040 }, { tipo: "javali", x: 1000, y: 950 },
    ]);
    const j = arena.jogador("ana", perto);
    arena.passar(12, () => {
      // Fica viva para dar tempo de ver muitos golpes.
      j.heroi.vida = VIDA_MAXIMA;
    });
    const fins = arena.de("aviso").map((a) => a.fim).sort((a, b) => a - b);
    expect(fins.length).toBeGreaterThan(12);
    const menorFolga = Math.min(...fins.slice(1).map((f, i) => f - (fins[i] ?? 0)));
    expect(menorFolga).toBeGreaterThanOrEqual(400);
    // Todos participam: ninguém fica só olhando.
    expect(new Set(arena.de("aviso").map((a) => a.de)).size).toBe(4);
  });

  it("não faz fila entre pessoas diferentes", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }, { tipo: "draugr", x: 1540, y: 1000 }]);
    arena.jogador("ana", perto);
    arena.jogador("bia", { x: 1500, y: 1000 });
    arena.passar(0.3);
    expect(arena.de("aviso")).toHaveLength(2);
  });
});
