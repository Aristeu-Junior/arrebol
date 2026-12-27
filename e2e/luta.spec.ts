import { expect, type Page, test } from "@playwright/test";
import { PNG } from "pngjs";
import { aparelhoNovo, bloco, caminharAte, foto, noMenu, visitar } from "./ajuda.ts";

const vida = async (page: Page) => Number(await page.getByTestId("vida").innerText());

test("bate no boneco de treino e gasta uma habilidade", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  await caminharAte(page, 35.5, 32.5);
  await foto(page, "luta-antes");
  await page.keyboard.down("KeyJ");
  await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
  await page.waitForTimeout(900);
  await foto(page, "luta-boneco");
  await page.keyboard.up("KeyJ");
  await page.waitForTimeout(500);
  await page.keyboard.press("Digit2");
  await expect(page.locator('.casa[data-qual="2"]')).toHaveAttribute("data-pronta", "false");
  await page.waitForTimeout(250);
  await foto(page, "luta-habilidade");
  // A que o nível ainda não abriu não sai.
  await expect(page.locator('.casa[data-qual="5"]')).toContainText("Nível 6");
  await page.keyboard.press("ShiftLeft");
  await expect(async () => expect(Number(await page.getByRole("meter", { name: "Fôlego" }).getAttribute("aria-valuenow"))).toBeLessThan(80)).toPass({ timeout: 2000, intervals: [20] });
  expect(erros).toEqual([]);
  await contexto.close();
});

test("espaço pula sem gastar fôlego nem sair do lugar", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  const antes = await bloco(page);
  await page.keyboard.press("Space");
  await page.waitForTimeout(200);
  await foto(page, "pulo");
  await expect(page.getByRole("meter", { name: "Fôlego" })).toHaveAttribute("aria-valuenow", "100");
  await page.waitForTimeout(500);
  expect(await bloco(page)).toEqual(antes);
  expect(erros).toEqual([]);
  await contexto.close();
});

test("as teclas mudam na hora e continuam depois de recarregar", async ({ browser }) => {
  test.skip(test.info().project.name === "celular", "Celular não tem teclado para configurar.");
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  await noMenu(page, "Controles");
  await page.getByRole("button", { name: "Esquivar, principal: Shift" }).click();
  await page.keyboard.press("ControlLeft");
  await expect(page.getByRole("alert")).toContainText("fecharia o jogo");
  await page.keyboard.press("KeyF");
  await expect(page.getByRole("button", { name: "Esquivar, principal: F" })).toBeVisible();
  await expect(page.locator('.casa[data-qual="12"] kbd')).toHaveText("F");
  await foto(page, "teclas");
  await visitar(page);
  await page.keyboard.press("KeyF");
  await expect(async () => expect(Number(await page.getByRole("meter", { name: "Fôlego" }).getAttribute("aria-valuenow"))).toBeLessThan(80)).toPass({ timeout: 2000, intervals: [20] });
  expect(erros).toEqual([]);
  await contexto.close();
});

test("dá para escolher quanto a luta mostra, e a escolha fica guardada", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  await noMenu(page, "Tela e luta");
  const tremor = page.getByRole("group", { name: "Tremor da tela" });
  await expect(tremor.getByRole("button", { name: "Inteiro" })).toHaveAttribute("aria-pressed", "true");
  await tremor.getByRole("button", { name: "Nenhum" }).click();
  await page.getByRole("group", { name: "Números de dano" }).getByRole("button", { name: "Importantes" }).click();
  await page.waitForTimeout(400);
  await foto(page, "ajustes");
  await visitar(page);
  await noMenu(page, "Tela e luta");
  await expect(tremor.getByRole("button", { name: "Nenhum" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("group", { name: "Números de dano" }).getByRole("button", { name: "Importantes" })).toHaveAttribute("aria-pressed", "true");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("cada classe tem golpe, habilidades e alcance próprios", async ({ browser }) => {
  test.setTimeout(120_000);
  const { page, erros, contexto } = await aparelhoNovo(browser);
  const kits = new Set<string>();
  for (const classe of ["Lâmina", "Caçador", "Mago", "Sacerdote", "Bardo"]) {
    await visitar(page, classe);
    await caminharAte(page, 35.5, 32.5);
    kits.add((await page.locator(".casa").evaluateAll((casas) => casas.slice(0, 6).map((c) => c.getAttribute("aria-label")))).join());
    await page.keyboard.down("KeyJ");
    await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Digit1");
    await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("data-pronta", "false", { timeout: 1500 });
    await page.waitForTimeout(120);
    await foto(page, `classe-${classe.normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase()}`);
    await page.keyboard.up("KeyJ");
  }
  expect(kits.size).toBe(5);
  await page.getByRole("button", { name: "Habilidades" }).click();
  await page.waitForTimeout(500);
  await foto(page, "floco");
  await expect(page.getByText("Falta 1 centelha.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Barra de ação" }).click();
  await expect(page.locator(".habilidades li")).toHaveCount(7);
  await page.waitForTimeout(500);
  await foto(page, "habilidades");
  // Sem estilo, o botão da árvore ficava claro sobre claro: o fundo tem de ser escuro.
  const fundo = await page.getByRole("button", { name: /^Árvore/ }).evaluate((b) => getComputedStyle(b).backgroundColor);
  expect((fundo.match(/\d+/g) ?? []).slice(0, 3).reduce((soma, v) => soma + Number(v), 0)).toBeLessThan(300);
  await page.getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: "Personagem", exact: true }).click();
  await page.waitForTimeout(500);
  await foto(page, "ficha");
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
  await visitar(page);
  // Bandeirolas e flores da praça têm um pouco da mesma cor: o aviso tem de passar bem disso.
  const daPraca = await pixelsDePerigo(page);
  expect(daPraca).toBeLessThan(150);
  const inteira = await vida(page);
  // Em duas etapas: caminharAte desiste depois de certo número de passos, e a trilha é longa.
  await caminharAte(page, 50.5, 34.5);
  await caminharAte(page, 68.5, 34.5);
  await expect(async () => expect(await vida(page)).toBeLessThan(inteira)).toPass({ timeout: 20_000 });
  await expect(async () => expect(await pixelsDePerigo(page)).toBeGreaterThan(150 + daPraca)).toPass({ timeout: 20_000, intervals: [20] });
  await foto(page, "luta-aviso");
  // No meio da luta os menus se apagam, mas continuam ali.
  await expect(page.locator(".mundo")).toHaveAttribute("data-lutando", "true");
  // Uma tecla de andar larga qualquer alvo: daqui em diante, parado e sem reagir.
  await page.keyboard.press("KeyD", { delay: 60 });
  await expect(page.getByText("Você caiu")).toBeVisible({ timeout: 60_000 });
  await expect(page.locator(".caido-porque")).toHaveText(/^Javali de Erimanto derrubou você com (Investida|Presas)$/);
  await foto(page, "luta-caido");
  await expect(page.getByText("Você caiu")).toBeHidden({ timeout: 12_000 });
  await expect(page.getByTestId("vida")).toHaveText(String(inteira));
  await expect(page.locator(".onde strong")).toHaveText("Vila de Pouso Alto");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("um toque no inimigo faz correr até ele e bater sozinho", async ({ browser }) => {
  test.skip(test.info().project.name !== "celular", "No computador o mouse não persegue inimigos.");
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page);
  await caminharAte(page, 34.5, 33.5);
  // caminharAte usa o teclado; espera o tempo de modo teclado passar para o toque perseguir o inimigo.
  await page.waitForTimeout(6200);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const lado = 49.3;
  // O teste só sabe o bloco, não o pixel: se errar o boneco por pouco, tenta de onde parou.
  await expect(async () => {
    const [x, y] = await bloco(page);
    const ponto = [width / 2 + (35.6 - x - 0.5) * lado, height / 2 + (31.6 - y - 0.5) * lado - lado * 0.65] as const;
    await page.touchscreen.tap(...ponto);
    await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino", { timeout: 1500 });
  }).toPass({ timeout: 8000 });
  await page.waitForTimeout(2500);
  // Continua batendo sem outro toque: o contador do boneco e o painel seguem na tela.
  await expect(page.getByLabel("Alvo")).toBeVisible();
  // E as habilidades saem no meio do ataque automático.
  for (const [tecla, qual] of [["KeyQ", 1], ["KeyE", 2]] as const) {
    await page.keyboard.press(tecla);
    await expect(page.locator(`.casa[data-qual="${qual}"]`)).toHaveAttribute("data-pronta", "false", { timeout: 1500 });
  }
  await foto(page, "luta-clique");
  expect(erros).toEqual([]);
  await contexto.close();
});

test("segurar o botão esquerdo sobre o inimigo acerta sem sair do lugar", async ({ browser }) => {
  test.skip(test.info().project.name !== "computador", "No celular o toque corre até o inimigo.");
  const { page, erros, contexto } = await aparelhoNovo(browser);
  // Bardo atira de onde está; golpes corpo a corpo avançam um passo ao cortar.
  await visitar(page, "Bardo");
  await caminharAte(page, 35.5, 32.5);
  const antes = await bloco(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const [x, y] = antes;
  await page.mouse.move(width / 2 + (35.6 - x - 0.5) * 64, height / 2 + ((31.6 - y - 0.5) * 32 + 20) * 2);
  await page.mouse.down();
  await expect(page.getByLabel("Alvo")).toContainText("Boneco de treino", { timeout: 4000 });
  await page.waitForTimeout(800);
  await page.mouse.up();
  expect(await bloco(page)).toEqual(antes);
  expect(erros).toEqual([]);
  await contexto.close();
});

test("os botões da tela usam as habilidades sem fazer o personagem andar", async ({ browser }) => {
  const { page, erros, contexto } = await aparelhoNovo(browser);
  await visitar(page, "Sacerdote");
  const antes = await bloco(page);
  const prece = page.locator('.casa[data-qual="2"]');
  if (test.info().project.name === "celular") await prece.tap();
  else await prece.click();
  await expect(prece).toHaveAttribute("data-pronta", "false");
  await page.waitForTimeout(600);
  expect(await bloco(page)).toEqual(antes);
  // Escrevendo na conversa, as letras das habilidades são só letras.
  await page.getByRole("button", { name: "Conversa", exact: true }).click();
  await page.keyboard.type("quero remar");
  await expect(page.getByLabel("Sua fala")).toHaveValue("quero remar");
  await expect(page.locator('.casa[data-qual="1"]')).toHaveAttribute("data-pronta", "true");
  expect(erros).toEqual([]);
  await contexto.close();
});
