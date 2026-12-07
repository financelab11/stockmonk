export default function AlphaLoading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading Alpha recommendations</span>
      <div className="skeleton h-3 w-28" />
      <div className="skeleton mt-4 h-12 w-48" />
      <div className="skeleton mt-3 h-4 w-full max-w-xl" />
      <div className="skeleton mt-2 h-3 w-full max-w-2xl" />
      <div className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="border border-line p-3.5">
            <div className="skeleton h-2.5 w-24" />
            <div className="skeleton mt-3 h-6 w-20" />
            <div className="skeleton mt-3 h-2.5 w-full" />
          </div>
        ))}
      </div>
      <div className="mt-8 space-y-4">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="border border-line p-4">
            <div className="flex items-center gap-3">
              <div className="skeleton size-10" />
              <div className="flex-1">
                <div className="skeleton h-4 w-48" />
                <div className="skeleton mt-2 h-3 w-32" />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }, (_, cell) => (
                <div key={cell}>
                  <div className="skeleton h-2.5 w-16" />
                  <div className="skeleton mt-2 h-5 w-20" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
