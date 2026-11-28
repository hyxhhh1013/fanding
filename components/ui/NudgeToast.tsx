"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { RoomNudge } from "@/lib/types";

export function NudgeToast({
  nudges,
  playerId,
}: {
  nudges: RoomNudge[];
  playerId: string | null;
}) {
  const seen = useRef<Set<string>>(new Set());
  const [toast, setToast] = useState<RoomNudge | null>(null);

  useEffect(() => {
    if (!playerId) return;
    for (const n of nudges) {
      if (n.to_player_id !== playerId) continue;
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      setToast(n);
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [nudges, playerId]);

  return (
    <AnimatePresence>
      {toast ? (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12 }}
          className="nudge-toast fixed left-4 right-4 top-4 z-50 mx-auto max-w-md border-[3px] border-[var(--ink)] bg-[var(--gold)] px-4 py-3 shadow-[4px_4px_0_var(--ink)]"
        >
          <p className="text-xs font-black uppercase text-[var(--ink-secondary)]">
            {toast.from_nickname} 戳了你
          </p>
          <p className="mt-1 text-sm font-bold">{toast.message}</p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
