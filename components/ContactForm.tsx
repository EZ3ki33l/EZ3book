"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { IDENTITY } from "@/content/identity";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

const FIELD = "mt-1 block w-full border border-foreground/40 bg-background p-2";
const MAX_MESSAGE = 1500;
const COUNTER_CELLS = 10;
// Durée minimale d'une étape du journal : sinon les lignes défilent trop vite pour être lues.
const PACE_MS = 350;

type Step = { label: string; state: "run" | "ok" | "fail" };

const pause = (ms: number) =>
  new Promise((done) =>
    setTimeout(
      done,
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms,
    ),
  );

// Invite de commande devant chaque libellé : décorative, hors du nom accessible du champ.
function Prompt() {
  return (
    <span aria-hidden="true" className="text-accent">
      &gt;{" "}
    </span>
  );
}

export function ContactForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).form;
  const startedAt = useRef<HTMLInputElement>(null);
  const [log, setLog] = useState<Step[]>([]);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [sending, setSending] = useState(false);
  const [length, setLength] = useState(0);

  // Sans JavaScript le champ reste désactivé donc absent de l'envoi (le service l'accepte).
  useEffect(() => {
    const input = startedAt.current;
    if (!input) return;
    input.value = String(Date.now());
    input.disabled = false;
  }, []);

  // Amélioration progressive : sans JavaScript, le navigateur envoie le formulaire lui-même.
  // Le journal suit les vraies étapes : le navigateur a validé les champs, puis l'envoi, puis la réponse.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const check: Step = { label: t.logCheck, state: "ok" };
    const send: Step = { label: t.logSend, state: "run" };
    const reply: Step = { label: t.logReply, state: "run" };
    setSending(true);
    setResult(null);
    setLog([check, send]);
    try {
      const [res] = await Promise.all([
        fetch("/api/contact", {
          method: "POST",
          headers: { accept: "application/json" },
          // Urlencoded (comme le formulaire classique) : le service refuse multipart.
          body: new URLSearchParams(
            [...new FormData(form)].filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === "string",
            ),
          ),
        }),
        pause(PACE_MS),
      ]);
      setLog([check, { ...send, state: "ok" }, reply]);
      const [{ ok, code }] = (await Promise.all([
        res.json(),
        pause(PACE_MS),
      ])) as [{ ok: boolean; code?: string }, unknown];
      setLog([
        check,
        { ...send, state: "ok" },
        { ...reply, state: ok ? "ok" : "fail" },
      ]);
      if (ok) {
        form.reset();
        setLength(0);
        setResult({ ok: true, text: t.sent });
      } else
        setResult({
          ok: false,
          text:
            code === "rate_limited"
              ? t.errorRateLimited
              : code === "bad_request"
                ? t.errorBadRequest
                : t.errorUnavailable,
        });
    } catch {
      // Réseau coupé ou réponse illisible : l'étape en cours échoue.
      setLog((steps) =>
        steps.map((s) => (s.state === "run" ? { ...s, state: "fail" } : s)),
      );
      setResult({ ok: false, text: t.errorUnavailable });
    } finally {
      setSending(false);
    }
  }

  const format = (n: number) => n.toLocaleString(locale);
  const full = Math.round((length / MAX_MESSAGE) * COUNTER_CELLS);

  return (
    <form
      action="/api/contact"
      method="post"
      onSubmit={submit}
      className="grid max-w-[60ch] gap-3 sm:grid-cols-2 sm:gap-4"
    >
      <label>
        <Prompt />
        {t.name}
        <input
          name="name"
          required
          maxLength={80}
          autoComplete="name"
          className={FIELD}
        />
      </label>
      <label>
        <Prompt />
        {t.email}
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          className={FIELD}
        />
      </label>
      <label className="sm:col-span-2">
        {/* Compteur sur la ligne du libellé : il n'ajoute pas de hauteur (la section tient dans l'écran). */}
        <span className="flex items-baseline justify-between gap-4">
          <span>
            <Prompt />
            {t.message}
          </span>
          <span
            aria-hidden="true"
            className="text-sm whitespace-nowrap text-foreground/70"
          >
            <span className="hidden text-accent sm:inline">
              {"█".repeat(full) + "░".repeat(COUNTER_CELLS - full)}{" "}
            </span>
            {/* Largeur de « 1 500 » : la barre ne se décale pas quand le nombre gagne un chiffre. */}
            <span className="inline-block min-w-[5ch] text-right">
              {format(length)}
            </span>{" "}
            / {format(MAX_MESSAGE)}
          </span>
        </span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={MAX_MESSAGE}
          rows={4}
          aria-describedby="message-count"
          onInput={(event) => setLength(event.currentTarget.value.length)}
          className={FIELD}
        />
      </label>
      <span id="message-count" className="sr-only">
        {format(length)} {t.charsOf} {format(MAX_MESSAGE)}
      </span>
      {/* Champ piège : masqué en CSS, un humain ne le voit ni ne le remplit. */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="lang" value={locale} />
      <input ref={startedAt} type="hidden" name="startedAt" disabled />
      <button
        type="submit"
        disabled={sending}
        className="w-fit border border-accent px-4 py-2 text-accent sm:col-span-2"
      >
        <span aria-hidden="true">$ </span>
        {t.send}
      </button>
      <div className="text-sm sm:col-span-2">
        {/* Journal décoratif ; les lecteurs d'écran n'entendent que le résultat, ci-dessous. */}
        {log.length > 0 && (
          <div aria-hidden="true" className="mb-1">
            <p className="text-foreground/70">$ mail {IDENTITY.handle}</p>
            {log.map((step) => (
              <p key={step.label} className="log-line flex gap-2">
                <span className="whitespace-nowrap">&gt; {step.label}</span>
                <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap text-foreground/40">
                  {".".repeat(80)}
                </span>
                {step.state === "run" ? (
                  <span className="spin w-[2ch] text-accent" />
                ) : step.state === "ok" ? (
                  <span className="w-[2ch] text-accent">ok</span>
                ) : (
                  <span className="w-[2ch] text-alert">✗</span>
                )}
              </p>
            ))}
          </div>
        )}
        <p role="status" className="text-base">
          {result && (
            <>
              <span
                aria-hidden="true"
                className={result.ok ? "text-accent" : "text-alert"}
              >
                {result.ok ? "✓ " : "✗ "}
              </span>
              {result.text}
              <span aria-hidden="true" className="cursor text-accent">
                ▊
              </span>
            </>
          )}
        </p>
      </div>
    </form>
  );
}
