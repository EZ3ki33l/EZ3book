// Contenu de test : textes provisoires, pas encore branchés sur Discord ni GitHub.
const projects = [
  {
    name: "todo-list",
    text: "Todo-list web et mobile",
    href: "https://github.com/EZ3ki33l/todo-list",
  },
  {
    name: "Shoes-store",
    text: "My online shoes store",
    href: "https://github.com/EZ3ki33l/Shoes-store",
  },
  {
    name: "listing",
    text: "Description à écrire",
    href: "https://github.com/EZ3ki33l/listing",
  },
];

const sites = [
  { name: "listing", href: "https://listing-nu.vercel.app" },
  { name: "noel24", href: "https://noel24.vercel.app" },
];

function Section({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="border-t border-foreground/20 py-12">
      <div className="page-width">
        <h2 className="mb-6 text-2xl font-bold">
          {number} {"//"} {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

function Card({
  title,
  text,
  href,
}: {
  title: string;
  text?: string;
  href: string;
}) {
  return (
    <a
      href={href}
      rel="noopener noreferrer"
      className="block border border-foreground/30 p-4 hover:border-foreground"
    >
      <h3 className="font-bold">{title}</h3>
      {text && <p className="mt-2 text-foreground/70">{text}</p>}
    </a>
  );
}

const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4";
const button =
  "border border-foreground px-4 py-2 hover:bg-foreground hover:text-background";

export default function Home() {
  return (
    <>
      <section className="py-24">
        <div className="page-width">
          <h1 className="text-4xl font-bold md:text-6xl">EZ3ki33l</h1>
          <p className="mt-4 max-w-[60ch] text-lg">
            Développeur full-stack TypeScript, futur pentester.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="#projets" className={button}>
              Voir mes projets
            </a>
            <a href="#contact" className={button}>
              Me contacter
            </a>
          </div>
        </div>
      </section>

      <Section id="projets" number="01" title="PROJETS">
        <div className={grid}>
          {projects.map((p) => (
            <Card key={p.name} title={p.name} text={p.text} href={p.href} />
          ))}
        </div>
      </Section>

      <Section id="sites" number="02" title="SITES EN LIGNE">
        <div className={grid}>
          {sites.map((s) => (
            <Card key={s.name} title={s.name} text={s.href} href={s.href} />
          ))}
        </div>
      </Section>

      <Section id="certifications" number="03" title="CERTIFICATIONS">
        <p className="text-foreground/70">
          Certifications Google à renseigner.
        </p>
      </Section>

      <Section id="a-propos" number="04" title="À PROPOS">
        <p className="max-w-[80ch] text-foreground/70">
          Activités et passions à renseigner.
        </p>
      </Section>

      <Section id="securite" number="05" title="SÉCURITÉ DU SITE">
        <p className="max-w-[80ch] text-foreground/70">
          À venir : en-têtes, politique de sécurité et résultats des scans.
        </p>
      </Section>

      <Section id="contact" number="06" title="CONTACT">
        <p className="max-w-[80ch] text-foreground/70">
          Formulaire et clé PGP à venir.
        </p>
      </Section>
    </>
  );
}
