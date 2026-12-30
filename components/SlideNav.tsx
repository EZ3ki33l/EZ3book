import { SlideLink } from "./SlideLink";

type Panel = { id: string; label: string };

// Bas d'un panneau de `.slider` : boutons nommés vers ses voisins, et sa position entre les deux.
export function SlideNav({
  previous,
  next,
  position,
}: {
  previous?: Panel;
  next?: Panel;
  position?: string;
}) {
  const button =
    "inline-flex max-w-full items-center gap-3 border border-foreground px-4 py-2 hover:bg-foreground hover:text-background";
  return (
    <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
      <div className="min-w-0">
        {previous && (
          <SlideLink href={`#${previous.id}`} className={button}>
            <span aria-hidden="true">←</span>
            <span className="truncate">{previous.label}</span>
          </SlideLink>
        )}
      </div>
      <p className="text-foreground/70">{position}</p>
      <div className="min-w-0 text-right">
        {next && (
          <SlideLink href={`#${next.id}`} className={button}>
            <span className="truncate">{next.label}</span>
            <span aria-hidden="true">→</span>
          </SlideLink>
        )}
      </div>
    </div>
  );
}
