export type RepoMeta = {
  full_name: string;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  language: string | null;
  updated_at: string;
  default_branch: string;
  license?: { spdx_id?: string | null; name?: string | null } | null;
};

export type GitFile = { path: string; type: "blob" | "tree" };

export type RepoBundle = {
  repo: RepoMeta;
  readmeText: string;
  tree: GitFile[];
};

const memCache = new Map<string, { at: number; data: RepoBundle }>();
const TTL_MS = 15 * 60 * 1000; // 15 min

export function normRepo(input: string): string {
  const s = (input || "").trim();
  if (!s) return "";

  // Accept full URL
  if (s.startsWith("http")) {
    try {
      const u = new URL(s);
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
    } catch {
      // fall through
    }
  }

  return s
    .replace(/^github\.com\//i, "")
    .replace(/^\//, "")
    .replace(/\/$/, "");
}

function decodeBase64Universal(b64: string): string {
  if (!b64) return "";

  // Node runtime
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g: any = globalThis as any;
  if (typeof g.Buffer !== "undefined") {
    return g.Buffer.from(b64, "base64").toString("utf-8");
  }

  // Edge runtime (atob)
  if (typeof g.atob === "function") {
    const bin = g.atob(b64.replace(/\n/g, ""));
    // Convert binary string to UTF-8
    const bytes = Uint8Array.from(bin, (c: string) => c.charCodeAt(0));
    const dec = new TextDecoder("utf-8");
    return dec.decode(bytes);
  }

  return "";
}

async function gh<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-store",
  });

  if (res.status === 403) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    const reset = res.headers.get("x-ratelimit-reset");
    const resetAt = reset ? new Date(Number(reset) * 1000).toISOString() : "";
    throw new Error(
      `GitHub rate limit hit. remaining=${remaining ?? "?"} reset=${resetAt || "?"}`
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`GitHub fetch failed: ${res.status} ${text}`);
  }

  return (await res.json()) as T;
}

export async function fetchRepoBundle(rawRepo: string): Promise<{ repoKey: string; bundle: RepoBundle }> {
  const repoKey = normRepo(rawRepo);
  if (!repoKey || !repoKey.includes("/")) throw new Error("Invalid repo. Use owner/repo or a GitHub URL.");

  const cached = memCache.get(repoKey);
  if (cached && Date.now() - cached.at < TTL_MS) return { repoKey, bundle: cached.data };

  const repo = await gh<RepoMeta>(`https://api.github.com/repos/${repoKey}`);

  // README (optional)
  let readmeText = "";
  try {
    const readme = await gh<{ content: string }>(`https://api.github.com/repos/${repoKey}/readme`);
    readmeText = decodeBase64Universal(readme.content || "");
  } catch {
    readmeText = "";
  }

  // Tree (best signal, 1 call)
  const branch = repo.default_branch || "main";
  const ref = await gh<{ object: { sha: string } }>(
    `https://api.github.com/repos/${repoKey}/git/ref/heads/${encodeURIComponent(branch)}`
  );
  const sha = ref.object.sha;

  const treeResp = await gh<{ tree: { path: string; type: "blob" | "tree" }[] }>(
    `https://api.github.com/repos/${repoKey}/git/trees/${sha}?recursive=1`
  );

  const bundle: RepoBundle = {
    repo,
    readmeText,
    tree: (treeResp.tree || []).map((x) => ({ path: x.path, type: x.type })),
  };

  memCache.set(repoKey, { at: Date.now(), data: bundle });
  return { repoKey, bundle };
}
