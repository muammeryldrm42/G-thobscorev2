import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Proof of Vibe",
  description: "Repo vibes. Quantified — zero-cost analysis of public GitHub repos.",
  metadataBase: new URL("https://example.com"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-vibe min-h-screen text-white">
        <div className="scanlines fixed inset-0 opacity-20" />
        {children}
      </body>
    </html>
  );
}
