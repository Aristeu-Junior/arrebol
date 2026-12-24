import { expect, type Page, test } from "@playwright/test";
import { atePerto, chegar, comPersonagem, foto, servidorAlto } from "./ajuda.ts";

const ENDERECO = servidorAlto(2598);

const painel = (page: Page) => page.getByRole("complementary", { name: "Habilidades" });

test("dois Caçadores de caminhos diferentes, da escolha à luta", async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [caminho, nova, quem] of [["Flecha venenosa", "Flecha-serpente", "Veneno"], ["Flecha sedenta", "Flecha rubra", "Sede"]] as const) {
    const { page, erros, contexto } = await comPersonagem(browser, quem, ENDERECO, "cacador");
    await chegar(page);
    const habilidades = page.getByRole("button", { name: "Habilidades", exact: true });
    await expect(habilidades).toContainText("9");
    // Com número na Ficha e nas Habilidades, os menus continuam numa linha só.
    const alturas = await page.getByRole("navigation", { name: "Menus" }).getByRole("button").evaluateAll((botoes) => botoes.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(alturas).size).toBe(1);
    await habilidades.click();
    await painel(page).getByRole("tab", { name: caminho }).click();
    for (let i = 1; i <= 5; i++) {
      await painel(page).getByRole("button", { name: /^Aprender/ }).click();
      await expect(painel(page).locator('.talentos li[data-estado="feito"]')).toHaveCount(i);
    }
    await expect(painel(page).getByText("4 talentos para usar")).toBeVisible();
    await foto(page, `arvore-${quem.toLowerCase()}`);
    await painel(page).getByRole("button", { name: `Pôr ${nova} num botão` }).click();
    await painel(page).getByRole("button", { name: /^Botão 1/ }).click();
    await painel(page).getByRole("button", { name: `Usar ${nova} no botão 1` }).click();
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
    await foto(page, `botoes-${quem.toLowerCase()}`);
    await painel(page).getByRole("button", { name: "Fechar" }).click();

    await atePerto(page, 35, 32);
    await page.keyboard.down("KeyJ");
    await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
    await page.waitForTimeout(1500);
    await page.keyboard.press("Digit1");
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("data-pronta", "false", { timeout: 2500 });
    await page.waitForTimeout(150);
    await foto(page, `cacador-${quem.toLowerCase()}`);
    await page.keyboard.up("KeyJ");

    if (quem === "Sede") {
      // Sair e voltar mantém tudo; na vila, dá para recomeçar.
      await page.waitForTimeout(500);
      await page.reload();
      await chegar(page);
      await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
      await page.getByRole("button", { name: "Habilidades", exact: true }).click();
      await painel(page).getByRole("tab", { name: /^Árvore/ }).click();
      await painel(page).getByRole("button", { name: /Refazer a árvore/ }).click();
      await expect(painel(page).getByText("9 talentos para usar")).toBeVisible();
      await expect(page.locator('.casa[data-qual="1"]')).not.toHaveAttribute("aria-label", nova);
    }
    expect(erros).toEqual([]);
    await contexto.close();
  }
});
