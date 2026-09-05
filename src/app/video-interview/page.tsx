"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "@/components/Nav";
import Protected from "@/components/Protected";
import { useAuth } from "@/contexts/AuthContext";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Square,
  RotateCcw,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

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
  "Technical Interview",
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
const questionCounts = [5, 10];

type VideoQuestion = {
  question: string;
  category: string;
  difficulty: string;
};

type Answer = {
  question: string;
  answer: string;
};

type Report = {
  finalScore?: number;
  visualScore?: number;
  vocalScore?: number;
  contentScore?: number;
  strengths?: string[];
  weaknesses?: string[];
  recommendedTopics?: string[];
  interviewReadiness?: string;
  report?: string;
};

type SpeechRecognitionEventLike = {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: SpeechRecognitionEventLike) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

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

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef =
    useRef<SpeechRecognitionInstance | null>(null);

  const [role, setRole] = useState("Full Stack Developer");
  const [topic, setTopic] = useState("Mixed Technical");
  const [difficulty, setDifficulty] = useState("Medium");
  const [count, setCount] = useState(5);

  const [sessionId, setSessionId] = useState("");
  const [questions, setQuestions] = useState<VideoQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);

  const [started, setStarted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  const currentQuestion =
    questions[currentIndex] || null;

  /*
   * Timer
   */
  useEffect(() => {
    if (!started) return;

    const timer = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [started]);

  /*
   * Cleanup camera when page closes.
   */
  useEffect(() => {
    return () => {
      streamRef.current
        ?.getTracks()
        .forEach((track) => track.stop());

      recognitionRef.current?.stop();
    };
  }, []);

  /*
   * Start camera + microphone.
   */
     async function startCamera() {
  try {
    setError("");

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      throw new Error(
        "Camera and microphone are not supported by this browser."
      );
    }

    const stream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
        },
        audio: true,
      });

    streamRef.current = stream;

    /*
     * The video element is rendered only after
     * started becomes true.
     */
    setStarted(true);

    /*
     * Wait for React to render the <video> element,
     * then attach the camera stream.
     */
    setTimeout(async () => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        try {
          await videoRef.current.play();
        } catch (error) {
          console.error(
            "Video play error:",
            error
          );
        }
      }
    }, 200);

    return true;
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Camera and microphone permission is required."
    );

    return false;
  }
}
       
  /*
   * Stop camera.
   */
  function stopCamera() {
    streamRef.current
      ?.getTracks()
      .forEach((track) => track.stop());

    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  /*
   * Start AI video interview.
   */
  async function startInterview() {
    if (!token || busy) return;

    setBusy(true);
    setError("");
    setReport(null);
    setAnswers([]);
    setAnswer("");
    setCurrentIndex(0);
    setSeconds(0);

    try {
      const cameraReady = await startCamera();

      if (!cameraReady) {
        setBusy(false);
        return;
      }

      const response = await fetch(
        "/api/video/analyze",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "start",
            role,
            topic,
            difficulty: difficulty.toLowerCase(),
            count,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        stopCamera();

        throw new Error(
          data.error ||
            "Could not start video interview."
        );
      }

      setSessionId(data.sessionId);
      setQuestions(data.questions || []);
      setStarted(true);
    } catch (err) {
      stopCamera();

      setError(
        err instanceof Error
          ? err.message
          : "Could not start video interview."
      );
    } finally {
      setBusy(false);
    }
  }

  /*
   * Start speech recognition.
   */
  function startSpeaking() {
    if (recording) return;

    const Recognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!Recognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      return;
    }

    setError("");
    setAnswer("");

    const recognition = new Recognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = 0;
        i < Object.keys(event.results).length;
        i++
      ) {
        if (event.results[i]) {
          transcript +=
            event.results[i][0]?.transcript || "";
        }
      }

      setAnswer(transcript.trim());
    };

    recognition.onerror = (event) => {
      console.error(
        "Speech recognition error:",
        event
      );

      setRecording(false);

      setError(
        "Could not capture your voice. Please check microphone permission and try again."
      );
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setRecording(true);
    } catch (err) {
      console.error(err);
      setRecording(false);
    }
  }

  /*
   * Stop speech recognition.
   */
  function stopSpeaking() {
    recognitionRef.current?.stop();
    setRecording(false);
  }

  /*
   * Submit current spoken answer.
   */
  async function submitAnswer() {
    if (!token || !sessionId || !currentQuestion) {
      return;
    }

    if (busy) return;

    const finalAnswer = answer.trim();

    if (!finalAnswer) {
      setError(
        "Please answer the question before continuing."
      );
      return;
    }

    stopSpeaking();

    setBusy(true);
    setError("");

    const updatedAnswers = [
      ...answers,
      {
        question: currentQuestion.question,
        answer: finalAnswer,
      },
    ];

    setAnswers(updatedAnswers);

    const isLast =
      currentIndex >= questions.length - 1;

    /*
     * Last question:
     * send all answers to AI for final evaluation.
     */
    if (isLast) {
      try {
        const response = await fetch(
          "/api/video/analyze",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "analyze",
              sessionId,
              role,
              topic,
              difficulty: difficulty.toLowerCase(),
              answers: updatedAnswers,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ||
              "Could not analyze interview."
          );
        }

        setReport({
          finalScore: Number(
            data.finalScore ?? 0
          ),
          visualScore: Number(
            data.visualScore ?? 0
          ),
          vocalScore: Number(
            data.vocalScore ?? 0
          ),
          contentScore: Number(
            data.contentScore ?? 0
          ),
          strengths: data.strengths || [],
          weaknesses: data.weaknesses || [],
          recommendedTopics:
            data.recommendedTopics || [],
          interviewReadiness:
            data.interviewReadiness || "",
          report: data.report || "",
        });

        setStarted(false);
        stopCamera();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not analyze interview."
        );
      } finally {
        setBusy(false);
      }

      return;
    }

    /*
     * Move to next question.
     */
    setCurrentIndex((value) => value + 1);
    setAnswer("");
    setBusy(false);
  }

  /*
   * Reset everything.
   */
  function resetInterview() {
    stopSpeaking();
    stopCamera();

    setStarted(false);
    setSessionId("");
    setQuestions([]);
    setCurrentIndex(0);
    setAnswer("");
    setAnswers([]);
    setReport(null);
    setError("");
    setBusy(false);
    setRecording(false);
    setSeconds(0);
  }

  function formatTime(totalSeconds: number) {
    const minutes = Math.floor(
      totalSeconds / 60
    );

    const secondsPart = totalSeconds % 60;

    return `${minutes}:${String(
      secondsPart
    ).padStart(2, "0")}`;
  }

  /*
   * Setup screen
   */
  if (!started && !report) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-10">
        <div>
          <h1 className="text-4xl font-black">
            AI Video Interview
          </h1>

          <p className="mt-2 text-slate-400">
            Practice technical interviews using your
            camera and microphone.
          </p>
        </div>

        <section className="card mt-8 p-6">
          <h2 className="text-2xl font-bold">
            Configure Video Interview
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            AI will generate fresh questions based on
            your selected role, topic and difficulty.
          </p>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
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
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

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
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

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
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-semibold">
                Number of Questions
              </label>

              <select
                className="input mt-2"
                value={count}
                onChange={(e) =>
                  setCount(
                    Number(e.target.value)
                  )
                }
              >
                {questionCounts.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-3">
              <Camera size={20} />

              <div>
                <p className="font-semibold">
                  Camera + Microphone
                </p>

                <p className="text-sm text-slate-400">
                  Browser permission will be requested
                  when you start.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-5 flex gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle
                size={18}
                className="shrink-0"
              />

              <span>{error}</span>
            </div>
          )}

          <button
            className="btn mt-6 w-full"
            onClick={startInterview}
            disabled={busy || !token}
          >
            {busy
              ? "Preparing AI Interview..."
              : "Start Video Interview"}
          </button>
        </section>
      </main>
    );
  }

  /*
   * Final report
   */
  if (report) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-black">
              Video Interview Report
            </h1>

            <p className="mt-2 text-slate-400">
              Your AI-generated interview performance
              report.
            </p>
          </div>

          <button
            onClick={resetInterview}
            className="rounded-lg border border-white/10 p-2 hover:bg-white/5"
            title="Start another interview"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        <section className="card mt-8 p-8 text-center">
          <p className="text-sm uppercase tracking-widest text-violet-300">
            Overall Score
          </p>

          <div className="mt-2 text-6xl font-black gradient-text">
            {report.finalScore ?? 0}/100
          </div>

          <p className="mt-3 text-slate-400">
            {role} • {topic}
          </p>

          {report.report && (
            <p className="mx-auto mt-6 max-w-3xl leading-7 text-slate-300">
              {report.report}
            </p>
          )}
        </section>

        <section className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="card p-6 text-center">
            <div className="text-sm text-slate-400">
              Visual
            </div>

            <div className="mt-2 text-3xl font-bold">
              {report.visualScore ?? 0}/100
            </div>
          </div>

          <div className="card p-6 text-center">
            <div className="text-sm text-slate-400">
              Vocal / Communication
            </div>

            <div className="mt-2 text-3xl font-bold">
              {report.vocalScore ?? 0}/100
            </div>
          </div>

          <div className="card p-6 text-center">
            <div className="text-sm text-slate-400">
              Technical Content
            </div>

            <div className="mt-2 text-3xl font-bold">
              {report.contentScore ?? 0}/100
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-xl font-bold">
              💪 Strengths
            </h2>

            <ul className="mt-4 space-y-2 text-slate-300">
              {(report.strengths || []).map(
                (item, index) => (
                  <li key={`${item}-${index}`}>
                    • {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="text-xl font-bold">
              📚 Weaknesses
            </h2>

            <ul className="mt-4 space-y-2 text-slate-300">
              {(report.weaknesses || []).map(
                (item, index) => (
                  <li key={`${item}-${index}`}>
                    • {item}
                  </li>
                )
              )}
            </ul>
          </div>
        </section>

        <section className="card mt-6 p-6">
          <h2 className="text-xl font-bold">
            🎯 Recommended Topics
          </h2>

          <ul className="mt-4 space-y-2 text-slate-300">
            {(report.recommendedTopics || []).map(
              (item, index) => (
                <li key={`${item}-${index}`}>
                  • {item}
                </li>
              )
            )}
          </ul>

          {report.interviewReadiness && (
            <div className="mt-5 rounded-lg border border-white/10 p-4">
              <span className="font-semibold">
                Interview Readiness:
              </span>{" "}
              {report.interviewReadiness}
            </div>
          )}
        </section>

        <button
          className="btn mt-6 w-full"
          onClick={resetInterview}
        >
          <RotateCcw size={17} />
          Start Another Video Interview
        </button>
      </main>
    );
  }

  /*
   * Active video interview
   */
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">
            AI Video Interview
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            {role} • {topic} • {difficulty}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-full border border-white/10 px-4 py-2 text-sm">
            Question {currentIndex + 1} /{" "}
            {questions.length}
          </div>

          <div className="rounded-full border border-white/10 px-4 py-2 text-sm">
            ⏱ {formatTime(seconds)}
          </div>

          <button
            onClick={resetInterview}
            className="rounded-lg border border-white/10 p-2 hover:bg-white/5"
            title="End interview"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Camera */}
        <section className="card overflow-hidden p-3">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              className="h-full w-full object-cover"
            />

            {!streamRef.current && (
              <div className="absolute inset-0 grid place-items-center text-slate-500">
                <CameraOff size={48} />
              </div>
            )}

            {recording && (
              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-red-500/90 px-3 py-1 text-sm font-bold">
                <span className="h-2 w-2 rounded-full bg-white" />
                SPEAKING
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-3">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              {recording ? (
                <>
                  <Mic size={17} />
                  Microphone active
                </>
              ) : (
                <>
                  <MicOff size={17} />
                  Ready for your answer
                </>
              )}
            </div>

            <div className="text-sm text-slate-400">
              Camera: ON
            </div>
          </div>
        </section>

        {/* Question + Answer */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-violet-300">
              {currentQuestion?.category}
            </span>

            <span className="rounded-full border border-white/10 px-3 py-1 text-xs">
              {currentQuestion?.difficulty}
            </span>
          </div>

          <h2 className="mt-6 text-2xl font-bold leading-9">
            {currentQuestion?.question}
          </h2>

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Mic size={17} />
              Your Answer
            </div>

            <p className="mt-3 min-h-[120px] whitespace-pre-wrap text-slate-300">
              {answer ||
                "Click 'Start Speaking' and answer the question verbally..."}
            </p>
          </div>

          {error && (
            <div className="mt-4 flex gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
              <AlertCircle
                size={18}
                className="shrink-0"
              />

              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 grid gap-3">
            {!recording ? (
              <button
                className="btn w-full"
                onClick={startSpeaking}
                disabled={busy}
              >
                <Mic size={18} />
                Start Speaking
              </button>
            ) : (
              <button
                className="w-full rounded-lg bg-red-500 px-4 py-3 font-bold transition hover:bg-red-600"
                onClick={stopSpeaking}
              >
                <Square
                  size={17}
                  className="mr-2 inline"
                />
                Stop Answer
              </button>
            )}

            <button
              className="w-full rounded-lg border border-white/10 px-4 py-3 font-bold transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={submitAnswer}
              disabled={
                busy ||
                recording ||
                !answer.trim()
              }
            >
              {busy
                ? "AI is analyzing..."
                : currentIndex ===
                  questions.length - 1
                ? "Finish Interview"
                : "Submit & Next Question"}
            </button>
          </div>

          <div className="mt-5 text-center text-xs text-slate-500">
            Speak naturally and explain your reasoning.
            Your answer will be converted to text for AI
            evaluation.
          </div>
        </section>
      </div>

      {/* Progress */}
      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs text-slate-400">
          <span>Interview Progress</span>

          <span>
            {currentIndex + 1}/{questions.length}
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{
              width: `${
                ((currentIndex + 1) /
                  questions.length) *
                100
              }%`,
            }}
          />
        </div>
      </div>

      {/* Answered questions */}
      {answers.length > 0 && (
        <section className="card mt-6 p-5">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle size={18} />
            Completed Answers
          </div>

          <div className="mt-4 space-y-3">
            {answers.map((item, index) => (
              <div
                key={index}
                className="rounded-lg border border-white/10 p-4"
              >
                <p className="text-sm font-semibold">
                  Q{index + 1}.{" "}
                  {item.question}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}