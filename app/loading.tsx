export default function Loading() {
  return (
    <div className="container-page py-8">
      <div className="skeleton h-7 w-52" />
      <div className="skeleton mt-3 h-3 w-full max-w-xl" />
      <div className="mt-6 border border-line">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <div key={index} className="border-b border-line p-3 last:border-b-0">
            <div className="skeleton h-8 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
