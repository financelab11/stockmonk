"use client";

import { RotateCcw } from "lucide-react";

export default function AlphaError({ reset }: { reset: () => void }) {
  return (
    <div className="container-page py-16">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
        Alpha
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-ink">
        The recommendation archive could not be loaded
      </h1>
      <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-muted">
        The Alpha data files may be mid-refresh. No recommendation or report has
        been changed. Retry the request, or return to the research library if the
        problem continues.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => reset()} className="btn btn-primary">
          <RotateCcw aria-hidden="true" className="size-3.5" />
          Retry
        </button>
        <a href="/discover" className="btn btn-quiet">
          Research library
        </a>
      </div>
    </div>
  );
}
