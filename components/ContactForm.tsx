"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

const FIELD = "mt-1 block w-full border border-foreground/40 bg-background p-2";

export function ContactForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).form;
  const startedAt = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  // Sans JavaScript le champ reste désactivé donc absent de l'envoi (le service l'accepte).
  useEffect(() => {
    const input = startedAt.current;
    if (!input) return;
    input.value = String(Date.now());
    input.disabled = false;
  }, []);

  // Amélioration progressive : sans JavaScript, le navigateur envoie le formulaire lui-même.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setStatus("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { accept: "application/json" },
        // Urlencoded (comme le formulaire classique) : le service refuse multipart.
        body: new URLSearchParams(
          [...new FormData(form)].filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        ),
      });
      const { ok, code } = (await res.json()) as {
        ok: boolean;
        code?: string;
      };
      if (ok) {
        form.reset();
        setStatus(t.sent);
      } else
        setStatus(
          code === "rate_limited"
            ? t.errorRateLimited
            : code === "bad_request"
              ? t.errorBadRequest
              : t.errorUnavailable,
        );
    } catch {
      setStatus(t.errorUnavailable);
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      action="/api/contact"
      method="post"
      onSubmit={submit}
      className="grid max-w-[60ch] gap-4"
    >
      <label>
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
      <label>
        {t.message}
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={1500}
          rows={8}
          className={FIELD}
        />
      </label>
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
        className="w-fit border border-accent px-4 py-2 text-accent"
      >
        {t.send}
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
