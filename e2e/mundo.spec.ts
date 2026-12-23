import { expect, type Page, test } from "@playwright/test";

function vigiarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  page.on("console", (mensagem) => {
    if (mensagem.type() === "error") erros.push(mensagem.text());
  });
  return erros;
}

async function entrar(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

const bloco = async (page: Page) => (await page.getByTestId("bloco").innerText()).split(",").map(Number) as [number, number];
const foto = (page: Page, nome: string) => page.screenshot({ path: `test-results/${nome}-${test.info().project.name}.png` });

test("entra no vale e anda até a ponte pelo teclado", async ({ page }) => {
  const erros = vigiarErros(page);
  await entrar(page);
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

test("anda até onde se clica ou toca", async ({ page }) => {
  const erros = vigiarErros(page);
  await entrar(page);
  const [x0] = await bloco(page);
  const tela = page.viewportSize() ?? { width: 0, height: 0 };
  await page.mouse.click(tela.width * 0.2, tela.height * 0.55);
  await expect(async () => expect((await bloco(page))[0]).toBeLessThan(x0 - 1)).toPass({ timeout: 8000 });
  expect(erros).toEqual([]);
});

test("troca de roupa na hora e lembra depois de recarregar", async ({ page }) => {
  const erros = vigiarErros(page);
  await entrar(page);
  await page.getByRole("button", { name: "Aparência" }).click();
  await page.getByRole("button", { name: "Mago" }).click();
  await page.getByRole("button", { name: "Raça: próximo" }).click();
  await expect(page.getByRole("group", { name: "Raça" })).toContainText("Elfo");
  await page.waitForTimeout(900);
  await foto(page, "aparencia");

  await entrar(page);
  await page.getByRole("button", { name: "Aparência" }).click();
  await expect(page.getByRole("group", { name: "Arma" })).toContainText("Cajado");
  await expect(page.getByRole("group", { name: "Raça" })).toContainText("Elfo");
  expect(erros).toEqual([]);
});

test("mudar o tamanho da janela não tira o personagem do lugar", async ({ page }) => {
  const erros = vigiarErros(page);
  await entrar(page);
  const antes = await bloco(page);
  await page.setViewportSize({ width: 1000, height: 620 });
  await page.waitForTimeout(900);
  expect(await bloco(page)).toEqual(antes);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("button", { name: "Jogar sem conta" })).toBeEnabled();
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  expect(erros).toEqual([]);
});

test("os créditos dos artistas aparecem no jogo", async ({ page }) => {
  await entrar(page);
  await page.getByRole("button", { name: "Créditos" }).click();
  await expect(page.getByLabel("Créditos", { exact: true }).last()).toContainText("Eliza Wyatt");
});
