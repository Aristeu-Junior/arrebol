import { type Browser, expect, type Page, test } from "@playwright/test";

export const SENHA = "um dragão na ponte";

/** Letras ao acaso: o banco dos testes é um só, e nome de personagem não repete. */
export const letras = (quantas: number) => Array.from({ length: quantas }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("");

export const bloco = async (page: Page) => (await page.getByTestId("bloco").innerText()).split(",").map(Number) as [number, number];
export const foto = (page: Page, nome: string) => page.screenshot({ path: `test-results/${nome}-${test.info().project.name}.png` });

/** Um navegador novo, sem nada guardado: outro aparelho. */
export async function aparelhoNovo(browser: Browser, endereco = "") {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } = test.info().project.use;
  const contexto = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL: endereco || baseURL });
  const page = await contexto.newPage();
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  return { page, erros, contexto };
}

/** Conta e personagem prontos, criados direto pelas rotas para o teste não perder tempo com formulários. */
export async function comPersonagem(browser: Browser, primeiroNome: string, endereco = "", classe = "guardiao") {
  const aparelho = await aparelhoNovo(browser, endereco);
  const usuario = `${primeiroNome.toLowerCase()}.${letras(8)}`;
  const nome = `${primeiroNome} ${letras(6)}`;
  const { request } = aparelho.contexto;
  expect((await request.post("/api/conta/criar", { data: { usuario, senha: SENHA } })).ok()).toBe(true);
  expect((await request.post("/api/personagens", { data: { nome, aparencia: {}, classe } })).ok()).toBe(true);
  await aparelho.page.goto("/");
  return { ...aparelho, usuario, nome };
}

export async function chegar(page: Page) {
  await page.getByRole("button", { name: /^Jogar com / }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

/** Joga como visitante: escolhe a classe e entra. */
export async function visitar(page: Page, classe = "Guardião") {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await page.getByRole("group", { name: "Classe" }).getByRole("button", { name: classe }).click();
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

/** Abre uma das opções de dentro do Menu. */
export async function noMenu(page: Page, opcao: string) {
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("group", { name: "Menu" }).getByRole("button", { name: opcao }).click();
}
