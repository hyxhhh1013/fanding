"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect } from "react";
import { playVeto } from "@/lib/audio";

export function VetoStamp({ show, onDone }: { show: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!show) return;
    playVeto();
    const timer = setTimeout(onDone, 1400);
    return () => clearTimeout(timer);
  }, [show, onDone]);

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6"
        >
          <motion.div
            initial={{ scale: 2.5, rotate: -15, opacity: 0 }}
            animate={{ scale: 1, rotate: -8, opacity: 1 }}
            exit={{ scale: 1.2, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 18, mass: 1.2 }}
            className="rounded-none border-[8px] border-[var(--accent)] bg-[var(--surface)] px-10 py-8 text-center shadow-[12px_12px_0px_#A3262A]"
          >
            <motion.p
              initial={{ y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="text-6xl font-black uppercase tracking-widest text-[var(--accent)]"
            >
              打回重选
            </motion.p>
            <motion.p
              initial={{ y: 4, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-4 border-t-4 border-[var(--accent)] pt-3 text-lg font-black uppercase text-[var(--ink)]"
            >
              饭神记小本本上了
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-1 text-sm font-bold uppercase text-[var(--ink-secondary)]"
            >
              否决权已消耗 · 引擎重启中
            </motion.p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
