"use client";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-6 text-red-200">
      <h2 className="text-lg font-semibold text-white">Failed to load page</h2>
      <p className="mt-2 text-sm">{error.message}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-lg border border-red-800 px-3 py-1.5 text-sm hover:bg-red-950/40"
      >
        Retry
      </button>
    </div>
  );
}
