"use client";

import { useState } from "react";
import type { RepoData } from "@/types";

interface Props {
  onIndexed: (data: RepoData) => void;
  loading: boolean;
  setLoading: (v: boolean) => void;
}

const DEMOS = [
  { name: "kteam", label: "KTeam (14 ghosts, 191 commits)" },
];

export function IndexForm({ onIndexed, loading, setLoading }: Props) {
  const [repoPath, setRepoPath] = useState("");
  const [error, setError] = useState("");
  const isVercel = typeof window !== "undefined" && window.location.hostname !== "localhost";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await loadRepo({ repoPath });
  }

  async function loadDemo(demoName: string) {
    await loadRepo({ demo: demoName });
  }

  async function loadRepo(body: { repoPath?: string; demo?: string }) {
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Indexing failed");
      }

      const data = await res.json();
      onIndexed(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4">
      {!isVercel && (
        <form onSubmit={handleSubmit} className="space-y-4 mb-10">
          <div>
            <label className="block text-[var(--text-secondary)] mb-2 text-sm">
              Path to a git repository on this machine
            </label>
            <input
              type="text"
              value={repoPath}
              onChange={(e) => setRepoPath(e.target.value)}
              placeholder="/path/to/your/repo"
              className="w-full px-4 py-3 bg-[var(--bg-card)] border border-[var(--accent-purple)]/30 rounded-lg text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:outline-none focus:border-[var(--accent-purple)]"
              disabled={loading}
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading || !repoPath}
            className="w-full py-3 bg-[var(--accent-purple)]/20 border border-[var(--accent-purple)]/50 rounded-lg text-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/30 disabled:opacity-40 transition-colors"
          >
            {loading ? "Summoning spirits..." : "Begin Seance"}
          </button>
        </form>
      )}

      <div className="text-center">
        <p className="text-[var(--text-secondary)] text-sm mb-4">
          {isVercel ? "Choose a demo repository:" : "Or try a demo:"}
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          {DEMOS.map((demo) => (
            <button
              key={demo.name}
              onClick={() => loadDemo(demo.name)}
              disabled={loading}
              className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--accent-green)]/30 rounded-lg text-[var(--accent-green)] hover:border-[var(--accent-green)]/60 hover:bg-[var(--accent-green)]/10 disabled:opacity-40 transition-colors"
            >
              {loading ? "Summoning..." : demo.label}
            </button>
          ))}
        </div>

        {error && isVercel && <p className="text-red-400 text-sm mt-4">{error}</p>}
      </div>
    </div>
  );
}
