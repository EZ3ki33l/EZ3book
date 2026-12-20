const PRE =
  "max-w-full overflow-hidden whitespace-pre leading-tight text-accent";

export function AsciiBlock({
  wide,
  narrow,
  label,
}: {
  wide: string;
  narrow: string;
  label: string;
}) {
  return (
    <div>
      <span className="sr-only">{label}</span>
      <pre aria-hidden="true" className={`${PRE} hidden sm:block`}>
        {wide}
      </pre>
      <pre aria-hidden="true" className={`${PRE} sm:hidden`}>
        {narrow}
      </pre>
    </div>
  );
}
