import { expect, test } from "vitest";
import { en } from "../../lib/i18n/dictionaries/en.ts";
import { fr } from "../../lib/i18n/dictionaries/fr.ts";
import { run } from "../../lib/terminal.ts";

const sections = ["accueil", "a-propos", "projets", "securite", "contact"];

test("une section se nomme par son identifiant ou son nom, accents et majuscules ignorés", () => {
  expect(run("projets", fr, sections)).toMatchObject({
    go: "projets",
    close: true,
  });
  expect(run("cd Sécurité", fr, sections)).toMatchObject({ go: "securite" });
  expect(run("cd", fr, sections)).toMatchObject({ go: "accueil" });
  expect(run("projects", en, sections)).toMatchObject({
    go: "projets",
    lines: ["→ ~/projects"],
  });
  expect(run("projets", en, sections).go).toBe("projets");
});

test("une section absente de la page n'est pas proposée", () => {
  expect(run("sites", fr, sections).go).toBeUndefined();
  expect(run("cd sites", fr, sections).lines).toEqual([
    "cd : sites : section introuvable. Tapez ls.",
  ]);
  expect(run("ls", fr, sections).lines).toEqual([
    "accueil  a-propos  projets  securite  contact",
  ]);
});

test("commandes de la liste blanche, et rien d'autre", () => {
  expect(run("help", fr, sections).lines).toBe(fr.terminal.help);
  expect(run("whoami", fr, sections).lines).toEqual([
    "Romain alias EZ3ki33l · Support, Linux et cybersécurité",
  ]);
  expect(run("clear", fr, sections)).toMatchObject({ clear: true });
  expect(run("exit", fr, sections)).toMatchObject({ close: true });
  expect(run("sudo rm -rf /", fr, sections).lines).toEqual([fr.terminal.sudo]);
  expect(run("raccourci off", fr, sections)).toMatchObject({ shortcut: false });
  expect(run("shortcut on", fr, sections)).toMatchObject({ shortcut: true });
  expect(run("raccourci", fr, sections).shortcut).toBeUndefined();
  expect(run("rm -rf /", fr, sections)).toEqual({
    lines: ["rm : commande introuvable. Tapez help."],
  });
});
