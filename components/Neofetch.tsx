import { E3 } from "@/lib/ascii-art";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

// À propos : la sortie de neofetch, seule à donner les faits (le texte décrit la démarche), donc visible
// à toutes les tailles : sous le texte, à droite dès 1280 px ; le logo E3 dès 640 px. Elle s'écrit à
// l'arrivée de la section (styles : .neofetch).
export function Neofetch({ locale }: { locale: Locale }) {
  const rows = getDictionary(locale).content.neofetch;
  return (
    <div className="neofetch mt-8 shrink-0 text-sm leading-tight xl:mt-0">
      <p aria-hidden="true" className="neofetch-cmd w-fit">
        <span className="text-accent">$</span> neofetch
      </p>
      <div className="neofetch-out mt-3 flex gap-4">
        <pre
          aria-hidden="true"
          className="hidden whitespace-pre text-accent sm:block"
        >
          {E3}
        </pre>
        <div>
          <p aria-hidden="true" className="font-bold text-accent">
            romain@ez3ki33l
          </p>
          <p aria-hidden="true">---------------</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3">
            {rows.map(({ label, value }) => (
              <div key={label} className="contents">
                <dt className="font-bold text-accent">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p aria-hidden="true">
            <span className="text-accent">███</span>
            <span className="text-foreground">███</span>
            <span className="text-dim">███</span>
            <span className="text-alert">███</span>
          </p>
        </div>
      </div>
    </div>
  );
}
