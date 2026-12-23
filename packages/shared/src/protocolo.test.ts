import { describe, expect, it } from "vitest";
import { protocoloCompativel, VERSAO_DO_PROTOCOLO } from "./index.ts";

describe("protocoloCompativel", () => {
  it("aceita a versão atual", () => {
    expect(protocoloCompativel({ protocolo: VERSAO_DO_PROTOCOLO })).toBe(true);
  });

  it.each([
    ["versão antiga", { protocolo: VERSAO_DO_PROTOCOLO - 1 }],
    ["número em texto", { protocolo: String(VERSAO_DO_PROTOCOLO) }],
    ["objeto vazio", {}],
    ["nulo", null],
    ["indefinido", undefined],
    ["texto", "1"],
  ])("recusa %s", (_nome, valor) => {
    expect(protocoloCompativel(valor)).toBe(false);
  });
});
