"use client";

import { FormEvent, useState } from "react";
import Nav from "@/components/Nav";
import Protected from "@/components/Protected";
import { useAuth } from "@/contexts/AuthContext";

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

  const [file, setFile] = useState<File | null>(null);
  const [job, setJob] = useState("");
  const [result, setResult] = useState<any>(null);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();

    if (!file) {
      setError("Please select a resume first.");
      return;
    }

    if (!token) {
      setError("Please login again.");
      return;
    }

    setBusy(true);
    setError("");
    setResult(null);

    const fd = new FormData();

    fd.append("file", file);
    fd.append("jobDescription", job);

    try {
      const response = await fetch(
        "/api/resume/analyze",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: fd,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Resume analysis failed."
        );
      }

      setResult(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Analysis failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="text-4xl font-black">
        Resume Analyzer
      </h1>

      <p className="mt-2 text-slate-400">
        Upload your resume and get a real AI-powered ATS
        analysis.
      </p>

      <form
        onSubmit={submit}
        className="card mt-8 p-6"
      >
        <label className="text-sm font-semibold">
          Resume (PDF/DOCX)
        </label>

        <input
          className="input mt-2"
          type="file"
          accept=".pdf,.docx"
          onChange={(e) =>
            setFile(
              e.target.files?.[0] || null
            )
          }
          required
        />

        {file && (
          <p className="mt-2 text-sm text-slate-400">
            Selected: {file.name}
          </p>
        )}

        <label className="mt-5 block text-sm font-semibold">
          Job description{" "}
          <span className="font-normal text-slate-500">
            (optional)
          </span>
        </label>

        <textarea
          className="input mt-2 min-h-32"
          value={job}
          onChange={(e) =>
            setJob(e.target.value)
          }
          placeholder="Paste the job description for a more accurate ATS match..."
        />

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <button
          className="btn mt-5"
          disabled={busy}
        >
          {busy
            ? "AI is analyzing your resume..."
            : "Analyze resume"}
        </button>
      </form>

      {busy && (
        <div className="card mt-7 p-6">
          <p className="font-semibold">
            Analyzing your resume...
          </p>

          <p className="mt-2 text-sm text-slate-400">
            The AI is checking your skills, experience,
            keywords, formatting and job relevance.
          </p>
        </div>
      )}

      {result && !busy && (
        <section className="mt-7 space-y-5">

          {/* ATS SCORE */}

          <div className="grid gap-5 md:grid-cols-4">

            <div className="card p-6 text-center">
              <div className="text-5xl font-black gradient-text">
                {result.atsScore}
              </div>

              <p className="mt-2 text-slate-400">
                ATS Score / 100
              </p>
            </div>

            <div className="card p-6 text-center">
              <div className="text-4xl font-black">
                {result.keywordScore}
              </div>

              <p className="mt-2 text-slate-400">
                Keyword Match
              </p>
            </div>

            <div className="card p-6 text-center">
              <div className="text-4xl font-black">
                {result.skillsScore}
              </div>

              <p className="mt-2 text-slate-400">
                Skills
              </p>
            </div>

            <div className="card p-6 text-center">
              <div className="text-4xl font-black">
                {result.experienceScore}
              </div>

              <p className="mt-2 text-slate-400">
                Experience
              </p>
            </div>

          </div>

          {/* SUMMARY */}

          <div className="card p-6">
            <h2 className="text-xl font-bold">
              AI Summary
            </h2>

            <p className="mt-3 leading-7 text-slate-300">
              {result.summary}
            </p>
          </div>

          {/* SKILLS */}

          <div className="grid gap-5 md:grid-cols-2">

            <div className="card p-6">
              <h2 className="text-xl font-bold">
                Matched Skills
              </h2>

              <div className="mt-4 flex flex-wrap gap-2">
                {result.matchedSkills?.length ? (
                  result.matchedSkills.map(
                    (skill: string, index: number) => (
                      <span
                        key={index}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm"
                      >
                        {skill}
                      </span>
                    )
                  )
                ) : (
                  <p className="text-slate-500">
                    No strong matches found.
                  </p>
                )}
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-xl font-bold">
                Missing Skills
              </h2>

              <div className="mt-4 flex flex-wrap gap-2">
                {result.missingSkills?.length ? (
                  result.missingSkills.map(
                    (skill: string, index: number) => (
                      <span
                        key={index}
                        className="rounded-full border border-red-400/20 bg-red-400/10 px-3 py-1 text-sm text-red-300"
                      >
                        {skill}
                      </span>
                    )
                  )
                ) : (
                  <p className="text-slate-500">
                    No major missing skills detected.
                  </p>
                )}
              </div>
            </div>

          </div>

          {/* SCORE BREAKDOWN */}

          <div className="card p-6">
            <h2 className="text-xl font-bold">
              Score Breakdown
            </h2>

            <div className="mt-5 space-y-4">

              <ScoreRow
                label="Keywords"
                score={result.keywordScore}
              />

              <ScoreRow
                label="Technical Skills"
                score={result.skillsScore}
              />

              <ScoreRow
                label="Experience"
                score={result.experienceScore}
              />

              <ScoreRow
                label="Formatting"
                score={result.formattingScore}
              />

            </div>
          </div>

          {/* STRENGTHS */}

          <div className="card p-6">
            <h2 className="text-xl font-bold">
              Resume Strengths
            </h2>

            <ul className="mt-4 space-y-3">
              {result.strengths?.map(
                (item: string, index: number) => (
                  <li
                    key={index}
                    className="flex gap-3 text-slate-300"
                  >
                    <span className="text-green-400">
                      ✓
                    </span>

                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* IMPROVEMENTS */}

          <div className="card p-6">
            <h2 className="text-xl font-bold">
              Recommended Improvements
            </h2>

            <ul className="mt-4 space-y-3">
              {result.improvements?.map(
                (item: string, index: number) => (
                  <li
                    key={index}
                    className="flex gap-3 text-slate-300"
                  >
                    <span className="text-yellow-400">
                      →
                    </span>

                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* FILE */}

          <div className="text-sm text-slate-500">
            Analyzed resume: {result.filename}
          </div>

        </section>
      )}
    </main>
  );
}

function ScoreRow({
  label,
  score,
}: {
  label: string;
  score: number;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span>{label}</span>

        <span className="font-semibold">
          {score}/100
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-violet-500"
          style={{
            width: `${Math.max(
              0,
              Math.min(100, score)
            )}%`,
          }}
        />
      </div>
    </div>
  );
}