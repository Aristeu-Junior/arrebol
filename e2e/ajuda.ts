import { type ChildProcess, spawn } from "node:child_process";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { acharCaminho, BLOCO, criarPousoAlto } from "@arrebol/shared";

export const SENHA = "um dragão na ponte";

/** Letras ao acaso: o banco dos testes é um só, e nome de personagem não repete. */
export const letras = (quantas: number) => Array.from({ length: quantas }, () => "abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 26)]).join("");

export const bloco = async (page: Page) => (await page.getByTestId("bloco").textContent() ?? "").split(",").map(Number) as [number, number];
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
export async function comPersonagem(browser: Browser, primeiroNome: string, endereco = "", classe = "guardiao", raca = "humano") {
  const aparelho = await aparelhoNovo(browser, endereco);
  const usuario = `${primeiroNome.toLowerCase()}.${letras(8)}`;
  const nome = `${primeiroNome} ${letras(6)}`;
  const { request } = aparelho.contexto;
  expect((await request.post("/api/conta/criar", { data: { usuario, senha: SENHA } })).ok()).toBe(true);
  expect((await request.post("/api/personagens", { data: { nome, aparencia: { raca }, classe } })).ok()).toBe(true);
  await aparelho.page.goto("/");
  return { ...aparelho, usuario, nome };
}

export async function chegar(page: Page) {
  await page.getByRole("button", { name: /^Jogar com / }).click();
  // Numa máquina ocupada, trazer o mundo inteiro demora.
  await expect(page.getByTestId("bloco")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

/** Joga como visitante: escolhe a classe e entra. */
export async function visitar(page: Page, classe = "Guardião") {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar sem conta" }).click();
  await page.getByRole("group", { name: "Classe" }).getByRole("button", { name: classe }).click();
  await page.getByRole("button", { name: "Entrar no vale" }).click();
  // Numa máquina ocupada, trazer o mundo inteiro demora.
  await expect(page.getByTestId("bloco")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("bloco")).not.toHaveText("0, 0");
}

/** Abre uma das opções de dentro do Menu. */
export async function noMenu(page: Page, opcao: string) {
  await page.getByRole("button", { name: "Opções", exact: true }).click();
  await page.getByRole("group", { name: "Opções" }).getByRole("button", { name: opcao }).click();
}

/** Anda um eixo por vez até chegar perto do boneco de treino. */
export async function atePerto(page: Page, x: number, y: number) {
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

const valeDosTestes = criarPousoAlto();
/** Vai pelo teclado até bem perto de um lugar, dando a volta no que houver no meio. */
export async function caminharAte(page: Page, x: number, y: number) {
  const fim = { x: x * BLOCO, y: y * BLOCO };
  for (let i = 0; i < 120; i++) {
    const [bx, by] = await bloco(page);
    const eu = { x: (bx + 0.5) * BLOCO, y: (by + 0.5) * BLOCO };
    if (Math.hypot(fim.x - eu.x, fim.y - eu.y) < BLOCO) return;
    const [esquina = fim] = acharCaminho(valeDosTestes, eu, fim) ?? [];
    const [dx, dy] = [esquina.x - eu.x, esquina.y - eu.y];
    // De vez em quando só o eixo menor, para soltar de uma quina: a placa diz o bloco, e não o ponto exato.
    const [soX, soY] = i % 4 === 3 ? [Math.abs(dx) < Math.abs(dy), Math.abs(dx) >= Math.abs(dy)] : [Math.abs(dx) > 10, Math.abs(dy) > 10];
    const apertar = [...(soX ? [dx > 0 ? "KeyD" : "KeyA"] : []), ...(soY ? [dy > 0 ? "KeyS" : "KeyW"] : [])];
    for (const t of apertar) await page.keyboard.down(t);
    await page.waitForTimeout(110);
    for (const t of apertar) await page.keyboard.up(t);
  }
  throw new Error("não chegou");
}

/** Liga, enquanto durarem os testes do arquivo, um servidor em que todo personagem nasce no nível 10. */
export function servidorAlto(porta: number): string {
  let servidor: ChildProcess;
  test.beforeAll(async () => {
    servidor = spawn(process.execPath, ["--import", "tsx", "e2e/servidor-alto.ts", String(porta)], { stdio: ["ignore", "pipe", "inherit"] });
    await new Promise<void>((ok, falhou) => {
      servidor.stdout?.once("data", () => ok());
      servidor.once("exit", (codigo) => falhou(new Error(`o servidor saiu com ${codigo}`)));
    });
  });
  test.afterAll(() => void servidor.kill());
  return `http://localhost:${porta}`;
}
