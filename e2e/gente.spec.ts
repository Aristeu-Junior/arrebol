import { expect, test } from "@playwright/test";
import { enquadrarMundo } from "../apps/client/src/cena/zoom.ts";
import { bloco, caminharAte, chegar, comPersonagem, foto, noMenu, servidorAlto } from "./ajuda.ts";

const ENDERECO = servidorAlto(2592);

test("fala com a Marta, aceita um objetivo, compra pão, e tudo fica guardado", async ({ browser }, { project }) => {
  test.setTimeout(90_000);
  const { page, erros, contexto } = await comPersonagem(browser, "Rui");
  const noCelular = project.name === "celular";
  const falarCom = async (quem: string) => {
    const chamado = page.getByRole("button", { name: `Falar com ${quem}` });
    await expect(chamado).toBeVisible();
    await (noCelular ? chamado.tap() : page.keyboard.press("KeyX"));
    const prosa = page.getByRole("region", { name: `Conversa com ${quem}` });
    await expect(prosa).toBeVisible();
    return prosa;
  };
  await chegar(page);
  const rumo = page.getByRole("region", { name: "Objetivo" });
  await expect(rumo).toContainText("Recém-chegado");
  await caminharAte(page, 33.5, 29.5);

  const marta = await falarCom("Marta");
  await marta.getByRole("button", { name: "Aqui estou" }).click();
  await expect(marta).toContainText("Recém-chegado: feito");
  await expect(page.getByTestId("ouro")).toHaveText("12");
  await marta.getByRole("button", { name: "Continuar" }).click();
  await foto(page, "gente-marta");
  await marta.getByRole("button", { name: "Eu faço" }).click();
  await expect(rumo).toContainText("Javalis na trilha");
  await expect(rumo).toContainText("0 de 4");

  await caminharAte(page, 39.8, 31.5);
  const tobias = await falarCom("Tobias");
  await foto(page, "gente-tobias");
  await tobias.getByRole("button", { name: /O que tem para vender/ }).click();
  await foto(page, "gente-loja");
  await tobias.getByRole("button", { name: /^Comprar Pão/ }).click();
  await expect(page.getByTestId("ouro")).toHaveText("6");
  await tobias.getByRole("button", { name: "Tchau" }).click();
  // Afastar-se fecha a conversa e some com o chamado.
  await caminharAte(page, 34.5, 32.5);
  await expect(page.getByRole("button", { name: "Falar com Tobias" })).toHaveCount(0);

  await page.getByRole("button", { name: "Mochila", exact: true }).click();
  const mochila = page.getByRole("complementary", { name: "Mochila" });
  await mochila.getByRole("tab", { name: "Itens" }).click();
  await expect(mochila).toContainText("Pão de casca grossa × 1");
  await foto(page, "gente-mochila");
  await mochila.getByRole("button", { name: "Usar Pão de casca grossa" }).click();
  await expect(page.getByRole("log")).toContainText("vida cheia");
  await expect(mochila).toContainText("Pão de casca grossa × 1");
  await mochila.getByRole("button", { name: "Fechar" }).click();

  await noMenu(page, "Sair");
  await page.reload();
  await chegar(page);
  await expect(page.getByTestId("ouro")).toHaveText("6");
  await expect(page.getByRole("region", { name: "Objetivo" })).toContainText("Javalis na trilha");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("vende à Amina o que achou", async ({ browser }, { project }) => {
  test.setTimeout(90_000);
  const { page, erros, contexto } = await comPersonagem(browser, "Isa", ENDERECO);
  const noCelular = project.name === "celular";
  await chegar(page);
  await expect(page.getByTestId("ouro")).toHaveText("30");
  await caminharAte(page, 20.6, 31.5);
  const chamado = page.getByRole("button", { name: "Falar com Amina" });
  await (noCelular ? chamado.tap() : chamado.click());
  const amina = page.getByRole("region", { name: "Conversa com Amina" });
  await amina.getByRole("button", { name: /Quero vender umas coisas/ }).click();
  await amina.getByRole("button", { name: /^Vender tudo Presa/ }).click();
  await expect(amina).toContainText("nada que interesse");
  await expect(page.getByTestId("ouro")).toHaveText("39");
  await foto(page, "gente-amina");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("fala com a ferreira e amola a arma", async ({ browser }, { project }) => {
  test.setTimeout(90_000);
  const { page, erros, contexto } = await comPersonagem(browser, "Leo", ENDERECO);
  const noCelular = project.name === "celular";
  await chegar(page);
  // No celular o toque de longe faz andar até a Ingrid; no computador, só abre conversa ao alcance da voz.
  await caminharAte(page, ...(noCelular ? ([42, 37.5] as const) : ([45.5, 39.5] as const)));
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const densidade = await page.evaluate(() => devicePixelRatio);
  const { zoom } = enquadrarMundo(width, height, densidade);
  const [x, y] = await bloco(page);
  const em = { x: width / 2 + (45.7 - x - 0.5) * 32 * zoom, y: height / 2 + ((38.5 - y - 0.5) * 32 + 20 - 26) * zoom };
  await (noCelular ? page.touchscreen.tap(em.x, em.y) : page.mouse.click(em.x, em.y));
  const ingrid = page.getByRole("region", { name: "Conversa com Ingrid" });
  await expect(ingrid).toBeVisible();
  await ingrid.getByRole("button", { name: /^Amolar a arma/ }).click();
  await expect(page.getByTestId("ouro")).toHaveText("5");
  await foto(page, "gente-ingrid");
  expect(erros).toEqual([]);
  await contexto.close();
});
