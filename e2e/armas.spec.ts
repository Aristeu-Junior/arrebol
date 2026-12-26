import { expect, test } from "@playwright/test";
import { aparelhoNovo, foto, noMenu, visitar } from "./ajuda.ts";

test("cada um escolhe a arma da sua classe, e pode trocar dentro do vale", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await page.getByRole("group", { name: "Classe" }).getByRole("button", { name: "Lâmina" }).click();
  const armas = page.getByRole("group", { name: "Arma" });
  await expect(armas.getByRole("button")).toHaveText(["Cimitarra", "Katana", "Foice"]);
  await armas.getByRole("button", { name: "Foice" }).click();
  await expect(armas.getByRole("button", { name: "Foice" })).toHaveAttribute("aria-pressed", "true");
  await armas.scrollIntoViewIfNeeded();
  await foto(page, "armas-escolha");
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");

  await noMenu(page, "Aparência");
  const dentro = page.getByRole("complementary", { name: "Aparência" }).getByRole("group", { name: "Arma" });
  await expect(dentro.getByRole("button", { name: "Foice" })).toHaveAttribute("aria-pressed", "true");
  await dentro.getByRole("button", { name: "Katana" }).click();
  await expect(dentro.getByRole("button", { name: "Katana" })).toHaveAttribute("aria-pressed", "true");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("a vila aparece com a feira, a praça e a ferraria", async ({ page }) => {
  await visitar(page, "Bardo");
  await page.waitForTimeout(1200);
  await foto(page, "vila");
});
