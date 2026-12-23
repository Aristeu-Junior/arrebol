import { expect, type Page, test } from "@playwright/test";
import { PNG } from "pngjs";
import { aparelhoNovo, bloco, foto } from "./ajuda.ts";

async function entrar(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

const vida = async (page: Page) => Number(await page.getByTestId("vida").innerText());

/** Vai clicando na direção de um bloco distante; o jogo acha o caminho. */
async function viajar(page: Page, x: number, y: number, chegar: (onde: [number, number]) => boolean | Promise<boolean>) {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  for (let vez = 0; vez < 60; vez++) {
    const onde = await bloco(page);
    if (await chegar(onde)) return onde;
    const [dx, dy] = [x - onde[0], y - onde[1]];
    const passo = Math.min(1, 4 / Math.max(Math.abs(dx), Math.abs(dy), 1));
    await page.mouse.click(width / 2 + dx * passo * width * 0.09, height * 0.48 + dy * passo * height * 0.055);
    await page.waitForTimeout(650);
  }
  throw new Error(`Não cheguei a ${x}, ${y}; parei em ${await bloco(page)}.`);
}

const pertoDe = (x: number, y: number) => ([bx, by]: [number, number]) => Math.abs(bx - x) <= 1 && Math.abs(by - y) <= 1;

test("bate no boneco de treino e gasta uma habilidade", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await entrar(page);
  await viajar(page, 35, 32, pertoDe(35, 32));
  await foto(page, "luta-antes");
  await page.keyboard.down("KeyJ");
  await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
  await page.waitForTimeout(900);
  await foto(page, "luta-boneco");
  await page.keyboard.up("KeyJ");
  await page.waitForTimeout(500);
  await page.keyboard.press("KeyE");
  await expect(page.locator('.casa[data-qual="2"]')).toHaveAttribute("data-pronta", "false");
  await page.waitForTimeout(250);
  await foto(page, "luta-redemoinho");
  await page.keyboard.press("Space");
  await expect(page.locator('.casa[data-qual="4"]')).toBeVisible();
  await expect(async () => expect(Number(await page.getByRole("meter", { name: "Fôlego" }).getAttribute("aria-valuenow"))).toBeLessThan(80)).toPass({ timeout: 2000, intervals: [20] });
  expect(erros).toEqual([]);
  await contexto.close();
});

/** Quantos pixels da tela têm a cor do perigo, que não existe em mais nada do cenário. */
async function pixelsDePerigo(page: Page): Promise<number> {
  const { data } = PNG.sync.read(await page.screenshot());
  let quantos = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0] = [data[i], data[i + 1], data[i + 2]];
    if (r > 215 && g < 90 && b > 55 && b < 130 && b > g + 15) quantos += 1;
  }
  return quantos;
}

test("apanha do javali, cai e acorda na praça", async ({ browser }) => {
  test.setTimeout(150_000);
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await entrar(page);
  expect(await pixelsDePerigo(page)).toBeLessThan(20);
  await viajar(page, 68, 34, async () => (await vida(page)) < 100);
  await expect(async () => expect(await pixelsDePerigo(page)).toBeGreaterThan(150)).toPass({ timeout: 20_000, intervals: [20] });
  await foto(page, "luta-aviso");
  // Uma tecla de andar larga qualquer alvo: daqui em diante, parado e sem reagir.
  await page.keyboard.press("KeyD", { delay: 60 });
  await expect(page.getByText("Você caiu")).toBeVisible({ timeout: 60_000 });
  await foto(page, "luta-caido");
  await expect(page.getByText("Você caiu")).toBeHidden({ timeout: 12_000 });
  await expect(page.getByTestId("vida")).toHaveText("100");
  await expect(page.locator(".onde strong")).toHaveText("Vila de Pouso Alto");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("um clique ou toque no inimigo faz correr até ele e bater sozinho", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await entrar(page);
  await viajar(page, 34, 33, pertoDe(34, 33));
  // O último clique ainda pode estar levando o personagem; a conta do ponto só vale com ele parado.
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const lado = test.info().project.name === "celular" ? 49.3 : 64;
  const [x, y] = await bloco(page);
  const ponto = [width / 2 + (35.6 - x - 0.5) * lado, height / 2 + (31.6 - y - 0.5) * lado - lado * 0.65] as const;
  if (test.info().project.name === "celular") await page.touchscreen.tap(...ponto);
  else await page.mouse.click(...ponto);
  await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
  await page.waitForTimeout(2500);
  // Continua batendo sem outro clique: o contador do boneco e o painel seguem na tela.
  await expect(page.getByLabel("Alvo")).toBeVisible();
  // E as habilidades saem no meio do ataque automático.
  for (const [tecla, qual] of [["KeyE", 2], ["KeyR", 3]] as const) {
    await page.keyboard.press(tecla);
    await expect(page.locator(`.casa[data-qual="${qual}"]`)).toHaveAttribute("data-pronta", "false", { timeout: 1500 });
  }
  await foto(page, "luta-clique");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("os botões da tela usam as habilidades sem fazer o personagem andar", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await entrar(page);
  const antes = await bloco(page);
  const redemoinho = page.getByRole("button", { name: "Redemoinho" });
  if (test.info().project.name === "celular") await redemoinho.tap();
  else await redemoinho.click();
  await expect(redemoinho).toHaveAttribute("data-pronta", "false");
  await page.waitForTimeout(600);
  expect(await bloco(page)).toEqual(antes);
  // Escrevendo na conversa, as letras das habilidades são só letras.
  await page.getByRole("button", { name: "Conversar" }).click();
  await page.keyboard.type("quero remar");
  await expect(page.getByLabel("Sua fala")).toHaveValue("quero remar");
  await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("data-pronta", "true");
  expect(erros).toEqual([]);
  await contexto.close();
});
