import { type ChildProcess, spawn } from "node:child_process";
import { expect, type Page, test } from "@playwright/test";
import { bloco, chegar, comPersonagem, foto } from "./ajuda.ts";

const PORTA = 2598;
const ENDERECO = `http://localhost:${PORTA}`;
let servidor: ChildProcess;

test.beforeAll(async () => {
  servidor = spawn(process.execPath, ["--import", "tsx", "e2e/servidor-alto.ts", String(PORTA)], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise<void>((ok, falhou) => {
    servidor.stdout?.once("data", () => ok());
    servidor.once("exit", (codigo) => falhou(new Error(`o servidor saiu com ${codigo}`)));
  });
});
test.afterAll(() => void servidor.kill());

const painel = (page: Page) => page.getByRole("complementary", { name: "Habilidades" });

/** Anda um eixo por vez até chegar perto do boneco de treino. */
async function atePerto(page: Page, x: number, y: number) {
  for (let i = 0; i < 90; i++) {
    const [bx, by] = await bloco(page);
    if (Math.abs(bx - x) <= 1 && Math.abs(by - y) <= 1) return;
    const tecla = Math.abs(bx - x) > 1 ? (bx < x ? "KeyD" : "KeyA") : by < y ? "KeyS" : "KeyW";
    await page.keyboard.down(tecla);
    await page.waitForTimeout(110);
    await page.keyboard.up(tecla);
  }
  throw new Error("não chegou");
}

test("dois Caçadores de caminhos diferentes, da escolha à luta", async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [caminho, nova, quem] of [["Flecha venenosa", "Flecha-serpente", "Veneno"], ["Flecha sedenta", "Flecha rubra", "Sede"]] as const) {
    const { page, erros, contexto } = await comPersonagem(browser, quem, ENDERECO, "cacador");
    await chegar(page);
    const habilidades = page.getByRole("button", { name: "Habilidades", exact: true });
    await expect(habilidades).toContainText("9");
    // Com número na Ficha e nas Habilidades, os menus continuam numa linha só.
    const alturas = await page.getByRole("navigation", { name: "Menus" }).getByRole("button").evaluateAll((botoes) => botoes.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(alturas).size).toBe(1);
    await habilidades.click();
    await painel(page).getByRole("tab", { name: caminho }).click();
    for (let i = 1; i <= 5; i++) {
      await painel(page).getByRole("button", { name: /^Aprender/ }).click();
      await expect(painel(page).locator('.talentos li[data-estado="feito"]')).toHaveCount(i);
    }
    await expect(painel(page).getByText("4 talentos para usar")).toBeVisible();
    await foto(page, `arvore-${quem.toLowerCase()}`);
    await painel(page).getByRole("button", { name: `Pôr ${nova} num botão` }).click();
    await painel(page).getByRole("button", { name: /^Botão 1/ }).click();
    await painel(page).getByRole("button", { name: `Usar ${nova} no botão 1` }).click();
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
    await foto(page, `botoes-${quem.toLowerCase()}`);
    await painel(page).getByRole("button", { name: "Fechar" }).click();

    await atePerto(page, 35, 32);
    await page.keyboard.down("KeyJ");
    await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
    await page.waitForTimeout(1500);
    await page.keyboard.press("Digit1");
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("data-pronta", "false", { timeout: 2500 });
    await page.waitForTimeout(150);
    await foto(page, `cacador-${quem.toLowerCase()}`);
    await page.keyboard.up("KeyJ");

    if (quem === "Sede") {
      // Sair e voltar mantém tudo; na vila, dá para recomeçar.
      await page.waitForTimeout(500);
      await page.reload();
      await chegar(page);
      await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("aria-label", nova);
      await page.getByRole("button", { name: "Habilidades", exact: true }).click();
      await painel(page).getByRole("tab", { name: /^Árvore/ }).click();
      await painel(page).getByRole("button", { name: /Refazer a árvore/ }).click();
      await expect(painel(page).getByText("9 talentos para usar")).toBeVisible();
      await expect(page.locator('.casa[data-qual="1"]')).not.toHaveAttribute("aria-label", nova);
    }
    expect(erros).toEqual([]);
    await contexto.close();
  }
});
