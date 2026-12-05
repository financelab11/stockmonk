import { ArrowRight } from "lucide-react";

export function SectionHeader({
  title,
  description,
  href,
  linkLabel = "View all",
  align = "left",
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${
        align === "center" ? "text-center sm:text-center" : ""
      }`}
    >
      <div className={align === "center" ? "mx-auto max-w-2xl" : "max-w-2xl"}>
        <h2 className="display text-[30px] leading-[1.1] tracking-[-0.025em] text-ink sm:text-[36px]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-xl text-[15.5px] leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {href && (
        <a
          href={href}
          className="inline-flex items-center gap-1.5 self-start text-[14px] font-semibold text-brand hover:text-brand-deep sm:self-auto"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      )}
    </div>
  );
}
