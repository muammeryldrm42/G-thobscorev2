"use client";

import { motion } from "framer-motion";

export function BadgePill({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.02 }}
      className="group relative rounded-full border border-neonG/30 bg-neonG/10 px-4 py-2 text-sm text-neonG"
    >
      <span className="font-semibold text-neonG">{title}</span>
      <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-2 w-60 -translate-x-1/2 rounded-xl border border-neonP/30 bg-black/80 p-3 text-xs text-white/80 opacity-0 shadow-neonG backdrop-blur transition group-hover:opacity-100">
        {subtitle}
      </div>
    </motion.div>
  );
}
