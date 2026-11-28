import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-4xl" aria-hidden>
        🥡
      </p>
      <h1 className="text-xl font-semibold text-stone-800">这页不存在</h1>
      <p className="text-sm text-stone-500">
        房间码输错了，或者饭局已经散场。回 {APP_NAME} 重新开一桌。
      </p>
      <Link
        href="/"
        className="rounded-full bg-stone-800 px-5 py-2 text-sm font-medium text-white"
      >
        回首页
      </Link>
    </main>
  );
}
