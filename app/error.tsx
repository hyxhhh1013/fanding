"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-4xl" aria-hidden>
        🍜
      </p>
      <h1 className="text-xl font-semibold text-stone-800">饭神打了个盹</h1>
      <p className="text-sm text-stone-500">
        {error.message || "页面出了点问题，刷新或回首页试试。"}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white"
        >
          再试一次
        </button>
        <Link
          href="/"
          className="rounded-full border border-stone-300 px-5 py-2 text-sm font-medium text-stone-700"
        >
          回首页
        </Link>
      </div>
    </main>
  );
}
