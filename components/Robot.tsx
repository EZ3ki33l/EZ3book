"use client";

import { useState } from "react";
import { ROBOT } from "@/lib/ascii-art";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

// La devise en jouet : un clic casse le robot, un autre le répare. Il s'agite quelques secondes au
// chargement, puis au survol (styles : .robot). Dessous de 1280 px, il chevaucherait la devise.
export function Robot({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).content;
  const [broken, setBroken] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setBroken(!broken)}
      data-casse={broken || undefined}
      className="robot absolute top-1/2 right-8 hidden -translate-y-1/2 cursor-pointer text-left leading-tight text-accent xl:grid"
    >
      {ROBOT.map((frame) => (
        <span key={frame} aria-hidden="true" className="whitespace-pre">
          {frame}
        </span>
      ))}
      <span className="mt-3 text-sm text-foreground/70">
        <span aria-hidden="true">[ </span>
        {broken ? t.robotFix : t.robotBreak}
        <span aria-hidden="true"> ]</span>
      </span>
    </button>
  );
}
