"use client";

import { motion } from "framer-motion";

export function SignalBars({ signals }: { signals: Record<string, number> }) {
  return (
    <div className="space-y-3 text-sm">
      {Object.entries(signals).map(([k, v]) => (
        <div key={k}>
          <div className="flex justify-between text-white/70">
            <span className="capitalize">{k}</span>
            <span>{v}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(0, Math.min(100, v))}%` }}
              transition={{ duration: 0.8 }}
              className="h-2 rounded-full bg-neonP/80"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
