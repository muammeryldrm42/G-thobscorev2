"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TerminalScan } from "@/components/TerminalScan";
import { NeonRing } from "@/components/NeonRing";
import { BadgePill } from "@/components/BadgePill";
import { SignalBars } from "@/components/SignalBars";

type Result = {
  repo: {
    full_name: string;
    stars: number;
    forks: number;
    watchers: number;
    issues: number;
    language: string | null;
    license: string | null;
    updated_at: string;
  };
  signals: {
    cleanliness: number;
    modernity: number;
    documentation: number;
    social: number;
    health: number;
  };
  score: number;
  badges: { title: string; subtitle: string }[];
  commentary: string;
  error?: string;
  detail?: string;
};

function getRepoFromUrl() {
  if (typeof window === "undefined") return "";
  const u = new URL(window.location.href);
  return (u.searchParams.get("repo") || "").trim();
}

function setRepoToUrl(repo: string) {
  const u = new URL(window.location.href);
  if (repo) u.searchParams.set("repo", repo);
  else u.searchParams.delete("repo");
  window.history.replaceState({}, "", u.toString());
}

function normalizeInput(s: string) {
  const v = s.trim();
  if (!v) return "";
  return v;
}

function safeLocalStorageGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalStorageSet(key: string, val: string) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

export default function ClientPage() {
  const [repo, setRepo] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string>("");
  const [recent, setRecent] = useState<string[]>([]);

  const cacheKey = useMemo(() => {
    const k = repo.trim().toLowerCase();
    return k ? `pov_cache_${k}` : "";
  }, [repo]);

  useEffect(() => {
    const urlRepo = getRepoFromUrl();
    if (urlRepo) setRepo(urlRepo);

    const r = safeLocalStorageGet("pov_recent");
    if (r) {
      try {
        setRecent(JSON.parse(r));
      } catch {
        setRecent([]);
      }
    }
  }, []);

  useEffect(() => {
    setErr("");
  }, [repo]);

  async function analyze(force = false) {
    const input = normalizeInput(repo);
    if (!input) {
      setErr("Paste a repo like owner/repo or a GitHub URL.");
      return;
    }

    setRepoToUrl(input);

    // client cache first
    if (!force && cacheKey) {
      const cached = safeLocalStorageGet(cacheKey);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as Result;
          setRes(parsed);
        } catch {
          // ignore
        }
      }
    }

    setLoading(true);
    setErr("");

    const r = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo: input }),
    });

    const data = (await r.json().catch(() => ({}))) as Result;
    setLoading(false);

    if (!r.ok || (data as any).error) {
      setRes(null);
      setErr(data.error || "Analyze failed.");
      return;
    }

    setRes(data);
    if (cacheKey) safeLocalStorageSet(cacheKey, JSON.stringify(data));

    // update recent
    const next = [data.repo.full_name, ...recent.filter((x) => x !== data.repo.full_name)].slice(0, 6);
    setRecent(next);
    safeLocalStorageSet("pov_recent", JSON.stringify(next));
  }

  // Auto-analyze if repo came from URL
  useEffect(() => {
    const urlRepo = getRepoFromUrl();
    if (urlRepo) {
      // small delay to allow hydration
      const t = setTimeout(() => analyze(false), 120);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shareText = res
    ? `Proof of Vibe: ${res.repo.full_name} scored ${res.score}/100 🟣🟢 #ProofOfVibe`
    : "";

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const xShare = res
    ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`
    : "#";

  const ogPreview = res ? `/api/og?repo=${encodeURIComponent(res.repo.full_name)}` : "";

  const evidence = res
    ? [
        { k: "Cleanliness", v: res.signals.cleanliness, hint: "Folder structure + lint/test signals" },
        { k: "Modernity", v: res.signals.modernity, hint: "TS/tooling/CI signals" },
        { k: "Documentation", v: res.signals.documentation, hint: "README depth + sections" },
        { k: "Social", v: res.signals.social, hint: "Log-scaled stars/forks" },
        { k: "Health", v: res.signals.health, hint: "Recency + issue pressure" },
      ]
    : [];

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-5 py-16">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-neonP/30 bg-neonP/10 px-4 py-2 text-xs text-neonP">
            <span className="h-2 w-2 rounded-full bg-neonG" />
            Proof of Vibe · Pro
          </div>

          <h1 className="mt-6 text-4xl md:text-5xl font-extrabold tracking-tight">
            Repo Vibes. <span className="text-neonP">Quantified.</span>
          </h1>
          <p className="mt-3 text-white/70">
            Zero-cost heuristic analysis using GitHub public data (repo + README + tree) — now with shareable OG images.
          </p>

          <div className="mt-10 flex flex-col items-center gap-4">
            <div className="w-full max-w-3xl">
              <div className="relative">
                <input
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="Paste your GitHub Repo Link (e.g., owner/repo)"
                  className="w-full rounded-2xl border border-neonP/30 bg-black/40 px-5 py-4 text-center text-lg outline-none backdrop-blur focus:border-neonG/50 focus:ring-2 focus:ring-neonG/30 shadow-neonP"
                />
                <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-white/5" />
              </div>

              {err && <div className="mt-3 text-sm text-red-300">{err}</div>}

              {recent.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-white/60">
                  <span className="mr-2">Recent:</span>
                  {recent.map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setRepo(r);
                        setTimeout(() => analyze(false), 0);
                      }}
                      className="rounded-full border border-white/10 bg-black/30 px-3 py-1 hover:border-neonP/30 hover:bg-black/40"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => analyze(false)}
                disabled={loading}
                className="rounded-2xl bg-neonG px-8 py-4 font-bold text-black transition hover:opacity-90 disabled:opacity-60"
              >
                {loading ? "Analyzing…" : "Analyze Vibe"}
              </button>

              <button
                onClick={() => analyze(true)}
                disabled={loading}
                className="rounded-2xl border border-neonP/30 bg-neonP/10 px-6 py-4 text-sm text-neonP hover:bg-neonP/15 disabled:opacity-60"
              >
                Force refresh
              </button>
            </div>
          </div>
        </div>

        <TerminalScan show={loading} />

        {res && (
          <motion.section
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 rounded-3xl border border-neonP/20 bg-black/40 p-7 shadow-neonG backdrop-blur"
          >
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-sm text-white/60">Repository</div>
                <div className="text-2xl md:text-3xl font-bold text-neonP">{res.repo.full_name}</div>
                <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/70">
                  <span>⭐ {res.repo.stars}</span>
                  <span>🍴 {res.repo.forks}</span>
                  <span>👀 {res.repo.watchers}</span>
                  <span>🐛 {res.repo.issues}</span>
                  <span>🧠 {res.repo.language || "Unknown"}</span>
                  <span>📄 {res.repo.license || "No license"}</span>
                </div>
                <div className="mt-2 text-xs text-white/50">
                  Updated: {new Date(res.repo.updated_at).toLocaleString()}
                </div>
              </div>

              <NeonRing value={res.score} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {res.badges.map((b) => (
                <BadgePill key={b.title} title={b.title} subtitle={b.subtitle} />
              ))}
            </div>

            <div className="mt-7 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-black/40 p-5">
                <div className="text-sm text-white/60">Vibe Analysis</div>
                <div className="mt-2 text-white/80">{res.commentary}</div>

                <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4">
                  <div className="text-xs text-white/60 mb-2">Why this score?</div>
                  <div className="space-y-2 text-sm">
                    {evidence.map((e) => (
                      <div key={e.k} className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-white/80">{e.k}</div>
                          <div className="text-xs text-white/50">{e.hint}</div>
                        </div>
                        <div className="font-terminal text-neonG">{e.v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/40 p-5">
                <div className="text-sm text-white/60">Score Breakdown</div>
                <div className="mt-3">
                  <SignalBars signals={res.signals} />
                </div>

                <div className="mt-5">
                  <div className="text-sm text-white/60">Share image (OG preview)</div>
                  <div className="mt-2 overflow-hidden rounded-2xl border border-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ogPreview} alt="OG preview" className="w-full" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={xShare}
                target="_blank"
                className="rounded-2xl border border-neonG/30 bg-neonG/10 px-5 py-3 text-sm text-neonG hover:bg-neonG/15"
              >
                Share on X
              </a>

              <button
                onClick={() => navigator.clipboard.writeText(shareText)}
                className="rounded-2xl border border-neonP/30 bg-neonP/10 px-5 py-3 text-sm text-neonP hover:bg-neonP/15"
              >
                Copy share text
              </button>

              <button
                onClick={() => navigator.clipboard.writeText(shareUrl)}
                className="rounded-2xl border border-white/10 bg-black/30 px-5 py-3 text-sm text-white/70 hover:bg-black/40"
              >
                Copy share link
              </button>
            </div>
          </motion.section>
        )}

        <div className="mt-12 text-center text-xs text-white/45">
          Tip: share the link with <span className="text-white/70 font-terminal">?repo=owner/repo</span> — OG image is generated server-side.
        </div>
      </div>
    </main>
  );
}
