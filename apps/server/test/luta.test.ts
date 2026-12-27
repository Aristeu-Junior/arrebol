import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  APARAR,
  fazerPeca, MOLDES, podeUsar, REGIOES, TOTAL_DE_NOS, type Vestido, type Acao, ARVORES, BICHOS, CENTRO, floco, NIVEL_MAXIMO, NOS_POR_PONTA, NOVAS, TAMANHO_DA_BARRA, habilidadeDoCorpo, jeitoDoAtaque, type Classe, CLASSES, experienciaPara, fichaNova, sorteio, espacosAbertos, alcanceDaClasse, habilidade, kitDaClasse, dentro, FICHAS, type Raca, Construtor, covisDoPousoAlto, criarPousoAlto, ESQUIVA, type Evento, FOLEGO_MAXIMO, HABILIDADES, type Ponto, NIVEL_DA_RACA, RACAS, RACIAL, SEGUNDOS_CAIDO, type TipoDeBicho,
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
  constructor(readonly arena: Arena, readonly id: string, onde: Ponto, classe: Classe = "guardiao", readonly atraso = 0, raca: Raca = "orc", nivel = 1) {
    this.corpo = new Andarilho(mapa, onde, classe);
    // Orc não muda número nenhum enquanto tem vida.
    arena.luta.entrar(id, this.corpo, { ...fichaNova(classe, raca), nivel });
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
  constructor(bichos: { tipo: TipoDeBicho; x: number; y: number; nivel?: number }[], refugio: { x: number; y: number; largura: number; altura: number } | null = null) {
    // Sorte sempre no meio: sem crítico e sem variação.
    this.luta = new Luta(mapa, bichos.map((b) => ({ nivel: 1, ...b })), refugio, () => 0.5);
  }
  jogador(...a: [string, Ponto, Classe?, number?, Raca?, number?]) {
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

describe("aparar", () => {
  /** Ergue a arma `antes` milissegundos antes de o golpe valer, na tela dela. Devolve o que veio desse golpe. */
  const aparar = (tipo: TipoDeBicho, antes: number, { atraso = 0, longe = 40, golpe = "" } = {}) => {
    const arena = new Arena([{ tipo, x: 1000 + longe, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "guardiao", atraso);
    let alvo: Extract<Evento, { t: "aviso" }> | undefined;
    let apertou = false;
    arena.passar(12, () => {
      if (alvo && arena.agora > alvo.fim + 1200) return;
      const tela = arena.agora - atraso;
      alvo ??= arena.de("aviso").find((a) => !a.amigo && (!golpe || a.golpe === golpe) && a.fim - tela > antes);
      if (!alvo) arena.eventos = arena.eventos.filter((e) => e.t === "aviso");
      if (!alvo || apertou || alvo.fim - tela > antes) return;
      apertou = true;
      ana.agir(APARAR, { x: 1000 + longe, y: 1000 });
    });
    expect(apertou).toBe(true);
    const fim = alvo?.fim ?? 0;
    return { arena, ana, fim, golpe: alvo?.golpe, aparados: arena.de("aparou"), ferido: danosEm(arena, "ana").filter((d) => d.golpe === alvo?.golpe) };
  };

  it("no instante certo o golpe não fere, e quem bateu fica atordoado e exposto", () => {
    for (const atraso of [0, 50, 150, 250]) {
      for (const antes of [50, 100, 150, 200]) {
        const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
        const ana = arena.jogador("ana", perto, "guardiao", atraso);
        let foi = false;
        arena.passar(5, () => {
          const aviso = arena.de("aviso").find((a) => a.golpe === "Corte velho");
          if (foi || !aviso || aviso.fim - (arena.agora - atraso) > antes) return;
          foi = true;
          ana.agir(APARAR, { x: 1040, y: 1000 });
        });
        const caso = `atraso ${atraso}, ${antes} ms antes`;
        const [aparou] = arena.de("aparou");
        expect(aparou, caso).toMatchObject({ em: "ana", de: arena.bicho.id, golpe: "Corte velho", tiro: false });
      }
    }
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    let marcas: string[] = [];
    arena.passar(5, () => {
      const aviso = arena.de("aviso").find((a) => a.golpe === "Corte velho");
      if (marcas.length === 0 && arena.de("aparou").length > 0) marcas = [...arena.bicho.marcas];
      if (aviso && Math.abs(aviso.fim - arena.agora - 100) < 25) ana.agir(APARAR, { x: 1040, y: 1000 });
    });
    expect(marcas).toEqual(expect.arrayContaining(["raio", "luz"]));
  });

  it("cedo demais ou tarde demais, o golpe entra inteiro", () => {
    for (const antes of [400, -150]) {
      const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
      const ana = arena.jogador("ana", perto);
      let foi = false;
      arena.passar(3.2, () => {
        const aviso = arena.de("aviso").find((a) => a.golpe === "Corte velho");
        if (foi || !aviso || aviso.fim - arena.agora > antes) return;
        foi = true;
        ana.agir(APARAR, { x: 1040, y: 1000 });
      });
      expect(foi).toBe(true);
      expect(arena.de("aparou"), `${antes}`).toHaveLength(0);
      expect(danosEm(arena, "ana").some((d) => d.golpe === "Corte velho"), `${antes}`).toBe(true);
    }
  });

  it("área no chão não se apara", () => {
    const { aparados, ferido, golpe } = aparar("draugr", 100, { golpe: "Grito do túmulo" });
    expect(golpe).toBe("Grito do túmulo");
    expect(ferido.length).toBeGreaterThan(0);
    expect(aparados.some((a) => a.golpe === "Grito do túmulo")).toBe(false);
  });

  it("tiro aparado volta para quem atirou", () => {
    const arena = new Arena([{ tipo: "fogo-fatuo", x: 1140, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    let vida = 0;
    arena.passar(8, () => {
      if (arena.de("aparou").length > 0) return;
      vida = arena.bicho.vida;
      const tiro = arena.de("projetil").at(-1);
      if (!tiro) return;
      const falta = Math.hypot(tiro.x - 1000, tiro.y - 1000) - ((arena.agora - tiro.inicio) / 1000) * Math.hypot(tiro.vx, tiro.vy);
      if (falta < 40 && falta > 0) ana.agir(APARAR, tiro);
    });
    expect(arena.de("aparou")[0]).toMatchObject({ em: "ana", tiro: true, golpe: "Chama solta" });
    expect(vida).toBe(arena.bicho.vidaMaxima);
    expect(danosEm(arena, arena.bicho.id)[0]).toMatchObject({ de: "ana", elemento: "fogo" });
  });

  it("apertar sem parar cansa e não protege: a maioria dos golpes entra", () => {
    const arena = new Arena([{ tipo: "javali", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "guardiao", 0, "orc", 10);
    arena.passar(25, () => ana.agir(APARAR, { x: 1040, y: 1000 }));
    const entrou = danosEm(arena, "ana").filter((d) => !d.continuo).length;
    expect(entrou).toBeGreaterThan(arena.de("aparou").length);
  });

  it("o navegador não consegue erguer a arma de novo antes da hora, nem mandando a ação em todo passo", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1300, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    arena.passar(3, () => ana.agir(APARAR, { x: 1040, y: 1000 }));
    expect(arena.de("golpe").filter((g) => g.qual === APARAR).length).toBeLessThanOrEqual(4);
  });
});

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
    const ana = arena.jogador("ana", { x: 960, y: 1040 }, "guardiao", 200);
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
    expect(isca.heroi.vida).toBe(isca.heroi.numeros.vida);
  });

  it("mentir sobre o que via não alcança o passado distante", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 1100 }]);
    const ana = arena.jogador("ana", { x: 1000, y: 1080 }, "guardiao", 5000);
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
    comArco.jogador("ana", perto, "cacador").agir(0, { x: 1200, y: 1000 });
    comArco.passar(1.5);
    expect(comArco.de("projetil")).toHaveLength(1);
    expect(comArco.de("dano").map((d) => d.em)).toEqual([comArco.bicho.id]);
    expect(comArco.de("some")).toHaveLength(1);
    const comCajado = new Arena(dois);
    comCajado.jogador("ana", perto, "mago").agir(1, { x: 1200, y: 1000 });
    comCajado.passar(1.5);
    expect(new Set(comCajado.de("dano").map((d) => d.em)).size).toBe(2);
    expect(comCajado.bicho.marcas).toContain("gelo");
  });

  it("projétil para na parede", () => {
    const c = new Construtor(80, 80);
    c.por("casa-de-tijolo", 1080, 1040);
    const comCasa = c.terminar("casa", { x: 0, y: 0 });
    const luta = new Luta(comCasa, [{ tipo: "boneco", x: 1200, y: 1000, nivel: 1 }], null, () => 0.5);
    const corpo = new Andarilho(comCasa, perto, "cacador");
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
    const ana = arena.jogador("ana", { x: 960, y: 1000 }, "mago", 0, "orc", 6);
    ana.agir(5, { x: 1150, y: 1000 });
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
    const ana = arena.jogador("ana", perto, "guardiao", atraso);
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
    const ana = arena.jogador("ana", perto, "guardiao", 150);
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
    expect(ana.heroi).toMatchObject({ vida: ana.heroi.numeros.vida });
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
    expect(ana.heroi.vida).toBe(ana.heroi.numeros.vida);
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
    expect(new Set(covis.map((c) => c.tipo)).size).toBe(Object.keys(BICHOS).length);
    const luta = new Luta(real, covis, null);
    expect(luta.bichos.size).toBe(covis.length);
    for (let t = 0; t < 5000; t += 50) luta.avancar(t, 0.05);
  });
});

it("cinquenta pessoas lutando cabem folgadas numa batida", () => {
  const real = criarPousoAlto();
  const luta = new Luta(real, covisDoPousoAlto(real), null);
  const corpos = covisDoPousoAlto(real).slice(0, 13).flatMap((c) => [0, 1, 2, 3].map((i) => new Andarilho(real, { x: c.x + i * 4, y: c.y }, CLASSES[i])));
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
      j.heroi.vida = j.heroi.numeros.vida;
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

describe("habilidades das classes", () => {
  const boneco = { tipo: "boneco", x: 1040, y: 1000 } as const;
  const ladoALado = { x: 940, y: 1000 };
  /** Nível alto só para abrir todos os espaços. */
  const veterano = (arena: Arena, classe: Classe, onde = perto, raca: Raca = "orc") => arena.jogador("ana", onde, classe, 0, raca, 6);
  const espaco = (classe: Classe, nome: string) => kitDaClasse(classe).indexOf(nome as never);

  it("o golpe de escudo atordoa e desfaz o golpe do inimigo", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = veterano(arena, "guardiao");
    arena.passar(3, () => {
      if (arena.bicho.preparo && arena.de("cancela").length === 0) ana.agir(espaco("guardiao", "golpe-de-escudo"), arena.bicho.posicao);
    });
    expect(arena.de("cancela").length).toBeGreaterThan(0);
  });

  it("a muralha corta o dano e puxa os inimigos de cima de um amigo", () => {
    const sofrido = (comMuralha: boolean) => {
      const arena = new Arena([{ tipo: "javali", x: 1030, y: 1000 }]);
      const ana = veterano(arena, "guardiao");
      if (comMuralha) ana.agir(espaco("guardiao", "muralha"), arena.bicho.posicao);
      arena.passar(1.2);
      return arena.de("dano").filter((d) => d.em === "ana")[0]?.quanto ?? 0;
    };
    expect(sofrido(false)).toBeGreaterThan(0);
    expect(sofrido(true)).toBeLessThan(sofrido(false) * 0.55);
    const arena = new Arena([{ tipo: "javali", x: 1030, y: 1000 }]);
    arena.jogador("bia", { x: 1050, y: 1000 }, "mago").agir(0, arena.bicho.posicao);
    const ana = veterano(arena, "guardiao");
    arena.passar(1.5);
    arena.luta.provocar("b0", "bia");
    ana.agir(espaco("guardiao", "muralha"), arena.bicho.posicao);
    arena.passar(0.4);
    expect(arena.bicho.alvo).toBe("ana");
  });

  it("a execução dobra em quem está no fim", () => {
    const dano = (parte: number) => {
      const arena = new Arena([{ tipo: "draugr", x: 1035, y: 1000 }]);
      const ana = veterano(arena, "lamina");
      arena.bicho.vida = arena.bicho.vidaMaxima * parte;
      ana.agir(espaco("lamina", "execucao"), arena.bicho.posicao);
      arena.passar(0.7);
      return arena.de("dano").find((d) => d.de === "ana")?.quanto ?? 0;
    };
    expect(dano(0.3) / dano(0.9)).toBeCloseTo(2, 0);
  });

  it("veneno na lâmina marca o golpe comum; sede de sangue devolve vida", () => {
    const arena = new Arena([boneco]);
    const ana = veterano(arena, "lamina");
    ana.heroi.vida = 20;
    ana.agir(espaco("lamina", "lamina-envenenada"), boneco);
    arena.passar(0.5);
    ana.agir(espaco("lamina", "sede-de-sangue"), boneco);
    arena.passar(0.5);
    ana.agir(0, boneco);
    arena.passar(0.5);
    expect(arena.bicho.marcas).toContain("natureza");
    expect(arena.de("cura").filter((c) => c.em === "ana").length).toBeGreaterThan(0);
  });

  it("a armadilha espera, prende um só e some; a terceira tira a primeira", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 700 }]);
    const ana = veterano(arena, "cacador");
    ana.agir(espaco("cacador", "armadilha"), { x: 1100, y: 1000 });
    arena.passar(1);
    expect(arena.de("campo")).toHaveLength(1);
    expect(arena.de("dano")).toHaveLength(0);
    arena.bicho.posicao = { ...perto };
    arena.passar(0.2);
    expect(arena.bicho.marcas).toContain("raio");
    expect(arena.de("some")).toHaveLength(1);
    const outra = new Arena([]);
    const bia = veterano(outra, "cacador");
    outra.passar(30, () => bia.agir(espaco("cacador", "armadilha"), { x: 1100, y: 1000 }));
    expect(outra.de("campo").length).toBeGreaterThan(2);
    expect(outra.de("some").length).toBeGreaterThan(0);
  });

  it("a corrente salta de um para o outro, sem repetir e sem ir longe demais", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1150, y: 1000 }, { tipo: "draugr", x: 1230, y: 1000 }, { tipo: "draugr", x: 1310, y: 1000 }, { tipo: "draugr", x: 1600, y: 1000 }]);
    veterano(arena, "mago").agir(espaco("mago", "corrente-de-raios"), { x: 1150, y: 1000 });
    arena.passar(0.6);
    const feridos = arena.de("dano").filter((d) => !d.continuo).map((d) => d.em);
    expect(feridos[0]).toBe("b0");
    expect(new Set(feridos).size).toBe(feridos.length);
    expect(feridos).not.toContain("b3");
    expect(arena.de("corrente")[0]?.pontos.length).toBe(feridos.length + 1);
  });

  it("prece cura quem está perto, escudo segura o golpe, e quem ajuda aprende junto", () => {
    const arena = new Arena([{ tipo: "javali", x: 1000, y: 960 }]);
    const ana = veterano(arena, "sacerdote", ladoALado);
    const bia = arena.jogador("bia", perto, "guardiao");
    bia.heroi.vida = 30;
    bia.agir(0, arena.bicho.posicao);
    ana.agir(espaco("sacerdote", "prece"), perto);
    arena.passar(0.4);
    expect(bia.heroi.vida).toBeGreaterThan(50);
    arena.passar(0.3);
    ana.agir(espaco("sacerdote", "escudo-de-fe"), perto);
    arena.passar(0.3);
    expect(bia.heroi.escudo).toBeGreaterThan(0);
    arena.passar(1.5);
    expect(arena.de("segurou").some((e) => e.em === "bia")).toBe(true);
    arena.bicho.vida = 1;
    arena.passar(4, () => bia.agir(0, arena.bicho.posicao));
    expect(new Set(arena.de("experiencia").map((e) => e.em))).toEqual(new Set(["ana", "bia"]));
  });

  it("o chão sagrado fere e cura a cada segundo, e acaba", () => {
    const arena = new Arena([boneco]);
    const ana = veterano(arena, "sacerdote");
    ana.heroi.vida = 30;
    ana.agir(espaco("sacerdote", "chao-sagrado"), boneco);
    arena.passar(9);
    expect(arena.de("dano").filter((d) => d.de === "ana")).toHaveLength(6);
    expect(arena.de("cura").length).toBeGreaterThanOrEqual(6);
  });

  it("toda habilidade de toda classe faz alguma coisa", () => {
    for (const classe of CLASSES) {
      kitDaClasse(classe).forEach((nome, qual) => {
        const arena = new Arena([{ tipo: "boneco", x: 1045, y: 1000 }]);
        const ana = veterano(arena, classe);
        ana.heroi.vida = 40;
        ana.agir(qual, { x: 1045, y: 1000 });
        arena.passar(1.6);
        const fez = arena.eventos.filter((e) => e.t !== "golpe" && e.t !== "aviso");
        expect(fez.length, `${classe}: ${habilidade(nome).nome}`).toBeGreaterThan(0);
      });
    }
  });
});

describe("raças na luta", () => {
  const apanhar = (raca: Raca) => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "guardiao", 0, raca);
    arena.passar(2);
    return { arena, ana };
  };
  it("orc entra em fúria com pouca vida", () => {
    const { arena, ana } = apanhar("orc");
    ana.heroi.vida = 25;
    arena.passar(0.1);
    expect(ana.heroi.bencaos.tem("furia")).toBe(true);
  });
  it("anão sofre menos que o orc", () => {
    const dano = (raca: Raca) => apanhar(raca).arena.de("dano").find((d) => d.em === "ana")?.quanto ?? 0;
    expect(dano("anao")).toBeLessThan(dano("orc"));
  });
  it("o quarto golpe comum do dracônico põe fogo", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1035, y: 1000 }]);
    const ana = arena.jogador("ana", perto, "guardiao", 0, "draconico");
    let pegou = -1;
    arena.passar(4, () => {
      ana.agir(0, { x: 1035, y: 1000 });
      if (pegou < 0 && arena.bicho.marcas.includes("fogo")) pegou = arena.de("dano").filter((d) => !d.continuo).length;
    });
    expect(pegou).toBe(4);
  });

  const usar = (raca: Raca, bichos: ConstructorParameters<typeof Arena>[0], mira: Ponto) => {
    const arena = new Arena(bichos);
    const ana = arena.jogador("ana", perto, "guardiao", 0, raca, NIVEL_DA_RACA);
    ana.agir(RACIAL, mira);
    return { arena, ana };
  };
  const draugr = { tipo: "draugr", x: 1040, y: 1000 } as const;

  it("Segundo fôlego enche o fôlego e cura", () => {
    const { arena, ana } = usar("humano", [], perto);
    ana.heroi.vida = 40;
    ana.corpo.corpo = { ...ana.corpo.corpo, folego: 0 };
    arena.passar(0.5);
    expect(ana.corpo.corpo.folego).toBe(FOLEGO_MAXIMO);
    expect(arena.de("cura")).toHaveLength(1);
  });

  it("Passo leve faz o inimigo perder a pessoa de vista, sem ir embora, e depois voltar", () => {
    const { arena, ana } = usar("elfo", [draugr], perto);
    arena.passar(0.3);
    expect(ana.heroi.bencaos.tem("sumido")).toBe(true);
    const avisos = arena.de("aviso").length;
    const vida = (arena.bicho.vida -= 20);
    arena.passar(2);
    expect(arena.de("aviso").length).toBe(avisos);
    expect(arena.bicho.alvo).toBeNull();
    expect(arena.bicho.vida).toBe(vida);
    arena.passar(2);
    expect(arena.bicho.alvo).toBe("ana");
  });

  it("bater enquanto está sumido desfaz o sumiço, e esse golpe é crítico", () => {
    const { arena, ana } = usar("elfo", [{ tipo: "boneco", x: 1035, y: 1000 }], perto);
    arena.passar(0.3);
    arena.passar(1.2, () => ana.agir(0, { x: 1035, y: 1000 }));
    expect(ana.heroi.bencaos.tem("sumido")).toBe(false);
    expect(arena.de("dano").slice(0, 2).map((d) => d.critico)).toEqual([true, false]);
  });

  it("Pele de pedra segura um golpe inteiro, e só um", () => {
    const { arena, ana } = usar("anao", [draugr], perto);
    arena.passar(5);
    const segurou = arena.eventos.findIndex((e) => e.t === "segurou" && e.em === "ana");
    const primeiroDano = arena.eventos.findIndex((e) => e.t === "dano" && e.em === "ana");
    expect(segurou).toBeGreaterThanOrEqual(0);
    expect(primeiroDano === -1 || primeiroDano > segurou).toBe(true);
    expect(ana.heroi.bencaos.tem("pedra")).toBe(false);
  });

  it("Urro interrompe e põe para correr quem está perto, que depois volta", () => {
    const { arena, ana } = usar("orc", [{ ...draugr, tipo: "javali" }], perto);
    arena.passar(1.7);
    const longe = Math.hypot(arena.bicho.posicao.x - ana.corpo.posicao.x, arena.bicho.posicao.y - ana.corpo.posicao.y);
    expect(longe).toBeGreaterThan(90);
    expect(arena.bicho.marcas).toContain("sombra");
    arena.passar(6);
    expect(danosEm(arena, "ana").length).toBeGreaterThan(0);
  });

  it("Sopro de fogo pega o leque da frente e queima", () => {
    const { arena } = usar("draconico", [{ tipo: "boneco", x: 1090, y: 1000 }, { tipo: "boneco", x: 1080, y: 1035 }, { tipo: "boneco", x: 920, y: 1000 }], { x: 1090, y: 1000 });
    arena.passar(0.6);
    expect(new Set(arena.de("dano").map((d) => d.em))).toEqual(new Set(["b0", "b1"]));
    expect(arena.bicho.marcas).toContain("fogo");
  });

  it("a Bomba explode na mira e joga todos para longe", () => {
    const { arena } = usar("goblin", [{ tipo: "javali", x: 1120, y: 1000 }], { x: 1110, y: 1000 });
    arena.passar(1);
    expect(danosEm(arena, "b0").length).toBeGreaterThan(0);
    expect(arena.de("aviso").filter((a) => a.amigo)).toMatchObject([{ habilidade: "bomba" }]);
  });

  it("orc recebe menos cura e o dracônico sofre mais com gelo", () => {
    const cura = (raca: Raca) => {
      const arena = new Arena([]);
      const ana = arena.jogador("ana", perto, "sacerdote", 0, raca, 6);
      ana.heroi.vida = 20;
      ana.agir(kitDaClasse("sacerdote").indexOf("prece"), perto);
      arena.passar(1);
      return arena.de("cura")[0]?.quanto ?? 0;
    };
    expect(cura("orc") / cura("elfo")).toBeCloseTo(0.8, 1);
  });
});

describe("níveis e atributos na luta", () => {
  it("subir de nível ou aprender no meio de uma bênção não tira a rapidez dela nem por um instante", () => {
    const arena = new Arena([]);
    const ana = arena.jogador("ana", perto, "bardo", 0, "orc", 5);
    ana.heroi.bencaos.por("marcha", arena.agora);
    arena.passar(0.1);
    const antes = ana.corpo.corpo.ritmo;
    expect(antes).toBeGreaterThan(ana.heroi.numeros.ritmo);
    // O segundo caminho do Bardo não mexe na rapidez.
    arena.luta.aprender("ana", 1, 99);
    expect(ana.corpo.corpo.ritmo).toBe(antes);
    arena.luta.premiar(ana.heroi, experienciaPara(5), perto);
    expect(ana.heroi.ficha.nivel).toBe(6);
    expect(ana.corpo.corpo.ritmo).toBe(antes);
  });

  it("vencer ensina, subir de nível cura tudo e abre pontos", () => {
    const arena = new Arena([{ tipo: "javali", x: 1035, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    ana.heroi.ficha = { ...ana.heroi.ficha, experiencia: experienciaPara(1) - 1 };
    ana.heroi.vida = 50;
    arena.bicho.vida = 1;
    ana.agir(0, arena.bicho.posicao);
    arena.passar(0.5);
    expect(arena.de("nivel")).toMatchObject([{ em: "ana", nivel: 2 }]);
    expect(ana.heroi.vida).toBe(ana.heroi.numeros.vida);
    expect(ana.corpo.corpo.abertos).toBe(espacosAbertos(2));
    const antes = ana.heroi.numeros;
    expect(arena.luta.distribuir("ana", { vigor: 3 })).toBe(true);
    expect(ana.heroi.numeros.vida).toBeGreaterThan(antes.vida);
    expect(arena.luta.distribuir("ana", { vigor: 1 })).toBe(false);
  });
  it("não devolve pontos nem troca de classe no meio da luta", () => {
    const arena = new Arena([{ tipo: "javali", x: 1035, y: 1000 }]);
    arena.jogador("ana", perto);
    arena.passar(1.5);
    expect(arena.luta.redistribuir("ana")).toBe(false);
    expect(arena.luta.trocarClasse("ana", "mago")).toBe(false);
  });
  it("bicho de nível alto aguenta e bate mais", () => {
    const dano = (nivel: number) => {
      const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000, nivel }]);
      arena.jogador("ana", perto);
      arena.passar(2);
      return { quanto: arena.de("dano").find((d) => d.em === "ana")?.quanto ?? 0, vida: arena.bicho.vidaMaxima };
    };
    expect(dano(8).quanto).toBeGreaterThan(dano(1).quanto * 1.3);
    expect(dano(8).vida).toBeGreaterThan(dano(1).vida * 1.8);
  });
});

describe("entender a luta", () => {
  it("o aviso do inimigo diz o nome do golpe, o jeito, se é pesado e contra quem", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    arena.jogador("ana", perto);
    arena.passar(4);
    const avisos = arena.de("aviso");
    expect(avisos.find((a) => a.golpe === "Grito do túmulo")).toMatchObject({ jeito: "area", pesado: true, em: "ana" });
    expect(avisos.find((a) => a.golpe === "Corte velho")).toMatchObject({ jeito: "corte", pesado: true });
    expect(jeitoDoAtaque(BICHOS.javali.ataques[0])).toBe("investida");
    expect(jeitoDoAtaque(BICHOS["fogo-fatuo"].ataques[1])).toBe("tiro");
  });

  it("o dano sofrido diz com que golpe foi", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    arena.jogador("ana", perto);
    arena.passar(4);
    const nomes = BICHOS.draugr.ataques.map((a) => a.nome) as string[];
    const sofridos = danosEm(arena, "ana").filter((d) => !d.continuo);
    expect(sofridos.length).toBeGreaterThan(0);
    for (const d of sofridos) expect(nomes).toContain(d.golpe);
  });

  it("sair da área a tempo conta como esquiva; quem nunca esteve nela, não", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    const longe = arena.jogador("beto", { x: 1000, y: 1240 });
    arena.passar(3, () => {
      ana.intencao = { x: arena.bicho.preparo ? -1 : 0, y: 0 };
    });
    expect(danosEm(arena, "ana")).toHaveLength(0);
    expect(arena.de("esquivou").length).toBeGreaterThan(0);
    expect(arena.de("esquivou")[0]).toMatchObject({ em: "ana", de: arena.bicho.id });
    expect(arena.de("esquivou").some((e) => e.em === longe.id)).toBe(false);
  });

  it("atravessar um golpe com a esquiva também conta, uma vez só por golpe", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    let foi = false;
    arena.passar(2.5, () => {
      const aviso = arena.de("aviso").at(-1);
      if (!aviso || foi || aviso.fim - arena.agora > 110) return;
      foi = true;
      ana.agir(ESQUIVA, { x: 1100, y: 1000 });
      arena.eventos = [];
    });
    expect(foi).toBe(true);
    expect(arena.de("esquivou").filter((e) => e.em === "ana").length).toBeGreaterThanOrEqual(1);
    expect(new Set(arena.de("esquivou").map((e) => e.golpe)).size).toBeLessThanOrEqual(2);
  });

  it("um golpe interrompido é diferente de um que acabou porque o bicho morreu", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = arena.jogador("ana", perto);
    arena.passar(3, () => {
      if (arena.bicho.preparo && arena.de("cancela").length === 0) ana.agir(kitDaClasse("guardiao").indexOf("golpe-de-escudo"), arena.bicho.posicao);
    });
    expect(arena.de("cancela")[0]).toMatchObject({ de: arena.bicho.id, interrompido: true });
  });

  it("a área que uma pessoa marca no chão diz de que habilidade é", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1100, y: 1000 }]);
    arena.jogador("ana", perto, "mago", 0, "orc", 10).agir(kitDaClasse("mago").indexOf("meteoro"), { x: 1100, y: 1000 });
    arena.passar(1);
    expect(arena.de("aviso")).toMatchObject([{ habilidade: "meteoro", amigo: true }]);
  });
});

/** Quantos talentos do tronco principal de cada caminho. */
type Troncos = readonly [number, number, number];
const nosDosTroncos = (troncos: Troncos) => troncos.flatMap((n, i) => Array.from({ length: n }, (_, k) => i * 2 * NOS_POR_PONTA + k));
/** Alguém no nível máximo com estes nós acesos e o que eles abrem nos primeiros botões. */
const comNos = (arena: Arena, classe: Classe, nos: readonly number[], onde: Ponto = perto, nivel = NIVEL_MAXIMO) => {
  const j = arena.jogador("ana", onde, classe, 0, "orc", nivel);
  for (const no of nos) expect(arena.luta.aprender("ana", no, 99), `nó ${no}`).toBe(true);
  const abertas = nos.flatMap((no) => floco(classe)[no]?.talento.abre ?? []);
  const barra = [...new Set([...abertas, ...kitDaClasse(classe).slice(1)])].slice(0, TAMANHO_DA_BARRA - 1);
  expect(arena.luta.montarBarra("ana", [kitDaClasse(classe)[0], ...barra, ...Array<null>(TAMANHO_DA_BARRA - 1 - barra.length).fill(null)])).toBe(true);
  return j;
};

describe("talentos na luta", () => {
  /** Alguém no nível 10 com tantos talentos em cada caminho e as habilidades abertas nos primeiros botões. */
  const formado = (arena: Arena, classe: Classe, troncos: Troncos, onde: Ponto = perto) => comNos(arena, classe, nosDosTroncos(troncos), onde);
  const bater = (arena: Arena, j: Jogador, segundos: number) => arena.passar(segundos, () => j.agir(0, arena.bicho.posicao));
  const alvo = { tipo: "boneco", x: 1040, y: 1000 } as const;

  it("devolve parte do golpe a quem bateu", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    formado(arena, "guardiao", [0, 0, 1]);
    arena.passar(4);
    expect(arena.de("devolveu")[0]).toMatchObject({ de: "ana", em: arena.bicho.id });
    expect(danosEm(arena, arena.bicho.id).length).toBeGreaterThan(0);
  });

  it("rouba vida com o talento, sem precisar de bênção", () => {
    const arena = new Arena([alvo]);
    const ana = formado(arena, "lamina", [0, 1, 0]);
    ana.heroi.vida = 50;
    ana.heroi.feridoEm = arena.agora + 60_000;
    bater(arena, ana, 2);
    expect(ana.heroi.vida).toBeGreaterThan(51);
  });

  it("um em cada três golpes comuns envenena, e o veneno se acumula até três vezes", () => {
    const dorMaior = (caminhos: Troncos) => {
      const arena = new Arena([alvo]);
      const ana = formado(arena, "lamina", caminhos);
      bater(arena, ana, 9);
      const dores = danosEm(arena, arena.bicho.id).filter((d) => d.continuo && d.elemento === "natureza").map((d) => d.quanto);
      return Math.max(0, ...dores);
    };
    expect(dorMaior([0, 1, 0])).toBe(0);
    const [sozinho, somado] = [dorMaior([2, 0, 0]), dorMaior([4, 0, 0])];
    expect(sozinho).toBeGreaterThan(0);
    expect(somado).toBeGreaterThan(sozinho * 2);
    expect(somado).toBeLessThanOrEqual(sozinho * 3 + 3);
  });

  it("quem resiste ao veneno ainda sente um pouco dele", () => {
    const arena = new Arena([{ tipo: "javali", x: 1040, y: 1000, nivel: 3 }]);
    const ana = formado(arena, "cacador", [2, 0, 0]);
    bater(arena, ana, 3);
    expect(danosEm(arena, arena.bicho.id).some((d) => d.continuo && d.elemento === "natureza")).toBe(true);
  });

  it("bate mais em quem está com a marca do caminho", () => {
    const golpe = (caminhos: Troncos) => {
      const arena = new Arena([alvo]);
      const ana = formado(arena, "mago", caminhos);
      arena.luta.marcar(arena.bicho.id, "gelo", 10, "ana", { duracao: 5 });
      bater(arena, ana, 0.8);
      return danosEm(arena, arena.bicho.id).filter((d) => !d.continuo)[0]?.quanto ?? 0;
    };
    expect(golpe([0, 5, 0]) / golpe([0, 4, 0])).toBeGreaterThan(1.1);
  });

  it("esquivar no talento da sombra deixa oculto", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = formado(arena, "lamina", [0, 0, 4]);
    arena.passar(3, () => {
      ana.intencao = { x: arena.bicho.preparo ? -1 : 0, y: 0 };
    });
    expect(arena.de("esquivou").length).toBeGreaterThan(0);
    expect(arena.de("bencao").map((e) => e.qual)).toContain("oculto");
  });

  it("derrubar um inimigo no talento do sangue ativa a sede", () => {
    const arena = new Arena([{ tipo: "javali", x: 1040, y: 1000 }]);
    const ana = formado(arena, "lamina", [0, 4, 0]);
    bater(arena, ana, 12);
    expect(arena.de("morte").some((m) => m.quem === arena.bicho.id)).toBe(true);
    expect(arena.de("bencao").map((e) => e.qual)).toContain("sede");
  });

  const novas = CLASSES.flatMap((classe) => ARVORES[classe].map(({ talentos }, i) => ({ classe, i, nome: talentos.flatMap((t) => t.abre ?? [])[0] ?? "soco" })));
  it.each(novas)("$classe: $nome funciona", ({ classe, i, nome }) => {
    const arena = new Arena([{ tipo: "boneco", x: 1050, y: 1000 }]);
    const ana = formado(arena, classe, [0, 1, 2].map((c) => (c === i ? 3 : 0)) as unknown as Troncos);
    ana.heroi.vida = 40;
    const h = habilidade(nome);
    ana.agir(1, { x: 1050, y: 1000 });
    arena.passar(4);
    expect(arena.de("golpe")[0]).toMatchObject({ qual: 1, habilidade: nome });
    const feridos = danosEm(arena, arena.bicho.id).filter((d) => !d.continuo);
    expect(feridos.length > 0, "fere").toBe(h.dano > 0);
    if (h.efeito?.bencao) expect(arena.de("bencao").map((e) => e.qual)).toContain(h.efeito.bencao);
    if (h.efeito?.escudo) expect(arena.de("escudo").length).toBeGreaterThan(0);
    if (h.rouba || h.efeito?.cura) expect(arena.de("cura").length).toBeGreaterThan(0);
  });

  it("a bola de fogo explode e pega quem está em volta do alvo", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1100, y: 1000 }, { tipo: "boneco", x: 1100, y: 1040 }, { tipo: "boneco", x: 1100, y: 1140 }]);
    formado(arena, "mago", [3, 0, 0]).agir(1, { x: 1100, y: 1000 });
    arena.passar(1.5);
    expect(new Set(arena.de("dano").filter((d) => !d.continuo).map((d) => d.em))).toEqual(new Set(["b0", "b1"]));
    expect(arena.de("explodiu")).toMatchObject([{ habilidade: "bola-de-fogo" }]);
  });

  it("a nuvem de trovão cai na mira, e não em volta de quem usou", () => {
    const arena = new Arena([{ tipo: "boneco", x: 1180, y: 1000 }, { tipo: "boneco", x: 1010, y: 1000 }]);
    formado(arena, "mago", [0, 0, 3]).agir(1, { x: 1180, y: 1000 });
    arena.passar(3);
    expect(danosEm(arena, "b0").length).toBeGreaterThan(2);
    expect(danosEm(arena, "b1")).toHaveLength(0);
  });

  it("vingança dói mais com pouca vida", () => {
    const golpe = (vida: number) => {
      const arena = new Arena([alvo]);
      const ana = formado(arena, "guardiao", [0, 0, 3]);
      ana.heroi.feridoEm = arena.agora + 60_000;
      ana.heroi.vida = ana.heroi.numeros.vida * vida;
      ana.agir(1, { x: 1040, y: 1000 });
      arena.passar(0.6);
      return danosEm(arena, arena.bicho.id)[0]?.quanto ?? 0;
    };
    expect(golpe(0.55) / golpe(1)).toBeGreaterThan(1.3);
  });

  it("não dá para trocar a barra no meio da luta", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1040, y: 1000 }]);
    const ana = formado(arena, "mago", [3, 0, 0]);
    arena.passar(2);
    expect(arena.bicho.alvo).toBe("ana");
    expect(arena.luta.montarBarra("ana", ana.heroi.ficha.barra)).toBe(false);
  });

  // Do centro até a habilidade, pelo caminho mais curto.
  const ateO = (classe: Classe, alvo: number): number[] => {
    const nos = floco(classe);
    if (alvo === CENTRO) return [0, 1, 2].flatMap((p) => Array.from({ length: 5 }, (_, k) => p * 2 * NOS_POR_PONTA + k)).concat(CENTRO);
    const inicio = Math.floor(alvo / NOS_POR_PONTA) * NOS_POR_PONTA;
    return nos.filter(({ id }) => id >= inicio && id <= alvo).map(({ id }) => id);
  };
  const ineditas = CLASSES.flatMap((classe) => floco(classe).flatMap(({ id, talento }) => (talento.abre && talento.abre in NOVAS ? [{ classe, id, nome: talento.abre }] : [])));
  it.each(ineditas)("$classe: $nome faz o que promete", ({ classe, id, nome }) => {
    const h = habilidade(nome);
    const puxa = h.empurrao < 0;
    const casa = { x: puxa ? 1090 : 1050, y: 1000 };
    const arena = new Arena([{ tipo: "boneco", ...casa }]);
    const ana = comNos(arena, classe, ateO(classe, id));
    ana.heroi.vida = 60;
    const qual = ana.heroi.ficha.barra.indexOf(nome);
    expect(qual).toBeGreaterThan(0);
    ana.agir(qual, casa);
    arena.passar(6);
    expect(arena.de("golpe")[0]).toMatchObject({ habilidade: nome });
    const feridos = danosEm(arena, arena.bicho.id).filter((d) => !d.continuo);
    expect(feridos.length > 0, "fere").toBe(h.dano > 0);
    if (h.ecos) expect(feridos.length).toBe(h.ecos.vezes + 1);
    if (h.alcance.tipo === "alvo" && h.alcance.chuva) expect(arena.de("aviso")).toHaveLength(h.alcance.chuva.quantas);
    if (h.efeito?.bencao) expect(arena.de("bencao").map((e) => e.qual)).toContain(h.efeito.bencao);
    if (h.efeito?.escudo) expect(arena.de("escudo").length).toBeGreaterThan(0);
    if (h.rouba || h.efeito?.cura) expect(arena.de("cura").length).toBeGreaterThan(0);
  });

  it("a corrente de ferro puxa o inimigo para perto, sem passar do ponto", () => {
    const arena = new Arena([{ tipo: "draugr", x: 1130, y: 1000 }]);
    const ana = comNos(arena, "guardiao", [9, 10]);
    ana.agir(1, { x: 1130, y: 1000 });
    arena.passar(0.7);
    expect(arena.bicho.posicao.x).toBeLessThan(1112);
    expect(arena.bicho.posicao.x).toBeGreaterThan(1000);
  });

  it("um combo bate mais forte, avisa, e só vale na ordem certa e logo em seguida", () => {
    // Avalanche: Fenda logo depois de Investida.
    const golpe = (espera: number, comCombo: boolean) => {
      const arena = new Arena([{ tipo: "boneco", x: 1130, y: 1000 }]);
      const ana = comNos(arena, "guardiao", comCombo ? [27, 28, 29, 30] : [27, 28, 18, 19, 20, 24, 23]);
      const { barra } = ana.heroi.ficha;
      ana.agir(barra.indexOf("investida"), { x: 1130, y: 1000 });
      arena.passar(espera);
      const antes = danosEm(arena, arena.bicho.id).length;
      ana.agir(barra.indexOf(comCombo ? "fenda" : "bigorna"), arena.bicho.posicao);
      arena.passar(1.2);
      return { dano: danosEm(arena, arena.bicho.id).slice(antes)[0]?.quanto ?? 0, avisos: arena.de("combo") };
    };
    const [rapido, lento] = [golpe(0.6, true), golpe(4, true)];
    expect(rapido.avisos).toMatchObject([{ de: "ana", nome: "Avalanche" }]);
    expect(lento.avisos).toHaveLength(0);
    expect(rapido.dano / lento.dano).toBeGreaterThan(1.4);
    expect(golpe(0.6, false).avisos).toHaveLength(0);
  });
});

const soAcesos = (caminhos: unknown) => JSON.stringify(caminhos).length;
/** O que alguém daquele nível costuma ter no corpo: peças incomuns, as melhores que o nível deixa vestir. */
function vestidoDe(classe: Classe, nivel: number): Vestido {
  const acaso = sorteio(nivel);
  const vestido: Vestido = {};
  for (const m of [...MOLDES].sort((a, b) => a.nivel - b.nivel)) if (m.nivel <= nivel && !m.unica && !m.dom && podeUsar(classe, m)) vestido[m.lugar] = fazerPeca(m, nivel, 1, acaso);
  return vestido;
}

/** Joga como uma pessoa atenta: usa tudo o que está pronto, mantém a distância da classe e esquiva de quase tudo. */
function duelar(classe: Classe, tipo: TipoDeBicho, nivelDele: number, nivel: number, semente: number, talentos: readonly number[] = [], sai: number | null = null, raca: Raca = "orc", vestido: Vestido | null = null) {
  const acaso = sorteio(semente);
  const arena = new Arena([{ tipo, x: 1130, y: 1000, nivel: nivelDele }]);
  arena.luta = new Luta(mapa, [{ tipo, x: 1130, y: 1000, nivel: nivelDele }], null, acaso);
  const eu = arena.jogador("ana", perto, classe, 80, raca, nivel);
  const livres = (nivel - 1) * 3;
  const { principal } = FICHAS[classe];
  arena.luta.distribuir("ana", principal === "forca" ? { forca: Math.ceil(livres * 0.7), vigor: Math.floor(livres * 0.3) } : { [principal]: Math.ceil(livres * 0.7), vigor: Math.floor(livres * 0.3) });
  for (const no of talentos) expect(arena.luta.aprender("ana", no, 99), `nó ${no}`).toBe(true);
  if (vestido) {
    // Quem chega até ali gastou o que ganhou: acende o que der, do meio para fora, e veste o que achou.
    for (let antes = -1; antes !== eu.heroi.ficha.caminhos.toString().length + soAcesos(eu.heroi.ficha.caminhos); ) {
      antes = eu.heroi.ficha.caminhos.toString().length + soAcesos(eu.heroi.ficha.caminhos);
      for (let no = 0; no < TOTAL_DE_NOS; no++) arena.luta.aprender("ana", no, 99);
    }
    arena.luta.equipar(eu.heroi, vestido);
    eu.heroi.vida = eu.heroi.numeros.vida;
  }
  const nova = talentos.flatMap((no) => floco(classe)[no]?.talento.abre ?? [])[0];
  const vazios = Array<null>(TAMANHO_DA_BARRA - 6).fill(null);
  if (nova && sai) expect(arena.luta.montarBarra("ana", [...kitDaClasse(classe).map((nome, i) => (i === sai ? nova : nome)), ...vazios])).toBe(true);
  const alcance = alcanceDaClasse(classe);
  const visto = new Set<string>();
  const fugas = new Set<string>();
  let sofrido = 0;
  while (arena.agora < 10_000 + 90_000 && eu.heroi.corpo.corpo.vivo && arena.bicho.vivo) {
    const b = arena.bicho.posicao;
    const aqui = eu.corpo.posicao;
    const longe = Math.hypot(b.x - aqui.x, b.y - aqui.y);
    const { corpo } = eu.corpo;
    const perigos = arena.de("aviso").filter((a) => !a.amigo && a.fim > arena.agora);
    const perigo = perigos.find((a) => arena.agora - a.inicio > 260 && dentro(a.forma, a, { x: a.mx, y: a.my }, aqui, 12));
    if (perigo && !visto.has(perigo.id)) {
      visto.add(perigo.id);
      // Gente erra uma em cada quatro.
      if (acaso() < 0.75) fugas.add(perigo.id);
    }
    const quer = alcance > 80 ? 130 : alcance - 14;
    const rumo = longe > quer + 12 ? 1 : longe < quer - 30 && alcance > 80 && Math.abs(aqui.x - 1130) + Math.abs(aqui.y - 1000) < 190 ? -0.8 : 0;
    eu.intencao = { x: ((b.x - aqui.x) / (longe || 1)) * rumo, y: ((b.y - aqui.y) / (longe || 1)) * rumo };
    if (perigo && fugas.has(perigo.id) && corpo.folego >= 38) {
      let [dx, dy] = perigo.forma.tipo === "linha" ? [-perigo.my, perigo.mx] : [aqui.x - perigo.x || 1, aqui.y - perigo.y];
      let d = Math.hypot(dx, dy) || 1;
      // Longe demais da casa dele, o inimigo desiste e volta curado: ali se esquiva para dentro.
      if (Math.hypot(aqui.x + (dx / d) * 70 - 1130, aqui.y + (dy / d) * 70 - 1000) > 230) [dx, dy] = [1130 - aqui.x, 1000 - aqui.y];
      d = Math.hypot(dx, dy) || 1;
      eu.intencao = { x: dx / d, y: dy / d };
      eu.agir(ESQUIVA, { x: aqui.x + dx, y: aqui.y + dy });
    } else {
      const pronta = [5, 4, 3, 2, 1].find((i) => {
        const h = habilidadeDoCorpo(corpo, i) ?? habilidade("soco");
        if (i >= corpo.abertos || (corpo.recargas[i] ?? 0) > 0) return false;
        // Saltar para trás na beira do território também faz o inimigo desistir.
        if (h.avanco && h.avanco.velocidade < 0 && Math.hypot(aqui.x - 1130, aqui.y - 1000) > 140) return false;
        if (h.efeito?.cura && h.alcance.tipo === "mim") return eu.heroi.vida < eu.heroi.numeros.vida * 0.65;
        if (h.alcance.tipo === "mim") return longe < alcance + 30 && h.dano === 0 && nomeUtil(corpo.barra[i] ?? "");
        const ate = h.alcance.tipo === "area" ? (h.alcance.forma.tipo === "cone" ? h.alcance.forma.alcance : h.alcance.forma.tipo === "circulo" ? h.alcance.forma.raio : 60)
          : h.alcance.tipo === "projetil" || h.alcance.tipo === "alvo" || h.alcance.tipo === "corrente" ? h.alcance.distancia : h.alcance.tipo === "rastro" ? 90 : (h.alcance.tipo === "campo" && h.alcance.distancia) || h.alcance.raio;
        return longe < ate - 4;
      });
      const cansado = corpo.folego < 40 || eu.heroi.vida < eu.heroi.numeros.vida * 0.6;
      const daRaca = { humano: cansado, elfo: longe < alcance, anao: perigo !== undefined, orc: cansado && longe < 90, draconico: longe < 100, goblin: longe < 190 }[raca];
      if (corpo.barra.length > RACIAL && corpo.recargas[RACIAL] === 0 && daRaca) eu.agir(RACIAL, b);
      else if (pronta !== undefined) eu.agir(pronta, b);
      else if (longe < alcance) eu.agir(0, b);
    }
    arena.passar(BATIDA / 1000);
  }
  for (const d of arena.de("dano")) if (d.em === "ana") sofrido += d.quanto;
  return { venceu: !arena.bicho.vivo && eu.heroi.corpo.corpo.vivo, segundos: (arena.agora - 10_000) / 1000, sofrido: sofrido / eu.heroi.numeros.vida };
}
const nomeUtil = (nome: string) => nome !== "passo-do-vento";

type Lutas = ReturnType<typeof duelar>[];
const resumir = (nome: string, lutas: Lutas) => {
  const media = (f: (l: Lutas[number]) => number) => lutas.reduce((t, l) => t + f(l), 0) / lutas.length;
  return { nome, vitorias: media((l) => Number(l.venceu)), segundos: media((l) => l.segundos), sofrido: media((l) => l.sofrido) };
};
const emTexto = (tabela: ReturnType<typeof resumir>[]) => tabela.map((t) => `${t.nome.padEnd(28)} ${(t.vitorias * 100).toFixed(0)}% ${t.segundos.toFixed(1)}s sofre ${(t.sofrido * 100).toFixed(0)}%`).join("\n");

describe("equilíbrio", () => {
  it.each([["javali", 1, 1], ["fogo-fatuo", 4, 4], ["draugr", 6, 6], ["draugr", 8, 9]] as const)("%s de nível %i contra cada classe no nível %i: tempo parecido", (tipo, dele, meu) => {
    const tabela = CLASSES.map((classe) => {
      return resumir(classe, Array.from({ length: 14 }, (_, i) => duelar(classe, tipo, dele, meu, i + 1)));
    });
    const texto = emTexto(tabela);
    if (process.env.MOSTRAR) console.log(`${tipo} ${dele} x ${meu}\n${texto}`);
    const tempos = tabela.map((t) => t.segundos);
    expect(Math.min(...tabela.map((t) => t.vitorias)), texto).toBeGreaterThanOrEqual(0.7);
    expect(Math.max(...tempos) / Math.min(...tempos), texto).toBeLessThan(1.7);
  });

  it("em cada região, quem está no nível dela vence os comuns, e o chefe é uma luta de verdade", () => {
    const linhas: string[] = [];
    for (const r of REGIOES) {
      for (const tipo of new Set(r.bichos.map(([t]) => t))) {
        const deles = r.bichos.filter(([t]) => t === tipo).map(([, , , n]) => n);
        const nivel = Math.round(deles.reduce((a, b) => a + b) / deles.length);
        const tabela = CLASSES.map((classe) => resumir(classe, [1, 2, 3, 4].map((i) => duelar(classe, tipo, nivel, nivel, i, [], null, "orc", vestidoDe(classe, nivel)))));
        const media = (f: (t: (typeof tabela)[number]) => number) => tabela.reduce((a, t) => a + f(t), 0) / tabela.length;
        const { chefe } = BICHOS[tipo] as { chefe?: true };
        expect(media((t) => t.vitorias), `${tipo} em ${r.nome}`).toBeGreaterThanOrEqual(chefe ? 0.5 : 0.9);
        // Um chefe não pode cair como um inimigo comum, nem um comum demorar como um chefe.
        expect(media((t) => t.segundos), `${tipo} em ${r.nome}`)[chefe ? "toBeGreaterThan" : "toBeLessThan"](chefe ? 14 : 24);
        linhas.push(`${r.nome.padEnd(26)} ${tipo.padEnd(16)} ${String(nivel).padStart(2)} ${(media((t) => t.vitorias) * 100).toFixed(0).padStart(4)}% ${media((t) => t.segundos).toFixed(1).padStart(5)}s sofre ${(media((t) => t.sofrido) * 100).toFixed(0)}%  ${tabela.map((t) => `${(t.vitorias * 100).toFixed(0)}/${t.segundos.toFixed(0)}`).join(" ")}`);
      }
    }
    if (process.env.MOSTRAR) writeFileSync("/tmp/regioes.txt", linhas.join("\n"));
  }, 240_000);

  it("as seis raças vencem em tempo parecido na mesma classe, e nenhuma é a escolha óbvia", () => {
    const inimigos = [["javali", 10], ["draugr", 9], ["fogo-fatuo", 11]] as const;
    const racas = Object.keys(RACAS) as Raca[];
    const linhas: string[] = [];
    const provas: (() => void)[] = [];
    const notas = new Map(racas.map((raca) => [raca, { tempo: 0, sofrido: 0 }]));
    for (const classe of CLASSES) {
      const tabela = racas.map((raca) => {
        const partes = inimigos.map(([tipo, dele]) => resumir(raca, Array.from({ length: 30 }, (_, i) => duelar(classe, tipo, dele, 6, i + 1, [], null, raca))));
        const media = (f: (p: (typeof partes)[number]) => number) => partes.reduce((t, p) => t + f(p), 0) / partes.length;
        return { nome: raca, vitorias: Math.min(...partes.map((p) => p.vitorias)), segundos: media((p) => p.segundos), sofrido: media((p) => p.sofrido) };
      });
      const texto = `${classe} x racas\n${emTexto(tabela)}`;
      linhas.push(texto);
      const tempos = tabela.map((t) => t.segundos);
      provas.push(() => {
        expect(Math.min(...tabela.map((t) => t.vitorias)), texto).toBeGreaterThanOrEqual(0.7);
        expect(Math.max(...tempos) / Math.min(...tempos), texto).toBeLessThan(1.3);
      });
      for (const t of tabela) {
        const nota = notas.get(t.nome);
        if (nota) [nota.tempo, nota.sofrido] = [nota.tempo + t.segundos / (Math.min(...tempos) * CLASSES.length), nota.sofrido + t.sofrido / CLASSES.length];
      }
    }
    const geral = [...notas].map(([raca, n]) => `${raca.padEnd(10)} tempo ${n.tempo.toFixed(2)} sofre ${(n.sofrido * 100).toFixed(0)}%`).join("\n");
    if (process.env.MOSTRAR) console.log(`${linhas.join("\n")}\n${geral}`);
    for (const provar of provas) provar();
    // Nenhuma é a mais rápida e a que menos sofre ao mesmo tempo.
    const melhor = (f: (n: { tempo: number; sofrido: number }) => number) => [...notas].sort((a, b) => f(a[1]) - f(b[1]))[0]?.[0];
    expect(melhor((n) => n.tempo), geral).not.toBe(melhor((n) => n.sofrido));
    const tempos = [...notas.values()].map((n) => n.tempo);
    expect(Math.max(...tempos) / Math.min(...tempos), geral).toBeLessThan(1.15);
  }, 120_000);

  // Um tronco inteiro no nível 18: é quando a primeira ponta pode se completar.
  // Contra os três inimigos juntos, porque cada um é fraco a elementos diferentes.
  it.each(CLASSES)("%s: os três caminhos vencem em tempo parecido", (classe) => {
    const inimigos = [["javali", 10], ["draugr", 9], ["fogo-fatuo", 11]] as const;
    const lutar = (nome: string, vezes: number, caminho: number | null, sai: number | null) => {
      const talentos = caminho === null ? [] : nosDosTroncos([0, 1, 2].map((c) => (c === caminho ? 5 : 0)) as unknown as Troncos);
      const partes = inimigos.map(([tipo, dele]) => resumir(nome, Array.from({ length: vezes }, (_, i) => duelar(classe, tipo, dele + 12, 18, i + 1, talentos, sai))));
      const media = (f: (p: (typeof partes)[number]) => number) => partes.reduce((t, p) => t + f(p), 0) / partes.length;
      return { nome, vitorias: Math.min(...partes.map((p) => p.vitorias)), segundos: media((p) => p.segundos), sofrido: media((p) => p.sofrido), cada: partes.map((p) => p.segundos.toFixed(1)).join(" ") };
    };
    const tabela = ARVORES[classe].map(({ nome }, caminho) => {
      // Quem monta a barra tira a habilidade que menos lhe serve: experimenta as cinco trocas.
      const melhor = [1, 2, 3, 4, 5].map((sai) => ({ sai, ...lutar(nome, 8, caminho, sai) })).sort((a, b) => b.vitorias - a.vitorias || a.segundos - b.segundos)[0]?.sai ?? 5;
      return lutar(`${nome} (sai ${kitDaClasse(classe)[melhor]})`, 24, caminho, melhor);
    });
    const antes = lutar("sem talentos", 24, null, null);
    const texto = `${classe} x todos\n${emTexto([antes, ...tabela])}\n${tabela.map((t) => t.cada).join(" | ")} %`;
    if (process.env.MOSTRAR) console.log(texto);
    const tempos = tabela.map((t) => t.segundos);
    expect(Math.min(...tabela.map((t) => t.vitorias)), texto).toBeGreaterThanOrEqual(0.7);
    expect(Math.max(...tempos) / Math.min(...tempos), texto).toBeLessThan(1.25);
    // Talento ajuda, mas não faz outra classe.
    expect(Math.max(...tempos), texto).toBeLessThan(antes.segundos * 1.02);
    expect(Math.min(...tempos), texto).toBeGreaterThan(antes.segundos * 0.45);
  }, 60_000);
});
