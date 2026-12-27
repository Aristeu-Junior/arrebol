import { expect, test } from "@playwright/test";
import { atePerto, chegar, comPersonagem, foto, servidorAlto } from "./ajuda.ts";

const ENDERECO = servidorAlto(2594);

test("o Goblin joga a bomba, e o Elfo some", async ({ browser }, { project }) => {
  test.setTimeout(90_000);
  const usar = (page: import("@playwright/test").Page) =>
    project.name === "celular" ? page.locator('.casa[data-qual="11"]').tap() : page.keyboard.press("KeyF");

  const goblin = await comPersonagem(browser, "Zurk", ENDERECO, "cacador", "goblin");
  await chegar(goblin.page);
  await goblin.page.getByRole("button", { name: "Personagem", exact: true }).click();
  const ficha = goblin.page.getByRole("complementary", { name: "Personagem" });
  await expect(ficha).toContainText("Faro de ouro");
  await expect(ficha).toContainText("Tem 8% menos vida");
  await expect(ficha).toContainText("Bomba");
  await foto(goblin.page, "raca-ficha");
  await ficha.getByRole("button", { name: "Fechar" }).click();
  await atePerto(goblin.page, 35, 32);
  // Todos os botões da luta cabem na tela, sem um cobrir o outro.
  const caixas = await goblin.page.locator(".casa:visible").evaluateAll((casas) => casas.map((c) => c.getBoundingClientRect().toJSON() as DOMRect));
  // No celular fica uma fileira por vez.
  expect(caixas).toHaveLength(project.name === "celular" ? 10 : 15);
  const { width } = goblin.page.viewportSize() ?? { width: 0 };
  caixas.forEach((a, i) => {
    expect(a.left).toBeGreaterThanOrEqual(0);
    expect(a.right).toBeLessThanOrEqual(width);
    for (const b of caixas.slice(i + 1)) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
  });
  await goblin.page.keyboard.down("KeyJ");
  await expect(goblin.page.getByLabel("Alvo")).toContainText("Boneco de treino");
  await goblin.page.keyboard.up("KeyJ");
  await goblin.page.waitForTimeout(700);
  await usar(goblin.page);
  await expect(goblin.page.locator('.casa[data-qual="11"]')).toHaveAttribute("data-pronta", "false", { timeout: 2500 });
  await goblin.page.waitForTimeout(650);
  await foto(goblin.page, "raca-bomba");
  expect(goblin.erros).toEqual([]);
  await goblin.contexto.close();

  const elfo = await comPersonagem(browser, "Liriel", ENDERECO, "cacador", "elfo");
  await chegar(elfo.page);
  await usar(elfo.page);
  await expect(elfo.page.getByLabel("Efeitos em você")).toContainText("Sumido");
  await foto(elfo.page, "raca-sumido");
  expect(elfo.erros).toEqual([]);
  await elfo.contexto.close();
});
