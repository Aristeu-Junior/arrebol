import { expect, type Page, test } from "@playwright/test";
import { BICHOS } from "@arrebol/shared";
import { aparelhoNovo, caminharAte, foto, visitar } from "./ajuda.ts";

const PREPARO = new Map<string, number>(BICHOS.javali.ataques.map((a) => [a.nome, a.preparo * 1000]));

const apertar = (page: Page) => (test.info().project.name === "celular" ? page.locator('.casa[data-qual="14"]').tap() : page.keyboard.press("KeyU"));
const folego = async (page: Page) => Number(await page.getByRole("meter", { name: "Fôlego" }).getAttribute("aria-valuenow"));

test("aparar gasta fôlego e o botão descansa antes de voltar", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  const botao = page.locator('.casa[data-qual="14"]');
  await expect(botao).toHaveAttribute("data-pronta", "true");
  await apertar(page);
  await expect(botao).toHaveAttribute("data-pronta", "false");
  await page.waitForTimeout(80);
  await foto(page, "aparar-erguido");
  expect(await folego(page)).toBeLessThan(95);
  await expect(botao).toHaveAttribute("data-pronta", "true", { timeout: 3000 });
  expect(erros).toEqual([]);
  await contexto.close();
});

test("apara o golpe do javali no instante certo", async ({ browser }) => {
  test.setTimeout(120_000);
  const { page, erros, contexto } = await aparelhoNovo(browser);
  let aparou = 0;
  // A luta é desenhada numa tela só; o que o servidor diz passa pela conexão, e é dali que o teste lê.
  page.on("websocket", (conexao) =>
    conexao.on("framereceived", ({ payload }) => {
      const texto = payload.toString("latin1");
      if (texto.includes("aparou")) aparou += 1;
      const golpe = [...PREPARO.keys()].find((nome) => texto.includes("aviso") && texto.includes(nome));
      if (golpe && aparou === 0) setTimeout(() => void apertar(page).catch(() => undefined), (PREPARO.get(golpe) ?? 0) - 130);
    }),
  );
  await visitar(page);
  await caminharAte(page, 66, 34);
  await expect.poll(() => aparou, { timeout: 60_000, intervals: [20] }).toBeGreaterThan(0);
  await foto(page, "aparar-aparou");
  expect(erros).toEqual([]);
  await contexto.close();
});
