"use client";

import { motion } from "framer-motion";
import type { Ghost, RepoData } from "@/types";

interface Props {
  repoData: RepoData;
  onSelectGhost: (ghost: Ghost) => void;
}

function Tombstone({
  ghost,
  index,
  onClick,
}: {
  ghost: Ghost;
  index: number;
  onClick: () => void;
}) {
  const scale = Math.min(1.3, 0.7 + ghost.commitCount / 100);
  const lastDate = new Date(ghost.lastCommit);
  const monthsGone = Math.floor(
    (Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24 * 30)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      onClick={onClick}
      className="cursor-pointer group"
      style={{ transform: `scale(${scale})` }}
    >
      <div className="relative mx-auto w-44">
        {/* Tombstone shape */}
        <svg viewBox="0 0 160 200" className="w-full drop-shadow-lg">
          <defs>
            <linearGradient id={`stone-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4a4a5e" />
              <stop offset="100%" stopColor="#2a2a3e" />
            </linearGradient>
          </defs>
          {/* Stone shape */}
          <path
            d="M 20 200 L 20 60 Q 20 10 80 10 Q 140 10 140 60 L 140 200 Z"
            fill={`url(#stone-${index})`}
            stroke="#5a5a7e"
            strokeWidth="2"
          />
          {/* Cross */}
          <line x1="80" y1="30" x2="80" y2="70" stroke="#6a6a8e" strokeWidth="3" />
          <line x1="60" y1="45" x2="100" y2="45" stroke="#6a6a8e" strokeWidth="3" />
        </svg>

        {/* Text overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 pt-6">
          <span className="text-[var(--text-secondary)] text-xs mb-1">R.I.P.</span>
          <span className="text-[var(--text-primary)] text-sm font-bold text-center leading-tight truncate w-full">
            {ghost.name}
          </span>
          <span className="text-[var(--text-secondary)] text-xs mt-2">
            {ghost.commitCount} commits
          </span>
          <span className="text-[var(--text-secondary)] text-xs">
            gone {monthsGone}mo ago
          </span>
        </div>

        {/* Hover glow */}
        <div className="absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
          style={{
            boxShadow: "0 0 30px var(--glow-purple), 0 0 60px var(--glow-purple)",
          }}
        />

        {/* Ghost emoji floating */}
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-2xl opacity-0 group-hover:opacity-80 transition-opacity ghost-float">
          👻
        </div>
      </div>
    </motion.div>
  );
}

export function Cemetery({ repoData, onSelectGhost }: Props) {
  return (
    <div className="max-w-6xl mx-auto px-4 pb-16">
      {/* Stats bar */}
      <div className="flex justify-center gap-8 mb-12 text-[var(--text-secondary)]">
        <div className="text-center">
          <div className="text-2xl font-bold text-[var(--accent-green)]">
            {repoData.ghosts.length}
          </div>
          <div className="text-xs">Ghosts</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-[var(--accent-amber)]">
            {repoData.cursedFiles.length}
          </div>
          <div className="text-xs">Cursed Files</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-[var(--text-primary)]">
            {repoData.totalCommits}
          </div>
          <div className="text-xs">Total Commits</div>
        </div>
      </div>

      {repoData.ghosts.length === 0 ? (
        <div className="text-center text-[var(--text-secondary)] py-16">
          <div className="text-6xl mb-6">🪦</div>
          <p className="text-xl">No ghosts found in this repository.</p>
          <p className="text-sm mt-2">All contributors are still active.</p>
        </div>
      ) : (
        <>
          <h2 className="text-center text-[var(--text-secondary)] text-sm uppercase tracking-widest mb-8">
            Click a tombstone to begin the seance
          </h2>

          {/* Tombstone grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8 items-end">
            {repoData.ghosts.map((ghost, i) => (
              <Tombstone
                key={ghost.email}
                ghost={ghost}
                index={i}
                onClick={() => onSelectGhost(ghost)}
              />
            ))}
          </div>
        </>
      )}

      {repoData.cursedFiles.length > 0 && (
        <div className="mt-16">
          <h2 className="text-center text-[var(--accent-amber)] text-sm uppercase tracking-widest mb-6">
            Cursed Files (zero living maintainers)
          </h2>
          <div className="max-w-2xl mx-auto space-y-2">
            {repoData.cursedFiles.slice(0, 20).map((f) => (
              <div
                key={f.path}
                className="flex items-center justify-between px-4 py-2 bg-[var(--bg-card)] rounded-lg border border-[var(--accent-amber)]/20"
              >
                <code className="text-sm text-[var(--accent-amber)]">
                  {f.path}
                </code>
                <span className="text-xs text-[var(--text-secondary)]">
                  {f.ghostAuthors.length} ghost{f.ghostAuthors.length > 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
