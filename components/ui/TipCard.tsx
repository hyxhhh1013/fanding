"use client";

import { useEffect, useState } from "react";
import { buildAlmanac, type AlmanacInput } from "@/lib/constants";

export function TipCard({ input }: { input?: AlmanacInput }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { yi, ji, he } = mounted ? buildAlmanac(input) : { yi: "…", ji: "…", he: "…" };

  return (
    <div className="tip-card px-4 py-3 text-sm leading-relaxed border-2 border-[var(--ink)] bg-[var(--surface-muted)] shadow-[4px_4px_0px_#09090B]">
      <p className="mb-2 text-xs font-black uppercase text-[var(--ink)] bg-[var(--gold)] inline-block px-2 border-2 border-[var(--ink)]">今日饭运</p>
      <p className="text-[var(--ink)] font-bold">
        <span className="font-black text-[var(--green)] mr-1">宜</span> {yi}
      </p>
      <p className="mt-1 text-[var(--ink)] font-bold">
        <span className="font-black text-[var(--accent)] mr-1">忌</span> {ji}
      </p>
      <p className="mt-2 border-t-2 border-[var(--ink)] pt-2 text-xs font-black uppercase text-[var(--ink-secondary)]">
        推荐：{he}
      </p>
    </div>
  );
}
