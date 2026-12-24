import { describe, expect, it } from "vitest";
import { quebrar } from "./letras.ts";

const porLetra = (t: string) => t.length;

describe("quebrar", () => {
  it("quebra entre palavras e só parte a palavra que não cabe sozinha", () => {
    expect(quebrar("bom dia vizinho", 8, porLetra)).toEqual(["bom dia", "vizinho"]);
    expect(quebrar("ah kkkkkkkkkkkk fim", 5, porLetra)).toEqual(["ah", "kkkkk", "kkkkk", "kk", "fim"]);
    expect(quebrar("oi", 8, porLetra)).toEqual(["oi"]);
  });
});
