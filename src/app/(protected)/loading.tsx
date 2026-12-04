export default function Loading() {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-10 w-64" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full" />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-28" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="skeleton h-72" />
        <div className="skeleton h-72" />
      </div>
    </main>
  );
}
