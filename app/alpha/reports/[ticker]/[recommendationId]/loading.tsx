export default function AlphaReportLoading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading Alpha report</span>
      <div className="skeleton h-3 w-24" />
      <div className="mt-5 flex items-center gap-3">
        <div className="skeleton size-12" />
        <div className="flex-1">
          <div className="skeleton h-9 w-full max-w-md" />
          <div className="skeleton mt-2 h-3 w-40" />
        </div>
      </div>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton h-8 w-48" />
      </div>
      <div className="skeleton mt-5 h-20 w-full" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[190px_minmax(0,1fr)]">
        <div className="hidden space-y-2 lg:block">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="skeleton h-3 w-32" />
          ))}
        </div>
        <div className="space-y-6">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index}>
              <div className="skeleton h-6 w-56" />
              <div className="skeleton mt-3 h-3 w-full" />
              <div className="skeleton mt-2 h-3 w-full" />
              <div className="skeleton mt-2 h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
