"use client";

import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import Protected from "@/components/Protected";
import { useAuth } from "@/contexts/AuthContext";

type HistoryItem = {
  id: string;
  type: string;
  status: string;
  score: number | null;
  feedback: string | null;
  role?: string | null;
  topic?: string | null;
  difficulty?: string | null;
  totalQuestions?: number;
  createdAt: string;
};

export default function Page() {
  return (
    <Protected>
      <Nav />
      <Body />
    </Protected>
  );
}

function Body() {
  const { token } = useAuth();

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    if (!token) return;

    try {
      const response = await fetch("/api/history", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load history.");
      }

      setHistory(data.history || data.interviews || []);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not load history."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, [token]);

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <h1 className="text-4xl font-black">
        Interview History
      </h1>

      <p className="mt-2 text-slate-400">
        Review your previous AI mock interviews and scores.
      </p>

      {loading && (
        <div className="card mt-8 p-6 text-slate-400">
          Loading history...
        </div>
      )}

      {error && (
        <div className="card mt-8 border border-red-500/20 p-6 text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <div className="card mt-8 p-8 text-center">
          <h2 className="text-xl font-bold">
            No interviews yet
          </h2>

          <p className="mt-2 text-slate-400">
            Complete your first AI mock interview to see it here.
          </p>
        </div>
      )}

      <div className="mt-8 space-y-4">
        {history.map((item) => (
          <div
            key={item.id}
            className="card p-6"
          >
            <div className="flex flex-col justify-between gap-5 md:flex-row">
              <div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1 text-xs text-violet-300">
                    {item.type === "mcq"
                      ? "AI MCQ"
                      : item.type}
                  </span>

                  {item.status && (
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
                      {item.status}
                    </span>
                  )}
                </div>

                <h2 className="mt-4 text-xl font-bold">
                  {item.role || "Technical Interview"}
                </h2>

                <div className="mt-2 text-sm text-slate-400">
                  {item.topic || "Mixed Technical"}
                  {" • "}
                  {item.difficulty || "Medium"}
                </div>

                <div className="mt-3 text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString()}
                </div>
              </div>

              <div className="text-left md:text-right">
                <div className="text-4xl font-black gradient-text">
                  {item.score ?? 0}%
                </div>

                <p className="mt-1 text-sm text-slate-400">
                  {item.totalQuestions
                    ? `${item.totalQuestions} questions`
                    : "Interview"}
                </p>
              </div>
            </div>

            {item.feedback && (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  AI Report
                </p>

                <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-300">
                  {formatFeedback(item.feedback)}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}

function formatFeedback(feedback: string) {
  try {
    const parsed = JSON.parse(feedback);

    if (parsed.summary) {
      return parsed.summary;
    }
  } catch {
    // Feedback is plain text
  }

  return feedback;
}