import type { Config } from "tailwindcss";

export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        space: "#05060a",
        neonP: "#a855f7",
        neonG: "#22c55e"
      },
      boxShadow: {
        neonP: "0 0 60px rgba(168, 85, 247, 0.18)",
        neonG: "0 0 60px rgba(34, 197, 94, 0.12)",
      }
    },
  },
  plugins: [],
} satisfies Config;
