"use client";

import { useState } from "react";
import { Cemetery } from "@/components/Cemetery";
import { SeanceRoom } from "@/components/SeanceRoom";
import { IndexForm } from "@/components/IndexForm";
import type { Ghost, RepoData } from "@/types";

export default function Home() {
  const [repoData, setRepoData] = useState<RepoData | null>(null);
  const [selectedGhost, setSelectedGhost] = useState<Ghost | null>(null);
  const [loading, setLoading] = useState(false);

  if (selectedGhost && repoData) {
    return (
      <SeanceRoom
        ghost={selectedGhost}
        repoPath={repoData.repoPath}
        onBack={() => setSelectedGhost(null)}
      />
    );
  }

  return (
    <main className="min-h-screen">
      <header className="text-center py-12 px-4">
        <h1 className="text-5xl font-bold mb-2 tracking-wider">
          <span className="text-[var(--accent-green)]">Git</span>
          <span className="text-[var(--accent-purple)]">Seance</span>
        </h1>
        <p className="text-[var(--text-secondary)] text-lg mt-4 max-w-xl mx-auto">
          Summon the ghosts of departed contributors.
          Every answer backed by commit SHA.
        </p>
      </header>

      {!repoData ? (
        <IndexForm onIndexed={setRepoData} loading={loading} setLoading={setLoading} />
      ) : (
        <Cemetery
          repoData={repoData}
          onSelectGhost={setSelectedGhost}
        />
      )}
    </main>
  );
}
