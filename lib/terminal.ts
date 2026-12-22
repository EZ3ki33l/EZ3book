// Terminal du site (components/Terminal.tsx) : une liste blanche de commandes, rien n'est exécuté.
import type { Dictionary } from "./i18n/dictionaries/fr.ts";

export type Result = {
  lines: string[];
  // Section où aller.
  go?: string;
  clear?: boolean;
  close?: boolean;
  // Touche T active ou coupée.
  shortcut?: boolean;
};

// Minuscules, sans accents : « Sécurité » vaut « securite ».
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

// `sections` : identifiants des sections présentes sur la page. Une section se nomme par son
// identifiant (celui de l'adresse) ou par son nom dans la langue de la page.
export function run(input: string, t: Dictionary, sections: string[]): Result {
  const [cmd = "", ...args] = plain(input).trim().split(/\s+/);
  const term = t.terminal;
  // [identifiant, nom] de la section demandée.
  const find = (name: string) =>
    Object.entries(term.sections).find(
      ([id, label]) =>
        sections.includes(id) &&
        (name === "~" ? id === "accueil" : name === id || name === label),
    );
  const go = ([id, label]: [string, string]): Result => ({
    lines: [`→ ~/${label}`],
    go: id,
    close: true,
  });

  switch (cmd) {
    case "":
      return { lines: [] };
    case "help":
      return { lines: term.help };
    case "whoami":
      return { lines: [`${t.content.displayName} · ${t.content.tagline}`] };
    case "ls":
      return {
        lines: [
          Object.entries(term.sections)
            .filter(([id]) => sections.includes(id))
            .map(([, label]) => label)
            .join("  "),
        ],
      };
    case "clear":
      return { lines: [], clear: true };
    case "exit":
      return { lines: [], close: true };
    case "sudo":
      return { lines: [term.sudo] };
    // Dans les deux langues.
    case "raccourci":
    case "shortcut":
      return args[0] === "off" || args[0] === "on"
        ? {
            lines: [args[0] === "off" ? term.shortcutOff : term.shortcutOn],
            shortcut: args[0] === "on",
          }
        : { lines: [term.shortcutUsage] };
    case "cd": {
      const section = find(args[0] ?? "~");
      return section
        ? go(section)
        : { lines: [term.noSection.replace("{name}", args[0] ?? "")] };
    }
    default: {
      const section = find(cmd);
      return section
        ? go(section)
        : { lines: [term.notFound.replace("{cmd}", cmd)] };
    }
  }
}
