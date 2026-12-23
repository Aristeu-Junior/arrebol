import { expect, type Page, test } from "@playwright/test";
import { PNG } from "pngjs";
import { aparelhoNovo, bloco, foto } from "./ajuda.ts";

async function entrar(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

/** Anda até um bloco pelo teclado, um eixo de cada vez. */
async function andarAte(page: Page, x: number, y: number) {
  for (const [eixo, alvo, menos, mais] of [[1, y, "KeyW", "KeyS"], [0, x, "KeyA", "KeyD"]] as const) {
    const agora = (await bloco(page))[eixo];
    if (agora === alvo) continue;
    const tecla = agora > alvo ? menos : mais;
    await page.keyboard.down(tecla);
    await expect(async () => {
      const onde = (await bloco(page))[eixo];
      expect(agora > alvo ? onde <= alvo : onde >= alvo).toBe(true);
    }).toPass({ timeout: 12_000, intervals: [30] });
    await page.keyboard.up(tecla);
  }
}

const vida = async (page: Page) => Number(await page.getByTestId("vida").innerText());

test("bate no boneco de treino e gasta uma habilidade", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await entrar(page);
  await andarAte(page, 36, 32);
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
