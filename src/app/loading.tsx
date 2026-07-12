export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status">
      <span className="sr-only">Loading Salon727…</span>
      <span
        aria-hidden="true"
        className="font-serif text-2xl font-semibold tracking-tight"
      >
        Salon<span className="text-rose animate-pulse italic">727</span>
      </span>
    </div>
  );
}
