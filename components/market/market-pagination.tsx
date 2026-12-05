import { paginationWindow } from "@/lib/pagination";

export function MarketPagination({
  page,
  pageCount,
  hrefFor,
  label,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
  label: string;
}) {
  if (pageCount <= 1) return null;
  const pages = paginationWindow(page, pageCount);

  return (
    <nav
      aria-label={label}
      className="mt-6 flex items-center justify-center gap-1"
    >
      {page > 1 ? (
        <a
          href={hrefFor(page - 1)}
          className="btn btn-ghost h-9 min-h-0 px-3 text-[13.5px]"
        >
          Previous
        </a>
      ) : (
        <span
          aria-disabled="true"
          className="btn btn-ghost pointer-events-none h-9 min-h-0 px-3 text-[13.5px] text-muted"
        >
          Previous
        </span>
      )}
      {pages.map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-[13px] text-faint">
            …
          </span>
        ) : (
          <a
            key={item}
            href={hrefFor(item)}
            aria-current={item === page ? "page" : undefined}
            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-[13.5px] font-semibold ${
              item === page
                ? "bg-brand text-white"
                : "text-muted hover:bg-paper-deep hover:text-ink"
            }`}
          >
            {item}
          </a>
        ),
      )}
      {page < pageCount ? (
        <a
          href={hrefFor(page + 1)}
          className="btn btn-ghost h-9 min-h-0 px-3 text-[13.5px]"
        >
          Next
        </a>
      ) : (
        <span
          aria-disabled="true"
          className="btn btn-ghost pointer-events-none h-9 min-h-0 px-3 text-[13.5px] text-muted"
        >
          Next
        </span>
      )}
    </nav>
  );
}
