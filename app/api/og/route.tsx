import { ImageResponse } from "next/og";
import { fetchRepoBundle, normRepo } from "@/lib/github";
import { computeAll, pickBadges } from "@/lib/scoring";

export const runtime = "edge";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = String(searchParams.get("repo") || "");
  const repoKey = normRepo(raw);

  if (!repoKey || !repoKey.includes("/")) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            background: "linear-gradient(180deg,#05060a 0%,#060814 100%)",
            color: "white",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 42,
            fontWeight: 800,
          }}
        >
          Proof of Vibe — invalid repo
        </div>
      ),
      { width: 1200, height: 630 }
    );
  }

  try {
    const { bundle } = await fetchRepoBundle(repoKey);
    const { score, signals } = computeAll(bundle);
    const badges = pickBadges(signals).slice(0, 3);

    const s = clamp(score);

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            padding: 56,
            background:
              "radial-gradient(1100px 600px at 20% 10%, rgba(168,85,247,0.24), transparent 60%)," +
              "radial-gradient(900px 500px at 80% 20%, rgba(34,197,94,0.18), transparent 60%)," +
              "linear-gradient(180deg,#05060a 0%,#060814 100%)",
            color: "white",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 22, opacity: 0.8 }}>Proof of Vibe</div>
              <div style={{ fontSize: 44, fontWeight: 900, letterSpacing: "-0.02em" }}>
                {bundle.repo.full_name}
              </div>
              <div style={{ fontSize: 20, opacity: 0.75, display: "flex", gap: 18 }}>
                <span>⭐ {bundle.repo.stargazers_count}</span>
                <span>🍴 {bundle.repo.forks_count}</span>
                <span>🧠 {bundle.repo.language || "Unknown"}</span>
                <span>📄 {bundle.repo.license?.spdx_id || "No license"}</span>
              </div>
            </div>

            <div
              style={{
                width: 220,
                height: 220,
                borderRadius: 999,
                border: "10px solid rgba(255,255,255,0.10)",
                boxShadow: "0 0 60px rgba(168,85,247,0.24)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 999,
                  border: "10px solid rgba(168,85,247,0.75)",
                  maskImage: `conic-gradient(#000 0 ${(s / 100) * 360}deg, transparent 0deg)`,
                  WebkitMaskImage: `conic-gradient(#000 0 ${(s / 100) * 360}deg, transparent 0deg)`,
                  boxShadow: "0 0 40px rgba(34,197,94,0.16)",
                }}
              />
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 64, fontWeight: 900 }}>{s}</div>
                <div style={{ fontSize: 18, opacity: 0.7 }}>Vibe Score</div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 34, display: "flex", gap: 14 }}>
            {badges.map((b) => (
              <div
                key={b.title}
                style={{
                  padding: "12px 16px",
                  borderRadius: 999,
                  border: "1px solid rgba(34,197,94,0.32)",
                  background: "rgba(34,197,94,0.10)",
                  fontSize: 18,
                  fontWeight: 700,
                }}
              >
                {b.title}
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 26,
              display: "flex",
              gap: 18,
            }}
          >
            {([
              ["Cleanliness", signals.cleanliness, "rgba(168,85,247,0.85)"],
              ["Modernity", signals.modernity, "rgba(34,197,94,0.80)"],
              ["Docs", signals.documentation, "rgba(168,85,247,0.65)"],
              ["Social", signals.social, "rgba(34,197,94,0.60)"],
            ] as const).map(([label, val, color]) => (
              <div
                key={label}
                style={{
                  flex: 1,
                  padding: 18,
                  borderRadius: 22,
                  border: "1px solid rgba(255,255,255,0.10)",
                  background: "rgba(0,0,0,0.35)",
                }}
              >
                <div style={{ fontSize: 16, opacity: 0.75 }}>{label}</div>
                <div style={{ marginTop: 10, height: 10, borderRadius: 999, background: "rgba(255,255,255,0.10)" }}>
                  <div
                    style={{
                      width: `${clamp(val)}%`,
                      height: "10px",
                      borderRadius: 999,
                      background: color,
                      boxShadow: "0 0 24px rgba(168,85,247,0.18)",
                    }}
                  />
                </div>
                <div style={{ marginTop: 10, fontSize: 22, fontWeight: 800 }}>{val}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 26, fontSize: 18, opacity: 0.75 }}>
            proof-of-vibe · zero-cost GitHub heuristic analysis
          </div>
        </div>
      ),
      { width: 1200, height: 630 }
    );
  } catch {
    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            background: "linear-gradient(180deg,#05060a 0%,#060814 100%)",
            color: "white",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 40,
            fontWeight: 800,
            padding: 64,
            textAlign: "center",
          }}
        >
          Proof of Vibe — couldn’t generate image (repo missing or rate-limited)
        </div>
      ),
      { width: 1200, height: 630 }
    );
  }
}
