import { expect, type Page, test } from "@playwright/test";
import { bloco, foto, noMenu, visitar } from "./ajuda.ts";

function vigiarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  page.on("console", (mensagem) => {
    if (mensagem.type() === "error") erros.push(mensagem.text());
  });
  return erros;
}

test("entra no vale e anda até a ponte pelo teclado", async ({ page }) => {
  const erros = vigiarErros(page);
  await visitar(page);
  await expect(page.locator(".letreiro")).toHaveText("Vila de Pouso Alto");
  await page.waitForTimeout(500);
  await foto(page, "vila");

  const [x0, y0] = await bloco(page);
  await page.keyboard.down("KeyD");
  await expect(async () => expect((await bloco(page))[0]).toBeGreaterThan(x0 + 3)).toPass({ timeout: 8000 });
  await page.keyboard.up("KeyD");
  const [x1, y1] = await bloco(page);
  expect(Math.abs(y1 - y0)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(400);
  expect((await bloco(page))[0]).toBeLessThanOrEqual(x1 + 1);
  expect(erros).toEqual([]);
});

test("anda até onde se toca", async ({ page }) => {
  test.skip(test.info().project.name !== "celular", "Só o toque no celular faz andar.");
  const erros = vigiarErros(page);
  await visitar(page);
  const [x0] = await bloco(page);
  const tela = page.viewportSize() ?? { width: 0, height: 0 };
  await page.touchscreen.tap(tela.width * 0.2, tela.height * 0.55);
  await expect(async () => expect((await bloco(page))[0]).toBeLessThan(x0 - 1)).toPass({ timeout: 8000 });
  expect(erros).toEqual([]);
});

test("o clique do mouse não faz andar", async ({ page }) => {
  test.skip(test.info().project.name !== "computador", "No celular se anda pelo toque.");
  const erros = vigiarErros(page);
  // Mago atira de onde está; golpes corpo a corpo avançam um passo ao cortar.
  await visitar(page, "Mago");
  const antes = await bloco(page);
  const tela = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.move(tela.width * 0.2, tela.height * 0.55);
  await page.mouse.down();
  await page.waitForTimeout(1000);
  await page.mouse.up();
  await page.waitForTimeout(600);
  expect(await bloco(page)).toEqual(antes);
  expect(erros).toEqual([]);
});

test("troca de classe e de roupa na hora e lembra depois de recarregar", async ({ page }) => {
  const erros = vigiarErros(page);
  await visitar(page);
  await page.getByRole("button", { name: "Personagem", exact: true }).click();
  await page.getByRole("button", { name: "Experimentar outra classe" }).click();
  await page.getByRole("group", { name: "Classe" }).getByRole("button", { name: "Mago" }).click();
  await expect(page.locator(".ficha-topo strong")).toHaveText("Mago");
  await expect(page.getByRole("button", { name: "Lança de gelo" })).toBeVisible();
  await noMenu(page, "Aparência");
  await page.getByRole("button", { name: "Raça: próximo" }).click();
  await expect(page.getByRole("group", { name: "Raça" })).toContainText("Elfo");
  await expect(page.getByText("Olhar aguçado")).toBeVisible();
  await page.waitForTimeout(900);
  await foto(page, "aparencia");

  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await expect(page.getByRole("group", { name: "Classe" }).getByRole("button", { name: "Mago" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("group", { name: "Raça" })).toContainText("Elfo");
  await page.waitForTimeout(600);
  await foto(page, "visitante");
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await page.getByRole("button", { name: "Personagem", exact: true }).click();
  await expect(page.locator(".ficha-topo")).toContainText("Elfo · Nível 1");
  expect(erros).toEqual([]);
});

test("o mapa mostra onde a pessoa está e o nível dos bichos", async ({ page }) => {
  const erros = vigiarErros(page);
  await visitar(page);
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  const mapa = page.getByLabel("Mapa", { exact: true }).last();
  await expect(mapa.getByRole("img")).toHaveAccessibleName("Você está em Vila de Pouso Alto");
  await expect(mapa.locator('span[data-aqui="true"]')).toHaveText("Vila de Pouso Alto");
  // Tocar numa região conta quem mora lá.
  await mapa.getByRole("button", { name: /Cemitério das Velas/ }).click();
  await expect(mapa.getByRole("region", { name: "Cemitério das Velas" })).toContainText(/Esqueleto, níveis \d+ a \d+/);
  await expect(mapa).toContainText(/níveis \d+ a \d+/);
  await page.waitForTimeout(900);
  await foto(page, "mapa");
  expect(erros).toEqual([]);
});

test("mudar o tamanho da janela não tira o personagem do lugar", async ({ page }) => {
  const erros = vigiarErros(page);
  await visitar(page);
  const antes = await bloco(page);
  await page.setViewportSize({ width: 1000, height: 620 });
  await page.waitForTimeout(900);
  expect(await bloco(page)).toEqual(antes);
  await noMenu(page, "Sair");
  await expect(page.getByRole("button", { name: "Jogar sem conta" })).toBeEnabled();
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  expect(erros).toEqual([]);
});

test("os créditos dos artistas aparecem no jogo", async ({ page }) => {
  await visitar(page);
  await noMenu(page, "Créditos");
  await expect(page.getByLabel("Créditos", { exact: true }).last()).toContainText("Eliza Wyatt");
});
