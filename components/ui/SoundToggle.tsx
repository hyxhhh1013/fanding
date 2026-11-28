"use client";

import { useEffect, useState } from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { setSoundEnabled } from "@/lib/audio";

export function SoundToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(localStorage.getItem(STORAGE_KEYS.soundEnabled) !== "0");
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    setSoundEnabled(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`text-xs font-bold text-[var(--ink-muted)] underline-offset-2 hover:underline ${className}`}
      aria-pressed={on}
    >
      {on ? "音效开" : "音效关"}
    </button>
  );
}
