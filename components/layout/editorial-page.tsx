import type { ReactNode } from "react";
import { Disclaimer } from "@/components/ui/disclaimer";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd } from "@/lib/seo";

export function EditorialPage({
  section,
  title,
  dek,
  updated,
  children,
  toc,
  path,
}: {
  section: string;
  title: string;
  dek: string;
  updated?: string;
  children: ReactNode;
  toc?: Array<{ href: string; label: string }>;
  path: string;
}) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: section, path },
        ])}
      />
      <header className="container-page pt-4 pb-4 sm:pt-5">
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1.5 text-[13px] text-muted sm:flex"
        >
          <a href="/" className="hover:text-ink">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-ink">{section}</span>
        </nav>
        <h1 className="mt-1 max-w-3xl text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:mt-2 sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
          {dek}
        </p>
        {updated && (
          <p className="mt-2 text-[12.5px] text-faint">
            Last updated {updated}
          </p>
        )}
      </header>

      <div className="container-page max-w-[920px] pb-8">
        {toc && (
          <nav
            aria-label="On this page"
            className="mb-5 flex flex-wrap gap-1.5 border-y border-line py-2"
          >
            {toc.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="chip hover:border-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
        <div className="prose-editorial space-y-4 [&_h2]:mt-7 [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:text-[14px] [&_h3]:font-semibold [&_h3]:text-ink [&_li]:text-[14.5px] [&_li]:leading-relaxed [&_li]:text-ink-soft [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          {children}
        </div>
        <Disclaimer variant="boxed" className="mt-8" />
      </div>
    </>
  );
}
