"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { run } from "@/lib/terminal";

type Entry = { command: string; lines: string[] };

// Terminal de navigation : la touche T l'ouvre de partout (sans Maj, même en AZERTY), le bouton de l'accueil aussi (à partir de
// 768 px). Fenêtre modale native : focus piégé, Échap ferme, le focus revient d'où il venait.
export function Terminal({
  locale,
  className,
}: {
  locale: Locale;
  className: string;
}) {
  const t = getDictionary(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState<Entry[]>([]);
  // Touche T active ? « raccourci off » la coupe jusqu'au rechargement (WCAG 2.1.4 : un raccourci
  // d'une lettre doit pouvoir se couper ; une saisie vocale peut le déclencher sans le vouloir).
  const shortcut = useRef(true);
  const open = () => dialog.current?.showModal();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== "t" ||
        !shortcut.current ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        dialog.current?.open ||
        (event.target as Element).closest?.(
          "input, textarea, select, [contenteditable]",
        )
      )
        return;
      event.preventDefault();
      open();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // La dernière réponse reste en vue.
  useEffect(() => {
    output.current?.scrollTo({ top: output.current.scrollHeight });
  }, [log]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem(
      "commande",
    ) as HTMLInputElement;
    const sections = [
      ...document.querySelectorAll("main > section.screen[id]"),
    ].map((section) => section.id);
    const result = run(input.value, t, sections);
    setLog(
      result.clear
        ? []
        : [...log, { command: input.value, lines: result.lines }],
    );
    input.value = "";
    if (result.shortcut !== undefined) shortcut.current = result.shortcut;
    if (result.close) dialog.current?.close();
    if (result.go) {
      // Même chemin qu'un lien du menu : SectionScroll fait glisser la page et met l'adresse à jour.
      const link = document.createElement("a");
      link.href = `#${result.go}`;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={`${className} hidden md:block`}
      >
        <span aria-hidden="true" className="text-accent">
          ${" "}
        </span>
        {t.terminal.open} <kbd className="text-foreground/70">T</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label={t.terminal.label}
        className="m-auto w-[min(72ch,calc(100%-2rem))] border border-accent bg-background p-4 text-foreground backdrop:bg-background/80"
      >
        <div
          ref={output}
          role="log"
          className="max-h-[50svh] space-y-1 overflow-y-auto"
        >
          <p className="text-foreground/70">{t.terminal.welcome}</p>
          {log.map((entry, i) => (
            <div key={i}>
              <p>
                <span aria-hidden="true" className="text-accent">
                  ${" "}
                </span>
                {entry.command}
              </p>
              {entry.lines.map((line) => (
                <p key={line} className="whitespace-pre-wrap">
                  {line}
                </p>
              ))}
            </div>
          ))}
        </div>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <label htmlFor="commande" className="text-accent">
            <span aria-hidden="true">$</span>
            <span className="sr-only">{t.terminal.input}</span>
          </label>
          <input
            id="commande"
            name="commande"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        </form>
      </dialog>
    </>
  );
}
