import { expect, type Page, test } from "@playwright/test";
import { aparelhoNovo, bloco, caminharAte, chegar, comPersonagem, foto, letras, noMenu, SENHA } from "./ajuda.ts";

async function abrirConta(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar ou criar conta" }).click();
}
const senha = (page: Page) => page.locator("input[name=password]");

test("cria conta e personagem, joga, e em outro aparelho está tudo no lugar", async ({ browser }) => {
  test.setTimeout(60_000);
  const usuario = `tela.${letras(8)}`;
  const nome = `Zé ${letras(6)}`;
  const { page, erros, contexto } = await aparelhoNovo(browser);

  await abrirConta(page);
  await page.getByRole("button", { name: "Conta nova" }).click();
  await page.getByLabel("Usuário").fill(usuario);
  await senha(page).fill("12345678");
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("fácil de adivinhar");
  await senha(page).fill(SENHA);
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.locator(".codigo")).toHaveText(/^.{5}-.{5}-.{5}-.{5}$/);
  await page.getByRole("button", { name: "Já guardei" }).click();

  await page.getByRole("button", { name: "Mago" }).click();
  await page.getByRole("textbox", { name: "Nome" }).fill("Visitante");
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("reservado");
  await page.waitForTimeout(500);
  await foto(page, "criar-personagem");
  await page.getByRole("textbox", { name: "Nome" }).fill(nome);
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await expect(page.getByRole("button", { name: `Jogar com ${nome}` }).last()).toBeVisible();
  await page.waitForTimeout(500);
  await foto(page, "personagens");
  await page.getByRole("dialog").getByRole("button", { name: `Jogar com ${nome}` }).click();

  await expect(page.getByTestId("bloco")).toBeVisible();
  // Todos nascem espalhados pela praça: esta linha é a rua, sem carroça nem barraca no caminho.
  await caminharAte(page, 31, 33.3);
  const [x0] = await bloco(page);
  await page.keyboard.down("KeyA");
  await expect(async () => expect((await bloco(page))[0]).toBeLessThan(x0 - 4)).toPass({ timeout: 8000 });
  await page.keyboard.up("KeyA");
  await noMenu(page, "Aparência");
  // Raça e arma são de nascença; roupa e corpo mudam quando quiser.
  await expect(page.getByRole("group", { name: "Raça" })).toHaveCount(0);
  await page.getByRole("button", { name: "Corpo: próximo" }).click();
  const corpo = await page.getByRole("group", { name: "Corpo", exact: true }).locator(".escolha-valor").innerText();
  await page.waitForTimeout(700);
  const onde = await bloco(page);
  expect(erros).toEqual([]);
  // Fecha o navegador de uma vez, sem clicar em Sair.
  await page.close({ runBeforeUnload: true });
  await contexto.close();

  const celular = await aparelhoNovo(browser);
  await abrirConta(celular.page);
  await celular.page.getByLabel("Usuário").fill(usuario);
  await senha(celular.page).fill(SENHA);
  await celular.page.getByRole("button", { name: "Entrar", exact: true }).click();
  await celular.page.getByRole("button", { name: `Jogar com ${nome}` }).click();
  await expect(celular.page.getByTestId("bloco")).toHaveText(`${onde[0]}, ${onde[1]}`);
  await noMenu(celular.page, "Aparência");
  await expect(celular.page.getByRole("group", { name: "Corpo", exact: true })).toContainText(corpo);
  await celular.page.getByRole("button", { name: "Personagem", exact: true }).click();
  await expect(celular.page.getByLabel("Personagem", { exact: true }).last()).toContainText("Mago");
  expect(celular.erros).toEqual([]);
  await celular.contexto.close();
});

test("quem esquece a senha volta com o código de resgate", async ({ browser }) => {
  const usuario = `resgate.${letras(8)}`;
  const { page, contexto } = await aparelhoNovo(browser);
  const { codigo } = await (await contexto.request.post("/api/conta/criar", { data: { usuario, senha: SENHA } })).json();
  await contexto.clearCookies();
  await abrirConta(page);
  await page.getByRole("button", { name: "Esqueci a senha" }).click();
  await page.getByLabel("Usuário").fill(usuario);
  await page.getByLabel("Código de resgate").fill(codigo.toLowerCase());
  await senha(page).fill("outra frase bem boa");
  await page.getByRole("button", { name: "Trocar e entrar" }).click();
  await expect(page.locator(".codigo")).not.toHaveText(codigo);
  await contexto.close();
});

test("a sessão continua depois de recarregar, e sair da conta fecha a porta", async ({ browser }) => {
  const { page, nome, contexto } = await comPersonagem(browser, "Bia");
  await page.reload();
  await expect(page.getByRole("button", { name: `Jogar com ${nome}` })).toBeVisible();
  await page.getByRole("button", { name: "Personagens" }).click();
  await page.getByRole("button", { name: `Apagar ${nome}` }).click();
  await page.getByLabel(`Digite ${nome}`).fill("outro nome");
  await page.getByRole("button", { name: "Apagar de vez" }).click();
  await expect(page.getByRole("alert")).toContainText("não é o deste personagem");
  await page.getByLabel(`Digite ${nome}`).fill(nome);
  await page.getByRole("button", { name: "Apagar de vez" }).click();
  await expect(page.getByRole("button", { name: /restam 4 vagas/ })).toBeVisible();
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page.getByRole("button", { name: "Entrar ou criar conta" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Entrar ou criar conta" })).toBeVisible();
  await contexto.close();
});

test("entrar pelo celular tira a conta do computador, com aviso", async ({ browser }) => {
  const casa = await comPersonagem(browser, "Lia");
  await chegar(casa.page);
  const celular = await aparelhoNovo(browser);
  await celular.contexto.request.post("/api/conta/entrar", { data: { usuario: casa.usuario, senha: SENHA } });
  await celular.page.goto("/");
  await chegar(celular.page);
  await expect(casa.page.getByRole("alert")).toContainText("outro aparelho");
  await expect(casa.page.getByRole("button", { name: /^Jogar com / })).toBeEnabled();
  await expect(celular.page.getByTestId("bloco")).toBeVisible();
  await Promise.all([casa.contexto.close(), celular.contexto.close()]);
});
