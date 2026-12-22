import { expect, test } from "@playwright/test";

test("abre a tela inicial e mostra que o servidor respondeu", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  page.on("console", (mensagem) => {
    if (mensagem.type() === "error") erros.push(mensagem.text());
  });

  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Servidor respondeu");
  await expect(page.locator(".placa-detalhe")).toContainText(/\d+ ms/);

  const canvas = page.locator("#jogo canvas");
  await expect(canvas).toBeVisible();
  const caixa = await canvas.boundingBox();
  const tela = page.viewportSize();
  expect(caixa?.width).toBeGreaterThanOrEqual(tela?.width ?? 0);
  expect(caixa?.height).toBeGreaterThanOrEqual(tela?.height ?? 0);

  await page.waitForTimeout(1500);
  await page.screenshot({ path: `test-results/tela-${test.info().project.name}.png` });
  expect(erros).toEqual([]);
});

test("a contagem muda quando outra pessoa entra e sai", async ({ page, browser }) => {
  await page.goto("/");
  const detalhe = page.locator(".placa-detalhe");
  await expect(detalhe).toContainText("Só você por aqui");

  const outra = await browser.newContext();
  const visita = await outra.newPage();
  await visita.goto("/");
  await expect(detalhe).toContainText("2 pessoas aqui agora");
  await outra.close();
  await expect(detalhe).toContainText("Só você por aqui");
});

test("continua inteira depois de mudar o tamanho da janela", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Servidor respondeu");

  for (const [width, height] of [[900, 500], [400, 800], [1600, 900]] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(700);
    const caixa = await page.locator("#jogo canvas").boundingBox();
    expect(caixa?.width).toBeGreaterThanOrEqual(width);
    expect(caixa?.height).toBeGreaterThanOrEqual(height);
  }
  expect(erros).toEqual([]);
});
