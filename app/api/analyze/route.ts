import { NextResponse } from "next/server";
import { fetchRepoBundle } from "@/lib/github";
import { computeAll, pickBadges } from "@/lib/scoring";
import { vibeCommentary } from "@/lib/vibe";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const repo = String(body.repo || "");

    const { bundle } = await fetchRepoBundle(repo);

    const { score, signals } = computeAll(bundle);
    const badges = pickBadges(signals);
    const commentary = vibeCommentary(score, signals);

    return NextResponse.json({
      repo: {
        full_name: bundle.repo.full_name,
        stars: bundle.repo.stargazers_count,
        forks: bundle.repo.forks_count,
        watchers: bundle.repo.watchers_count,
        issues: bundle.repo.open_issues_count,
        language: bundle.repo.language,
        license: bundle.repo.license?.spdx_id || null,
        updated_at: bundle.repo.updated_at,
      },
      signals,
      score,
      badges,
      commentary,
    });
  } catch (e: any) {
    const msg = typeof e?.message === "string" ? e.message : "Analyze failed.";
    const isRate = msg.toLowerCase().includes("rate limit");

    return NextResponse.json(
      {
        error: isRate
          ? "GitHub rate limit hit (unauth). Try again later."
          : "Repo not found or GitHub error.",
        detail: msg,
      },
      { status: isRate ? 429 : 400 }
    );
  }
}
