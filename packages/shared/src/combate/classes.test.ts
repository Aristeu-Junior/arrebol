import { describe, expect, it } from "vitest";
import {
  ATRIBUTOS, atributosDe, CLASSES, codificarFicha, danoDaRaca, distribuir, experienciaDoBicho, experienciaPara, type Ficha, fichaNova, FICHAS, ganharExperiencia, habilidade,
  HABILIDADES, lerFicha, limparFicha, NIVEL_DO_ESPACO, NIVEL_MAXIMO, numerosDe, pontosLivres, SEM_PONTOS, TRAJES, vestirClasse, APARENCIA_PADRAO,
} from "../index.ts";

const noNivel = (nivel: number, ficha = fichaNova("guardiao", "elfo")): Ficha => ({ ...ficha, nivel });

describe("classes", () => {
  it("cada uma tem golpe comum e cinco habilidades só dela", () => {
    const vistas = new Set<string>();
    for (const classe of CLASSES) {
      const { kit } = FICHAS[classe];
      expect(kit).toHaveLength(NIVEL_DO_ESPACO.length);
      for (const nome of kit) {
        expect(HABILIDADES[nome], nome).toBeDefined();
        expect(vistas.has(nome), `${nome} repetida`).toBe(false);
        vistas.add(nome);
      }
    }
  });

  it("todas começam com a mesma soma de atributos e se movem do jeito da arma que levam", () => {
    const somas = CLASSES.map((c) => ATRIBUTOS.reduce((t, a) => t + FICHAS[c].base[a], 0));
    expect(new Set(somas).size).toBe(1);
    const jeito = { arco: "disparo", cajado: "estocada", alaude: "estocada" } as Record<string, string>;
    for (const classe of CLASSES) {
      for (const nome of FICHAS[classe].kit) expect(habilidade(nome).animacao, `${classe} ${nome}`).toBe(jeito[TRAJES[classe].traje.arma] ?? "corte");
    }
  });

  it("a arma vem da classe, e o resto da roupa fica", () => {
    expect(vestirClasse({ ...APARENCIA_PADRAO, tronco: "malha" }, "cacador")).toMatchObject({ arma: "arco", escudo: "nada", tronco: "malha" });
  });
});

describe("atributos", () => {
  it("todo ponto muda para melhor pelo menos um número, em qualquer classe", () => {
    const menor = new Set(["recarga", "sofreFisico", "sofreElemento"]);
    for (const classe of CLASSES) {
      const antes = numerosDe(noNivel(2, fichaNova(classe, "elfo")));
      for (const atributo of ATRIBUTOS) {
        const depois = numerosDe({ ...noNivel(2, fichaNova(classe, "elfo")), pontos: { ...SEM_PONTOS, [atributo]: 1 } });
        const mudou = (Object.keys(antes) as (keyof typeof antes)[]).filter((k) => k !== "poder" && antes[k] !== depois[k]);
        expect(mudou.length, `${classe} ${atributo}`).toBeGreaterThan(0);
        for (const k of mudou) expect(menor.has(k) ? antes[k] > depois[k] : depois[k] > antes[k], `${classe} ${atributo} ${k}`).toBe(true);
        expect(depois.poder).toBeGreaterThan(antes.poder);
      }
    }
  });

  it("distribui só o que tem, e recusa pedido torto", () => {
    const ficha = noNivel(3);
    expect(pontosLivres(ficha)).toBe(6);
    const depois = distribuir(ficha, { forca: 4, vigor: 2 });
    expect(depois && pontosLivres(depois)).toBe(0);
    expect(depois && atributosDe(depois).forca).toBe(10);
    for (const torto of [null, "x", { forca: 7 }, { forca: -1, vigor: 1 }, { forca: 1.5 }, { sorte: 1 }, { __proto__: null, constructor: 1 }, { forca: Infinity }]) {
      expect(distribuir(ficha, torto)).toBeNull();
    }
  });
});

describe("raças", () => {
  it("cada uma muda algum número ou regra", () => {
    expect(numerosDe(fichaNova("mago", "anao")).vida).toBeGreaterThan(numerosDe(fichaNova("mago", "orc")).vida);
    expect(numerosDe(fichaNova("mago", "elfo")).critico).toBeGreaterThan(numerosDe(fichaNova("mago", "orc")).critico);
    expect(danoDaRaca("draconico", "fogo")).toBeGreaterThan(1);
    expect(danoDaRaca("draconico", "gelo")).toBe(1);
  });
});

describe("níveis", () => {
  it("sobe vários de uma vez, guarda a sobra e para no máximo", () => {
    const ficha = ganharExperiencia(noNivel(1), experienciaPara(1) + experienciaPara(2) + 7);
    expect(ficha).toMatchObject({ nivel: 3, experiencia: 7 });
    expect(ganharExperiencia(ficha, 1e9)).toMatchObject({ nivel: NIVEL_MAXIMO, experiencia: 0 });
  });

  it("inimigo mais forte ensina mais; muito mais fraco, quase nada", () => {
    expect(experienciaDoBicho("javali", 3, 1)).toBeGreaterThan(experienciaDoBicho("javali", 1, 1));
    expect(experienciaDoBicho("javali", 1, 8)).toBeLessThan(experienciaDoBicho("javali", 1, 1) / 5);
  });

  it("a ficha vai e volta pela rede, e lixo vira uma ficha válida", () => {
    const ficha: Ficha = { ...noNivel(4), experiencia: 33, pontos: { ...SEM_PONTOS, fe: 5, vigor: 2 } };
    expect(lerFicha(codificarFicha(ficha), ficha.classe, ficha.raca, ficha.nivel)).toEqual(ficha);
    expect(limparFicha({ classe: "rei", nivel: 99, experiencia: -4, pontos: { forca: "9" } }, "orc")).toEqual({ ...noNivel(10), raca: "orc" });
    // Pontos demais para o nível voltam todos.
    expect(limparFicha({ classe: "mago", nivel: 2, experiencia: 0, pontos: { saber: 50 } }, "orc").pontos).toEqual(SEM_PONTOS);
  });
});
