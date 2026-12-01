import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitSeance - Summon the Ghosts of Your Codebase",
  description:
    "Talk to departed contributors through their git history. Every answer backed by SHA citations.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[var(--bg-primary)]">{children}</body>
    </html>
  );
}
