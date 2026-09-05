"use client";

import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import Protected from "@/components/Protected";
import { useAuth } from "@/contexts/AuthContext";
import { RotateCcw } from "lucide-react";

const roles = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "MERN Stack Developer",
  "Java Developer",
  "Python Developer",
  "Data Analyst",
  "Data Scientist",
  "DevOps Engineer",
  "Software Engineer",
];

const topics = [
  "Technical MCQ",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "MongoDB",
  "SQL",
  "DSA",
  "System Design",
  "Mixed Technical",
];

const difficulties = ["Easy", "Medium", "Hard"];
const questionCounts = [5, 10, 15];

type Question = {
  id: string;
  questionText: string;
  category: string;
  order: number;
  options: string[];
  difficulty: string;
};

type AnswerResult = {
  isCorrect: boolean;
  score: number;
  feedback: string;
};

type Report = {
  overallScore?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  recommendedTopics?: string[];
  readiness?: string;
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

  const [role, setRole] = useState("Full Stack Developer");
  const [topic, setTopic] = useState("Mixed Technical");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(10);

  const [interviewId, setInterviewId] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);

  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [answerResult, setAnswerResult] =
    useState<AnswerResult | null>(null);

  const [report, setReport] = useState<Report | null>(null);

  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startInterview() {
    if (!token) return;

    setBusy(true);
    setError("");
    setAnswerResult(null);
    setReport(null);
    setSelectedAnswer("");
    setQuestion(null);

    try {
      const response = await fetch("/api/interview/start", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role,
          topic,
          difficulty: difficulty.toLowerCase(),
          count,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not start interview."
        );
      }

      setInterviewId(data.interviewId);
      setQuestion(data.question);
      setStarted(true);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not start interview."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer(option: string) {
    if (!token || !question || !interviewId || busy) {
      return;
    }

    setBusy(true);
    setSelectedAnswer(option);
    setError("");

    try {
      const response = await fetch(
        "/api/interview/answer",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            interviewId,
            questionId: question.id,
            selectedAnswer: option,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not submit answer."
        );
      }

      setAnswerResult({
        isCorrect: data.isCorrect,
        score: data.score,
        feedback: data.feedback,
      });

      /*
       * IMPORTANT:
       * Backend calculates the real score.
       * We store that score directly instead of relying
       * on the AI-generated report score.
       */
      if (data.completed) {
        setQuestion(null);

        setReport({
          ...(data.report || {}),
          overallScore: data.overallScore,
          correctAnswers: data.correctAnswers,
          totalQuestions: data.totalQuestions,
        });

        setBusy(false);
      } else {
        setTimeout(() => {
          setSelectedAnswer("");
          setAnswerResult(null);
          setQuestion(data.nextQuestion);
          setBusy(false);
        }, 1200);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not submit answer."
      );

      setBusy(false);
    }
  }

  function resetInterview() {
    setStarted(false);
    setQuestion(null);
    setInterviewId("");
    setSelectedAnswer("");
    setAnswerResult(null);
    setReport(null);
    setError("");
    setBusy(false);
  }

  useEffect(() => {
    if (!token) return;
  }, [token]);

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black">
            AI Mock Interview
          </h1>

          <p className="mt-2 text-slate-400">
            Practice technical MCQs with AI-generated
            questions.
          </p>
        </div>

        {started && (
          <button
            onClick={resetInterview}
            className="rounded-lg border border-white/10 p-2 hover:bg-white/5"
            title="Start new interview"
          >
            <RotateCcw size={18} />
          </button>
        )}
      </div>

      {/* Interview Setup */}
      {!started && !report && (
        <section className="card mt-8 p-6">

          <h2 className="text-2xl font-bold">
            Configure your interview
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            AI will generate fresh questions according
            to your selections.
          </p>

          <div className="mt-6 grid gap-5 md:grid-cols-2">

            {/* Role */}
            <div>
              <label className="text-sm font-semibold">
                Developer Role
              </label>

              <select
                className="input mt-2"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value)
                }
              >
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic */}
            <div>
              <label className="text-sm font-semibold">
                Topic
              </label>

              <select
                className="input mt-2"
                value={topic}
                onChange={(e) =>
                  setTopic(e.target.value)
                }
              >
                {topics.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty */}
            <div>
              <label className="text-sm font-semibold">
                Difficulty
              </label>

              <select
                className="input mt-2"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value)
                }
              >
                {difficulties.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Questions */}
            <div>
              <label className="text-sm font-semibold">
                Number of Questions
              </label>

              <select
                className="input mt-2"
                value={count}
                onChange={(e) =>
                  setCount(Number(e.target.value))
                }
              >
                {questionCounts.map((item) => (
                  <option key={item} value={item}>
                    {item} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            className="btn mt-6 w-full"
            onClick={startInterview}
            disabled={busy || !token}
          >
            {busy
              ? "Generating AI Questions..."
              : "Start AI Mock Interview"}
          </button>
        </section>
      )}

      {/* MCQ Question */}
      {started && question && (
        <section className="card mt-8 p-6">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="text-xs uppercase tracking-widest text-violet-300">
              {question.category}
            </div>

            <div className="text-sm text-slate-400">
              Question {question.order + 1} / {count}
            </div>

            <div className="rounded-full border border-white/10 px-3 py-1 text-xs">
              {question.difficulty}
            </div>
          </div>

          <h2 className="mt-6 text-2xl font-bold leading-9">
            {question.questionText}
          </h2>

          {/* Options */}
          <div className="mt-7 grid gap-3">

            {question.options.map(
              (option, index) => {

                const isSelected =
                  selectedAnswer === option;

                let extraClass = "";

                if (
                  answerResult &&
                  isSelected
                ) {
                  extraClass =
                    answerResult.isCorrect
                      ? "border-green-400 bg-green-500/10"
                      : "border-red-400 bg-red-500/10";
                }

                return (
                  <button
                    key={option}
                    onClick={() =>
                      submitAnswer(option)
                    }
                    disabled={
                      busy || !!answerResult
                    }
                    className={`w-full rounded-xl border border-white/10 p-4 text-left transition hover:border-violet-400 hover:bg-white/5 disabled:cursor-not-allowed ${extraClass}`}
                  >
                    <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-sm font-bold">
                      {String.fromCharCode(
                        65 + index
                      )}
                    </span>

                    {option}
                  </button>
                );
              }
            )}

          </div>

          {/* Answer Feedback */}
          {answerResult && (
            <div
              className={`mt-6 rounded-xl border p-5 ${
                answerResult.isCorrect
                  ? "border-green-500/30 bg-green-500/10"
                  : "border-red-500/30 bg-red-500/10"
              }`}
            >
              <div className="text-lg font-bold">
                {answerResult.isCorrect
                  ? "✓ Correct!"
                  : "✗ Incorrect"}
              </div>

              <p className="mt-2 text-slate-300">
                {answerResult.feedback}
              </p>
            </div>
          )}

          {error && (
            <p className="mt-5 text-sm text-red-300">
              {error}
            </p>
          )}

        </section>
      )}

      {/* Final Report */}
      {report && (
        <section className="mt-8 space-y-5">

          {/* Score */}
          <div className="card p-8 text-center">

            <p className="text-sm uppercase tracking-widest text-violet-300">
              Final Score
            </p>

            <div className="mt-2 text-6xl font-black gradient-text">
              {report.overallScore ?? 0}%
            </div>

            <p className="mt-3 text-slate-400">
              {report.correctAnswers ?? 0} /{" "}
              {report.totalQuestions ?? count} correct
            </p>

            <h2 className="mt-6 text-2xl font-bold">
              Interview Complete
            </h2>

            {report.summary && (
              <p className="mx-auto mt-3 max-w-2xl leading-7 text-slate-300">
                {report.summary}
              </p>
            )}
          </div>

          {/* Strengths / Weaknesses */}
          <div className="grid gap-5 md:grid-cols-2">

            <div className="card p-6">
              <h3 className="text-xl font-bold">
                💪 Strengths
              </h3>

              <ul className="mt-4 space-y-2 text-slate-300">
                {(report.strengths || []).map(
                  (item) => (
                    <li key={item}>
                      • {item}
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="card p-6">
              <h3 className="text-xl font-bold">
                📚 Weaknesses
              </h3>

              <ul className="mt-4 space-y-2 text-slate-300">
                {(report.weaknesses || []).map(
                  (item) => (
                    <li key={item}>
                      • {item}
                    </li>
                  )
                )}
              </ul>
            </div>

          </div>

          {/* Recommended Topics */}
          <div className="card p-6">

            <h3 className="text-xl font-bold">
              🎯 Recommended Topics
            </h3>

            <ul className="mt-4 space-y-2 text-slate-300">
              {(report.recommendedTopics || []).map(
                (item) => (
                  <li key={item}>
                    • {item}
                  </li>
                )
              )}
            </ul>

            {report.readiness && (
              <div className="mt-5 rounded-lg border border-white/10 p-4">
                <span className="font-semibold">
                  Interview Readiness:
                </span>{" "}
                {report.readiness}
              </div>
            )}

          </div>

          {/* New Interview */}
          <button
            className="btn w-full"
            onClick={resetInterview}
          >
            Start Another AI Interview
          </button>

        </section>
      )}

    </main>
  );
}