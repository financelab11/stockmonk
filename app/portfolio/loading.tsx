export default function PortfolioLoading() {
  return (
    <div aria-busy="true" aria-label="Loading portfolios">
      <div className="container-page pt-5 pb-4">
        <div className="skeleton h-3 w-36" />
        <div className="skeleton mt-3 h-8 w-full max-w-xl" />
        <div className="skeleton mt-2 h-3 w-full max-w-2xl" />
        <div className="mt-3 flex gap-2">
          <div className="skeleton h-8 w-32" />
          <div className="skeleton h-8 w-24" />
        </div>
      </div>
      <div className="container-page py-6">
        <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="skeleton h-6 w-48" />
            <div className="skeleton mt-2 h-3 w-64" />
          </div>
          <div className="skeleton h-9 w-full sm:w-72" />
        </div>
        <div className="mt-4 flex gap-2 overflow-hidden">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="skeleton h-8 w-24 shrink-0"
            />
          ))}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card h-64 p-4">
              <div className="flex gap-3">
                <div className="skeleton size-10" />
                <div className="flex-1">
                  <div className="skeleton h-2.5 w-20" />
                  <div className="skeleton mt-2 h-4 w-40" />
                </div>
              </div>
              <div className="skeleton mt-3 h-3 w-full" />
              <div className="skeleton mt-2 h-3 w-4/5" />
              <div className="skeleton mt-4 h-14 w-full" />
              <div className="skeleton mt-3 h-2.5 w-2/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
