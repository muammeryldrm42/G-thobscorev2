import type { GitFile, RepoBundle } from "./github";

export type Signals = {
  cleanliness: number;
  modernity: number;
  documentation: number;
  social: number;
  health: number;
};

export type Badge = { title: string; subtitle: string };

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function logScore(x: number) {
  // gentle log scaling to avoid stars dominating
  return clamp(25 * Math.log10(x + 1) * 4);
}

function hasAny(paths: Set<string>, candidates: string[]) {
  return candidates.some((c) => paths.has(c));
}

function countExt(files: GitFile[], exts: string[]) {
  const lower = exts.map((e) => e.toLowerCase());
  let c = 0;
  for (const f of files) {
    if (f.type !== "blob") continue;
    const p = f.path.toLowerCase();
    if (lower.some((e) => p.endsWith(e))) c++;
  }
  return c;
}

function depthStats(files: GitFile[]) {
  const depths = files
    .filter((f) => f.type === "blob")
    .map((f) => f.path.split("/").length - 1);
  depths.sort((a, b) => a - b);
  const median = depths.length ? depths[Math.floor(depths.length / 2)] : 0;
  const max = depths.length ? depths[depths.length - 1] : 0;
  return { median, max, count: depths.length };
}

function weirdNamePenalty(files: GitFile[]) {
  let hits = 0;
  for (const f of files) {
    if (f.type !== "blob") continue;
    const base = f.path.split("/").pop()!.toLowerCase();
    if (/(final|last|new)[-_ ]?(final|v\d+|\d+)?/.test(base)) hits++;
    if (/\(\d+\)\./.test(base)) hits++;
    if (/aaaa|asdf|test123|temp/.test(base)) hits++;
  }
  return hits;
}

function readmeQuality(readme: string) {
  const t = (readme || "").trim();
  if (!t) return 0;

  const len = t.length;
  const hasH = /(^|\n)#{1,3}\s+\w+/m.test(t);
  const hasInstall = /install|getting started|setup/i.test(t);
  const hasUsage = /usage|examples?|how to/i.test(t);
  const hasContrib = /contributing|contribution/i.test(t);
  const hasLicense = /license/i.test(t);
  const codeBlocks = (t.match(/```/g) || []).length / 2;

  let score = 18;
  score += clamp((len / 1400) * 50, 0, 50);
  score += hasH ? 10 : 0;
  score += hasInstall ? 8 : 0;
  score += hasUsage ? 8 : 0;
  score += hasContrib ? 4 : 0;
  score += hasLicense ? 6 : 0;
  score += clamp(codeBlocks * 3, 0, 10);

  return clamp(score);
}

function repoHealth(updated_at: string, openIssues: number) {
  const updated = new Date(updated_at).getTime();
  const days = (Date.now() - updated) / (1000 * 60 * 60 * 24);

  let score = 60;
  if (days < 14) score += 25;
  else if (days < 60) score += 15;
  else if (days < 180) score += 5;
  else score -= 15;

  if (openIssues > 200) score -= 10;
  else if (openIssues > 50) score -= 5;

  return clamp(score);
}

export function computeAll(bundle: RepoBundle) {
  const files = bundle.tree || [];
  const paths = new Set(files.map((f) => f.path));

  const { median, max, count } = depthStats(files);
  const weird = weirdNamePenalty(files);

  const hasSrc = hasAny(paths, ["src", "app", "packages"]);
  const hasTests = hasAny(paths, ["test", "tests", "__tests__"]);
  const hasDocs = hasAny(paths, ["docs"]);
  const hasCI = hasAny(paths, [".github/workflows", ".gitlab-ci.yml"]);
  const hasLint = hasAny(paths, [
    ".eslintrc",
    ".eslintrc.js",
    ".eslintrc.cjs",
    ".eslintrc.json",
    ".prettierrc",
    ".prettierrc.json",
    ".prettierrc.js",
  ]);

  const tsFiles = countExt(files, [".ts", ".tsx"]);
  const jsFiles = countExt(files, [".js", ".jsx"]);
  const hasTS = hasAny(paths, ["tsconfig.json"]) || tsFiles > 0;

  const hasModernConfig =
    hasAny(paths, [
      "next.config.js",
      "next.config.mjs",
      "next.config.ts",
      "vite.config.ts",
      "vite.config.js",
    ]) || hasAny(paths, ["turbo.json", "pnpm-lock.yaml", "bun.lockb"]);

  // CLEANLINESS
  let clean = 45;
  clean += hasSrc ? 20 : 0;
  clean += hasTests ? 15 : 0;
  clean += hasDocs ? 8 : 0;
  clean += hasLint ? 8 : 0;

  if (median <= 3) clean += 6;
  if (max >= 10) clean -= 6;
  if (count < 15) clean -= 6;
  clean -= clamp(weird * 2, 0, 18);
  clean = clamp(clean);

  // MODERNITY
  let modern = 35;
  modern += hasTS ? 25 : 0;
  modern += hasModernConfig ? 18 : 0;
  modern += hasCI ? 10 : 0;
  modern += hasLint ? 7 : 0;

  // small bonus for TS dominance
  if (hasTS && tsFiles > jsFiles && tsFiles > 10) modern += 5;

  const lowerReadme = (bundle.readmeText || "").toLowerCase();
  if (lowerReadme.includes("jquery") || lowerReadme.includes("bower")) modern -= 10;
  modern = clamp(modern);

  // DOCUMENTATION
  const doc = readmeQuality(bundle.readmeText || "");

  // SOCIAL
  const stars = bundle.repo.stargazers_count || 0;
  const forks = bundle.repo.forks_count || 0;
  const social = clamp(0.7 * logScore(stars) + 0.3 * logScore(forks));

  // HEALTH
  const health = repoHealth(bundle.repo.updated_at, bundle.repo.open_issues_count || 0);

  const signals: Signals = {
    cleanliness: Math.round(clean),
    modernity: Math.round(modern),
    documentation: Math.round(doc),
    social: Math.round(social),
    health: Math.round(health),
  };

  // Final score: quality first, social capped influence
  const score =
    0.30 * signals.cleanliness +
    0.30 * signals.modernity +
    0.20 * signals.documentation +
    0.15 * signals.social +
    0.05 * signals.health;

  return { score: Math.round(clamp(score)), signals };
}

export function pickBadges(signals: Signals): Badge[] {
  const c = [
    {
      key: "clean",
      w: signals.cleanliness,
      title: "Clean Coder",
      subtitle: "Structure signals look tidy (src/tests/lint).",
    },
    {
      key: "modern",
      w: signals.modernity,
      title: "Modernist",
      subtitle: "Modern tooling vibes detected (TS/Next/Vite/CI).",
    },
    {
      key: "doc",
      w: signals.documentation,
      title: "Doc Wizard",
      subtitle: "README has real substance (setup/usage/examples).",
    },
    {
      key: "social",
      w: signals.social,
      title: "Star Magnet",
      subtitle: "The crowd noticed (stars/forks are healthy).",
    },
    {
      key: "health",
      w: signals.health,
      title: "Ship-It Energy",
      subtitle: "Recent activity suggests momentum.",
    },
  ].sort((a, b) => b.w - a.w);

  const out: Badge[] = [];
  for (const it of c) {
    if (out.length >= 3) break;
    if (it.key === "doc" && signals.documentation < 25) continue;
    out.push({ title: it.title, subtitle: it.subtitle });
  }
  while (out.length < 3) out.push({ title: "Builder Vibes", subtitle: "Keep shipping." });
  return out.slice(0, 3);
}
