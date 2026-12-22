import { expect, test } from "@playwright/test";

const FAKE = "http://127.0.0.1:4175";
const MESSAGE = "Bonjour, je voudrais échanger avec vous.";

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE}/__reset`);
});

const received = async (
  request: import("@playwright/test").APIRequestContext,
) =>
  (await (await request.get(`${FAKE}/received`)).json()) as {
    content: string;
    allowed_mentions: { parse: string[] };
  }[];

const fill = async (page: import("@playwright/test").Page, name = "Alice") => {
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Email").fill("alice@exemple.fr");
  await page
    .getByRole("textbox", { name: "Message", exact: true })
    .fill(MESSAGE);
};

test("avec JavaScript : envoi par fetch, statut accessible, une charge reçue", async ({
  page,
  request,
}) => {
  await page.goto("/fr/");
  await fill(page);
  // Le compteur suit la saisie ; le lecteur d'écran l'entend comme description du champ.
  await expect(
    page.getByRole("textbox", { name: "Message", exact: true }),
  ).toHaveAccessibleDescription(`${MESSAGE.length} caractères sur 1 500`);
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("status")).toHaveText(/Message envoyé/);
  // Journal : les trois étapes réussies, puis le compteur revient à zéro avec le formulaire vidé.
  await expect(page.locator(".log-line")).toHaveText([/ok$/, /ok$/, /ok$/]);
  await expect(
    page.getByRole("textbox", { name: "Message", exact: true }),
  ).toHaveAccessibleDescription("0 caractères sur 1 500");
  // Pas de navigation : on reste sur la page du formulaire, vidé.
  await expect(page).toHaveURL(/\/fr\/$/);
  await expect(page.getByLabel("Nom")).toHaveValue("");
  const payloads = await received(request);
  expect(payloads).toHaveLength(1);
  expect(payloads[0].content).toContain(MESSAGE);
  expect(payloads[0].allowed_mentions).toEqual({ parse: [] });
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("envoi classique : page de confirmation bilingue, une charge reçue", async ({
    page,
    request,
  }) => {
    await page.goto("/en/");
    await page.getByLabel("Name").fill("Alice");
    await page.getByLabel("Email").fill("alice@exemple.fr");
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .fill(MESSAGE);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator("main")).toContainText("Message sent");
    await expect(page.locator("main")).toContainText("Message envoyé");
    expect(await received(request)).toHaveLength(1);
  });

  test("un nom contenant <script> n'est jamais rendu dans la réponse", async ({
    page,
    request,
  }) => {
    await page.goto("/fr/");
    await fill(page, "<script>alert(1)</script>");
    await page.getByRole("button", { name: "Envoyer" }).click();
    await expect(page.locator("main")).toContainText("Message envoyé");
    expect(await page.content()).not.toContain("alert(1)");
    await expect(page.locator("script")).toHaveCount(0);
    // Le nom part bien vers Discord, mais en texte dans un bloc de code.
    expect((await received(request))[0].content).toContain(
      "<script>alert(1)</script>",
    );
  });
});

test("champ piège rempli : confirmation affichée, rien reçu", async ({
  page,
  request,
}) => {
  await page.goto("/fr/");
  await fill(page);
  await page.locator('[name="website"]').evaluate((el: HTMLInputElement) => {
    el.value = "http://spam.example";
  });
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("status")).toHaveText(/Message envoyé/);
  expect(await received(request)).toHaveLength(0);
});

test("quatre envois rapides depuis une IP : le dernier est refusé avec un message clair", async ({
  page,
  request,
}) => {
  await page.goto("/fr/");
  for (let i = 0; i < 3; i++) {
    await fill(page);
    await page.getByRole("button", { name: "Envoyer" }).click();
    await expect(page.getByRole("status")).toHaveText(/Message envoyé/);
  }
  await fill(page);
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("status")).toHaveText(/Trop de messages/);
  expect(await received(request)).toHaveLength(3);
});

test("champs invalides : message d'erreur, rien reçu", async ({
  page,
  request,
}) => {
  await page.goto("/fr/");
  await fill(page);
  // Contourne la validation du navigateur : le serveur doit refuser seul.
  await page.getByLabel("Email").evaluate((el: HTMLInputElement) => {
    el.type = "text";
    el.value = "pas-un-email";
  });
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("status")).toHaveText(/n'est pas parti/);
  // L'étape qui a échoué est marquée dans le journal.
  await expect(page.locator(".log-line").last()).toHaveText(/✗$/);
  expect(await received(request)).toHaveLength(0);
});
