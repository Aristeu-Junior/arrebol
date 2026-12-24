import { expect, test } from "@playwright/test";
import { atePerto, chegar, comPersonagem, foto, noMenu } from "./ajuda.ts";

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
  await atePerto(page, 35, 32);
  await atePerto(page, 33, 30);
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(450);
  await page.keyboard.up("KeyW");

  const marta = await falarCom("Marta");
  await marta.getByRole("button", { name: "Aqui estou" }).click();
  await expect(marta).toContainText("Recém-chegado: feito");
  await expect(page.getByTestId("ouro")).toHaveText("12");
  await marta.getByRole("button", { name: "Continuar" }).click();
  await foto(page, "gente-marta");
  await marta.getByRole("button", { name: "Eu faço" }).click();
  await expect(rumo).toContainText("Javalis na trilha");
  await expect(rumo).toContainText("0 de 4");

  await atePerto(page, 36, 31);
  await atePerto(page, 40, 31);
  const tobias = await falarCom("Tobias");
  await foto(page, "gente-tobias");
  await tobias.getByRole("button", { name: /^Comprar Pão/ }).click();
  await expect(page.getByTestId("ouro")).toHaveText("6");
  await tobias.getByRole("button", { name: "Tchau" }).click();
  // Afastar-se fecha a conversa e some com o chamado.
  await atePerto(page, 34, 32);
  await expect(page.getByRole("button", { name: "Falar com Tobias" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Mochila, 6 de ouro/ }).click();
  const mochila = page.getByRole("complementary", { name: "Mochila" });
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
