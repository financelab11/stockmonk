import { ArrowRight } from "lucide-react";

export function HomeSectionHeading({
  title,
  href,
  linkLabel = "View all",
  id,
  note,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  id?: string;
  note?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2
          id={id}
          className="text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink"
        >
          {title}
        </h2>
        {note && <span className="text-[13px] text-faint">{note}</span>}
      </div>
      {href && (
        <a
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-ink hover:underline"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-3" />
        </a>
      )}
    </div>
  );
}
