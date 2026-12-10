import { expect, test, type Page } from "@playwright/test";

// Aqui o relógio não é fixado: o mock usa a hora real para "processar" o áudio (2,5 s).
const ESPERA_DA_IA = { timeout: 15_000 };

/** Grava por um segundo e finaliza. Os nomes dos botões mudam entre celular e web. */
async function gravar(page: Page, isMobile: boolean) {
  await page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" }).click();
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.getByRole("button", { name: isMobile ? "Finalizar gravação" : "Finalizar captura" }).click();
}

/** Grava e espera o formulário de revisão com o que a "IA" entendeu. */
async function gravarEEsperarRevisao(page: Page, isMobile: boolean) {
  await page.goto("/app/registrar");
  await gravar(page, isMobile);
  await expect(page.getByRole("button", { name: "Salvar despesa" })).toBeVisible(ESPERA_DA_IA);
}

test.describe("gravando", () => {
  test.skip(({ browserName }) => browserName === "webkit", "O WebKit do Playwright no Linux não tem MediaRecorder.");

  test("grava, corrige o local, salva e a despesa aparece na lista", async ({ page, isMobile }) => {
    await gravarEEsperarRevisao(page, isMobile);
    await expect(page.getByRole("main")).toContainText("42,90");

    const local = page.getByRole("textbox", { name: isMobile ? "Local" : "Estabelecimento" });
    await expect(local).toHaveValue("Mercado Bom Preço");
    await local.fill("Feira do teste");
    await page.getByRole("button", { name: "Salvar despesa" }).click();

    // Navega clicando: recarregar a página apagaria a despesa salva no mock.
    if (isMobile) {
      await expect(page.getByRole("heading", { name: "Despesa registrada" })).toBeVisible();
      await page.getByRole("link", { name: "Ver todas as despesas" }).click();
    } else {
      await expect(page.getByText("Despesa salva: Feira do teste")).toBeVisible();
      await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Despesas" }).click();
    }

    await expect(page.getByRole("heading", { level: 1, name: "Despesas" })).toBeVisible();
    await expect(page.getByText("Feira do teste", { exact: true })).toBeVisible();
  });

  test("com movimento reduzido, as barras não seguem o volume do microfone", async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/app/registrar");
    await page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" }).click();
    await expect(page.getByRole("timer")).toHaveText("0:01");

    const alturas = () => page.locator("main [aria-hidden] > span.w-1").evaluateAll((barras) => barras.map((b) => (b as HTMLElement).style.height));
    const antes = await alturas();
    await page.waitForTimeout(700); // deixa o microfone falso mudar de volume, se as barras o seguissem
    expect(await alturas()).toEqual(antes);
    // O estado continua dito em texto: a pessoa não depende das barras.
    await expect(page.getByText("Ouvindo…")).toBeVisible();
  });

  test("não salva sem o valor", async ({ page, isMobile }) => {
    await gravarEEsperarRevisao(page, isMobile);
    await page.getByRole("button", { name: "Editar valor" }).click();
    await page.getByRole("textbox", { name: "Valor da despesa" }).fill("");
    await page.getByRole("button", { name: "Salvar despesa" }).click();

    await expect(page.getByRole("alert").filter({ hasText: "Informe o valor." })).toBeVisible();
  });

  test("descartar abandona a gravação", async ({ page, isMobile }) => {
    await gravarEEsperarRevisao(page, isMobile);

    if (isMobile) {
      await page.getByRole("button", { name: "Descartar gravação" }).click();
      await expect(page).toHaveURL((url) => url.pathname === "/app");
    } else {
      await page.getByRole("button", { name: "Descartar", exact: true }).click();
      await expect(page.getByRole("button", { name: "Começar a gravar" })).toBeEnabled();
      await expect(page.getByRole("button", { name: "Salvar despesa" })).toBeHidden();
    }
  });

  test("na web, a tecla Espaço começa a gravar", async ({ page, isMobile }) => {
    test.skip(isMobile, "O atalho só existe no layout web.");
    await page.goto("/app/registrar");
    await expect(page.getByRole("button", { name: "Começar a gravar" })).toBeEnabled();

    await page.keyboard.press("Space");

    await expect(page.getByRole("button", { name: "Finalizar captura" })).toBeVisible();
  });
});

// Sem parâmetros, confirmar e sucesso mostram "Link inválido": não precisa gravar.
for (const rota of ["/app/registrar", "/app/registrar/confirmar", "/app/registrar/sucesso"]) {
  test(`${rota} tem um só <main>`, async ({ page }) => {
    await page.goto(rota);
    await expect(page.getByRole("button").first()).toBeVisible();

    await expect(page.getByRole("main")).toHaveCount(1);
  });
}

test("microfone bloqueado explica como liberar", async ({ page, isMobile, browserName }) => {
  test.skip(browserName === "webkit", "O WebKit do Playwright no Linux não tem MediaRecorder.");
  // Simula a pessoa recusando a permissão.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("negado", "NotAllowedError"));
  });
  await page.goto("/app/registrar");
  await page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" }).click();

  await expect(page.getByRole("alert")).toContainText("O acesso ao microfone está bloqueado.");
});

test("navegador sem gravação de áudio mostra o aviso", async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "MediaRecorder", { value: undefined });
  });
  await page.goto("/app/registrar");
  await page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" }).click();

  await expect(page.getByRole("alert")).toContainText("Este navegador não consegue gravar áudio.");
});

test("sem conexão, não deixa gravar", async ({ page, context, isMobile }) => {
  await page.goto("/app/registrar");
  const botao = page.getByRole("button", { name: isMobile ? "Gravar despesa" : "Começar a gravar" });
  await expect(botao).toBeEnabled();

  await context.setOffline(true);

  await expect(botao).toBeDisabled();
});
