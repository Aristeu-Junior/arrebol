import { type ChildProcess, spawn } from "node:child_process";
import { type Browser, type BrowserContext, expect, type Page, test } from "@playwright/test";
import { abrirTunel } from "../apps/server/robos/atraso.ts";

const foto = (page: Page, nome: string) => page.screenshot({ path: `test-results/${nome}-${test.info().project.name}.png` });
const bloco = async (page: Page) => (await page.getByTestId("bloco").innerText()).split(",").map(Number) as [number, number];

async function chegar(browser: Browser, nome: string, endereco = "/") {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } = test.info().project.use;
  const contexto = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL });
  const page = await contexto.newPage();
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.goto(endereco);
  await page.getByLabel("Seu nome").fill(nome);
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  return { page, erros, contexto };
}

/** Sai como quem fecha a aba; fechar o contexto direto seria uma queda de internet. */
async function despedir({ page, contexto }: { page: Page; contexto: BrowserContext }) {
  await page.goto("about:blank");
  await contexto.close();
}

async function dizer(page: Page, texto: string) {
  await page.getByRole("button", { name: "Conversar" }).click();
  await page.getByLabel("Sua fala").fill(texto);
  await page.getByRole("button", { name: "Falar" }).click();
}

test("duas pessoas se veem e conversam", async ({ browser }) => {
  const ana = await chegar(browser, "Ana");
  // Espera sair quem caiu nos testes anteriores.
  await expect(ana.page.getByTestId("pessoas")).toContainText("Só você", { timeout: 25_000 });
  const beto = await chegar(browser, "Beto");
  await expect(ana.page.getByTestId("pessoas")).toContainText("2 pessoas");
  await dizer(beto.page, "Oi, Ana! Vamos ver a cachoeira?");
  await expect(ana.page.getByRole("log")).toContainText("Beto: Oi, Ana! Vamos ver a cachoeira?");
  await dizer(ana.page, "Bora");
  await expect(beto.page.getByRole("log")).toContainText("Ana: Bora");
  await ana.page.waitForTimeout(700);
  await foto(ana.page, "conversa");

  // Fechar a aba tira o personagem na hora.
  await beto.page.goto("about:blank");
  await expect(ana.page.getByTestId("pessoas")).toContainText("Só você", { timeout: 2000 });
  expect([...ana.erros, ...beto.erros]).toEqual([]);
  await Promise.all([despedir(ana), despedir(beto)]);
});

test("escrever não faz o personagem andar nem abre menus", async ({ browser }) => {
  const { page, contexto } = await chegar(browser, "Ana");
  const antes = await bloco(page);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Sua fala")).toBeFocused();
  await page.keyboard.type("cada wasd cabe dddddddddd", { delay: 40 });
  expect(await bloco(page)).toEqual(antes);
  await expect(page.getByRole("heading", { name: "Aparência" })).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Sua fala")).toHaveCount(0);
  await page.keyboard.down("KeyD");
  await expect(async () => expect((await bloco(page))[0]).toBeGreaterThan(antes[0] + 1)).toPass({ timeout: 8000 });
  await page.keyboard.up("KeyD");
  await contexto.close();
});

test("nome impossível é recusado com explicação, e o nome bom fica guardado", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Seu nome").fill("7");
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByRole("alert")).toContainText("pelo menos uma letra");
  await page.getByLabel("Seu nome").fill("Zé d'Água");
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  await expect(page.getByTestId("bloco")).toBeVisible();
  await page.goto("/");
  await expect(page.getByLabel("Seu nome")).toHaveValue("Zé d'Água");
});

test("a internet cai e a pessoa volta para o mesmo lugar", async ({ browser }) => {
  const tunel = await abrirTunel({ destino: 2599, atraso: 40 });
  const { page, erros, contexto } = await chegar(browser, "Ana", `http://localhost:${tunel.porta}`);
  await page.keyboard.down("KeyA");
  await page.waitForTimeout(1200);
  await page.keyboard.up("KeyA");
  await page.waitForTimeout(300);
  const antes = await bloco(page);
  tunel.derrubar();
  await expect(page.getByRole("alert")).toContainText("A conexão caiu");
  await foto(page, "queda");
  await expect(page.getByRole("alert")).toHaveCount(0, { timeout: 10_000 });
  expect(await bloco(page)).toEqual(antes);
  expect(erros).toEqual([]);
  await contexto.close();
  await tunel.fechar();
});

test("50 robôs e duas pessoas no mesmo vale, com 150 ms de atraso", async ({ browser }) => {
  test.setTimeout(90_000);
  const robos: ChildProcess = spawn(
    "npx",
    ["tsx", "apps/server/robos/index.ts", "--endereco", "http://localhost:2599", "--quantos", "50", "--atraso", "150", "--tremor", "40", "--segundos", "30"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  let saida = "";
  robos.stdout?.on("data", (d) => (saida += d));
  const tunel = await abrirTunel({ destino: 2599, atraso: 150, tremor: 40 });
  await expect.poll(() => saida, { timeout: 40_000 }).toContain("50 robôs");

  const endereco = `http://localhost:${tunel.porta}`;
  const ana = await chegar(browser, "Ana", endereco);
  const beto = await chegar(browser, "Beto", endereco);
  await expect(ana.page.getByTestId("pessoas")).toContainText("52 pessoas");

  // Quadros de Ana enquanto ela anda no meio de todo mundo.
  const [x0] = await bloco(ana.page);
  await ana.page.keyboard.down("KeyA");
  const quadros = await ana.page.evaluate(
    () =>
      new Promise<number[]>((ok) => {
        const tempos: number[] = [];
        const anotar = (t: number) => (tempos.push(t), tempos.length < 91 ? requestAnimationFrame(anotar) : ok(tempos));
        requestAnimationFrame(anotar);
      }),
  );
  await expect(async () => expect((await bloco(ana.page))[0]).toBeLessThan(x0 - 2)).toPass({ timeout: 8000 });
  await ana.page.keyboard.up("KeyA");
  await foto(ana.page, "multidao");
  const duracoes = quadros.slice(1).map((t, i) => t - (quadros[i] ?? t)).sort((a, b) => a - b);
  console.log(`quadro do meio: ${duracoes[45]?.toFixed(1)} ms; pior: ${duracoes.at(-1)?.toFixed(1)} ms`);

  await expect.poll(() => saida, { timeout: 40_000 }).toContain('"dentro"');
  const resumo = JSON.parse(saida.split("\n").find((l) => l.startsWith("{")) ?? "{}");
  console.log(resumo);
  expect(resumo).toMatchObject({ dentro: 50, quedas: 0, correcoes: 0 });
  expect([...ana.erros, ...beto.erros]).toEqual([]);
  await Promise.all([despedir(ana), despedir(beto)]);
  await tunel.fechar();
});
