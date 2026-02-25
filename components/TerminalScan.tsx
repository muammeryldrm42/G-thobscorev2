"use client";

import { AnimatePresence, motion } from "framer-motion";

export function TerminalScan({ show, lines }: { show: boolean; lines?: string[] }) {
  const defaultLines = [
    "Scanning file tree…",
    "Checking structure hygiene…",
    "Measuring modern tooling signals…",
    "Analyzing README density…",
    "Computing vibe score…",
    "Generating badges…",
    "Packaging dopamine…",
  ];

  const list = lines && lines.length ? lines : defaultLines;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          className="w-full max-w-3xl mt-7 rounded-2xl border border-neonP/40 bg-black/60 backdrop-blur p-5 shadow-neonP"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="h-2.5 w-2.5 rounded-full bg-neonG" />
            <span className="h-2.5 w-2.5 rounded-full bg-neonP" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/30" />
            <span className="ml-2 text-xs text-white/60 font-terminal">VIBE TERMINAL</span>
          </div>

          <div className="font-terminal text-sm text-neonG space-y-1">
            {list.map((t, i) => (
              <motion.div
                key={t}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.16 }}
              >
                <span className="text-white/40">$</span> {t}
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: list.length * 0.16 + 0.2 }}
              className="text-neonP"
            >
              done ✔
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
