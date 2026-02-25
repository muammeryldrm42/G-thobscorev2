import type { Metadata } from "next";
import ClientPage from "./ui";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { repo?: string };
}): Promise<Metadata> {
  const repo = (searchParams?.repo || "").toString();
  const base = process.env.VERCEL_URL
    ? new URL(`https://${process.env.VERCEL_URL}`)
    : new URL("http://localhost:3000");

  const title = repo ? `Proof of Vibe — ${repo}` : "Proof of Vibe";
  const description = repo
    ? `Repo vibes for ${repo}. Shareable score + OG image.`
    : "Repo vibes. Quantified — zero-cost analysis of public GitHub repos.";

  const ogUrl = new URL("/api/og", base);
  if (repo) ogUrl.searchParams.set("repo", repo);

  return {
    title,
    description,
    metadataBase: base,
    openGraph: {
      title,
      description,
      images: [{ url: ogUrl.toString(), width: 1200, height: 630 }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl.toString()],
    },
  };
}

export default function Page() {
  return <ClientPage />;
}
