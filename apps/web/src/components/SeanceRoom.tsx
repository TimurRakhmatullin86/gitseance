"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Ghost, SeanceMessage } from "@/types";

interface Props {
  ghost: Ghost;
  repoPath: string;
  onBack: () => void;
}

function TypingText({ text, speed = 30 }: { text: string; speed?: number }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed("");
    setDone(false);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        setDone(true);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <span>
      {displayed}
      {!done && <span className="animate-pulse">|</span>}
    </span>
  );
}

function CandleIcon({ confidence }: { confidence: string }) {
  const cls =
    confidence === "high"
      ? "candle-high"
      : confidence === "medium"
      ? "candle-medium"
      : confidence === "low"
      ? "candle-low"
      : "candle-silent";

  return (
    <span className={`inline-block text-xl ${cls}`} title={`Confidence: ${confidence}`}>
      🕯️
    </span>
  );
}

export function SeanceRoom({ ghost, repoPath, onBack }: Props) {
  const [messages, setMessages] = useState<SeanceMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const question = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoPath,
          ghostEmail: ghost.email,
          question,
        }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          role: "ghost",
          text: data.answer || "The spirits are silent on this matter.",
          citations: data.citations || [],
          confidence: data.confidence || "medium",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "ghost",
          text: "The connection to the other side was lost...",
          confidence: "silent",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const monthsGone = Math.floor(
    (Date.now() - new Date(ghost.lastCommit).getTime()) / (1000 * 60 * 60 * 24 * 30)
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[var(--accent-purple)]/20 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={onBack}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            &larr; Back to Cemetery
          </button>
          <div className="text-center">
            <h2 className="text-lg font-bold">
              Seance with{" "}
              <span className="text-[var(--accent-purple)]">{ghost.name}</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {ghost.commitCount} commits | gone {monthsGone} months
            </p>
          </div>
          <div className="w-20" />
        </div>
      </header>

      {/* Spirit Profile sidebar on wide screens */}
      <div className="flex flex-1">
        <aside className="hidden lg:block w-64 border-r border-[var(--accent-purple)]/10 p-6">
          <div className="sticky top-6">
            <div className="text-center mb-6">
              <div className="text-5xl mb-2 ghost-float">👻</div>
              <h3 className="font-bold text-[var(--accent-purple)]">{ghost.name}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{ghost.email}</p>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <div className="text-[var(--text-secondary)] text-xs uppercase tracking-wide mb-1">
                  Active Period
                </div>
                <div>
                  {new Date(ghost.firstCommit).toLocaleDateString()} &ndash;{" "}
                  {new Date(ghost.lastCommit).toLocaleDateString()}
                </div>
              </div>

              {ghost.topFiles.length > 0 && (
                <div>
                  <div className="text-[var(--text-secondary)] text-xs uppercase tracking-wide mb-1">
                    Haunted Files
                  </div>
                  <div className="space-y-1">
                    {ghost.topFiles.slice(0, 8).map((f) => (
                      <code
                        key={f}
                        className="block text-xs text-[var(--accent-green)] truncate"
                      >
                        {f}
                      </code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Chat area */}
        <main className="flex-1 flex flex-col max-w-3xl mx-auto w-full">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.length === 0 && (
              <div className="text-center text-[var(--text-secondary)] pt-16">
                <div className="text-5xl mb-4 ghost-float">🔮</div>
                <p className="text-lg">The spirits await your question...</p>
                <p className="text-sm mt-2">
                  Ask about code they wrote, decisions they made, or files they haunted.
                </p>
              </div>
            )}

            <AnimatePresence>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] px-5 py-3 rounded-2xl ${
                      msg.role === "user"
                        ? "bg-[var(--accent-purple)]/20 border border-[var(--accent-purple)]/30"
                        : "bg-[var(--bg-card)] border border-[var(--accent-green)]/20"
                    }`}
                  >
                    {msg.role === "ghost" && msg.confidence && (
                      <div className="mb-1">
                        <CandleIcon confidence={msg.confidence} />
                      </div>
                    )}

                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.role === "ghost" && i === messages.length - 1 ? (
                        <TypingText text={msg.text} />
                      ) : (
                        msg.text
                      )}
                    </div>

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-[var(--text-secondary)]/10">
                        <div className="text-xs text-[var(--text-secondary)] mb-1">
                          Citations:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.citations.map((c) => (
                            <code
                              key={c.sha}
                              className="text-xs px-2 py-0.5 bg-[var(--bg-secondary)] rounded text-[var(--accent-green)]"
                              title={c.message}
                            >
                              {c.sha.slice(0, 7)}
                            </code>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--accent-green)]/20 rounded-2xl">
                  <span className="text-[var(--accent-green)] animate-pulse">
                    The spirits are conferring...
                  </span>
                </div>
              </motion.div>
            )}

            <div ref={messagesEnd} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleAsk}
            className="border-t border-[var(--accent-purple)]/20 p-4"
          >
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask the ghost a question..."
                className="flex-1 px-4 py-3 bg-[var(--bg-card)] border border-[var(--accent-purple)]/30 rounded-xl text-[var(--text-primary)] placeholder-[var(--text-secondary)]/50 focus:outline-none focus:border-[var(--accent-purple)]"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-6 py-3 bg-[var(--accent-purple)]/20 border border-[var(--accent-purple)]/50 rounded-xl text-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/30 disabled:opacity-40 transition-colors"
              >
                Summon
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
