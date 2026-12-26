import { expect, type Page, test } from "@playwright/test";
import { atePerto, chegar, comPersonagem, foto, servidorAlto } from "./ajuda.ts";

const ENDERECO = servidorAlto(2598);

const floco = (page: Page) => page.getByRole("region", { name: "Árvore de habilidades" });

/** Escolhe um nó do floco e segura o botão até aprender. */
async function aprender(page: Page, no: number) {
  const nos = floco(page).locator(".no");
  await nos.nth(no).click({ force: true });
  const caixa = await floco(page).getByRole("button", { name: "Segure para aprender" }).boundingBox();
  if (!caixa) throw new Error("sem botão de aprender");
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await expect(nos.nth(no)).toHaveAttribute("data-estado", "feito", { timeout: 6000 });
  await page.mouse.up();
}

test("dois Caçadores de pontas diferentes, do floco à luta", async ({ browser }) => {
  test.setTimeout(150_000);
  for (const [ponta, nova, quem] of [[0, "Flecha-serpente", "Veneno"], [18, "Flecha rubra", "Sede"]] as const) {
    const { page, erros, contexto } = await comPersonagem(browser, quem, ENDERECO, "cacador");
    await chegar(page);
    const habilidades = page.getByRole("button", { name: "Habilidades", exact: true });
    await expect(habilidades).toContainText("27");
    // Com número em Personagem e em Habilidades, os menus continuam numa linha só.
    const alturas = await page.getByRole("navigation", { name: "Menus" }).getByRole("button").evaluateAll((botoes) => botoes.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(alturas).size).toBe(1);
    await habilidades.click();
    await expect(floco(page).locator(".no")).toHaveCount(55);
    // Longe do que se sabe, nem aparece o botão.
    await floco(page).locator(".no").nth(ponta + 3).click({ force: true });
    await expect(floco(page).getByText("Aprenda antes um nó ligado a este.")).toBeVisible();
    // Largar no meio do caminho não gasta nada.
    await floco(page).locator(".no").nth(ponta).click({ force: true });
    await floco(page).getByRole("button", { name: "Segure para aprender" }).click({ delay: 300 });
    await expect(floco(page).getByTestId("centelhas")).toHaveText("27");
    await aprender(page, ponta);
    await aprender(page, ponta + 1);
    await foto(page, `arvore-${quem.toLowerCase()}`);
    await aprender(page, ponta + 2);
    // A habilidade nova sai da árvore e se mostra no mundo.
    await expect(page.locator(".mostra")).toContainText(nova);
    // No celular não há tecla para dizer, e a frase tem de terminar assim mesmo.
    await expect(page.locator(".mostra .quieto")).toHaveText(test.info().project.name === "celular" ? "Já está num botão." : /^Já está num botão: \d$/, { useInnerText: true });
    await page.waitForTimeout(700);
    await foto(page, `mostra-${quem.toLowerCase()}`);
    await page.locator(".mostra").getByRole("button", { name: "Continuar" }).click();
    await expect(floco(page).getByTestId("centelhas")).toHaveText("22");
    // Ela já entrou num botão vago; dá para trazê-la para o primeiro.
    await floco(page).getByRole("button", { name: "Barra de ação" }).click();
    const painel = page.getByRole("complementary", { name: "Barra de ação" });
    await painel.getByRole("button", { name: /^Botão 1:/ }).click();
    await painel.getByRole("button", { name: `Usar ${nova} no botão 1` }).click();
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
    await foto(page, `botoes-${quem.toLowerCase()}`);
    await painel.getByRole("button", { name: "Fechar" }).click();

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
      // Sair e voltar mantém tudo.
      await page.waitForTimeout(500);
      await page.reload();
      await chegar(page);
      await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
      await page.getByRole("button", { name: "Habilidades", exact: true }).click();
      await expect(floco(page).locator('.no[data-estado="feito"]')).toHaveCount(3);
    }
    expect(erros).toEqual([]);
    await contexto.close();
  }
});
