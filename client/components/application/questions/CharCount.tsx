/** Live "42 / 150 characters" counter; turns to the error colour once over the limit. */
export function CharCount({ id, text, max }: { id: string; text: string; max: number }) {
  const count = text.trim().length;
  const over = count > max;
  return (
    <p
      id={id}
      className={`shrink-0 text-sm leading-[1.35] tabular-nums ${over ? "font-semibold text-tn-error" : "text-tn-muted"}`}
    >
      {count} / {max} characters
      {over && <span className="sr-only"> (over the limit)</span>}
    </p>
  );
}
