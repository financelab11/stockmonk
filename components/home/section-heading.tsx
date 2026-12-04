import { ArrowRight } from "lucide-react";

export function HomeSectionHeading({
  title,
  href,
  linkLabel = "View all",
  id,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  id?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <h2
        id={id}
        className="display text-[26px] leading-tight tracking-[-0.025em] text-graphite sm:text-[31px]"
      >
        {title}
      </h2>
      {href && (
        <a
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-steel hover:text-graphite"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-3" />
        </a>
      )}
    </div>
  );
}
