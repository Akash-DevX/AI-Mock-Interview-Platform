import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const client = apiKey ? new GoogleGenAI({ apiKey }) : null;
const MODEL = "gemini-3.5-flash-lite";

export type InterviewQuestionAI = {
  question: string;
  category: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
};

async function generateJSON<T>(system: string, prompt: string): Promise<T> {
  if (!client) throw new Error("Gemini API key is not configured.");
  const response = await client.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      temperature: 0.7,
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }
}

export async function generateInterviewQuestions({
  role, topic, difficulty, count,
}: {
  role: string; topic: string; difficulty: string; count: number;
}): Promise<InterviewQuestionAI[]> {
  const safeCount = Math.min(Math.max(Number(count) || 10, 5), 15);
  const result = await generateJSON<{ questions: InterviewQuestionAI[] }>(
    `You are an expert technical interviewer. Return only valid JSON. Create accurate, practical technical MCQs. Each question must have exactly four options and one correct answer. Avoid behavioral questions and duplicates.`,
    `Create ${safeCount} technical MCQs for role "${role}", topic "${topic}", difficulty "${difficulty}". Return JSON: {"questions":[{"question":"...","category":"...","options":["...","...","...","..."],"correctAnswer":"exact option text","explanation":"...","difficulty":"easy|medium|hard"}]}.`
  );
  if (!Array.isArray(result.questions)) throw new Error("AI returned an invalid question format.");
  return result.questions.slice(0, safeCount).map((q) => ({
    question: String(q.question),
    category: String(q.category || topic),
    options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [],
    correctAnswer: String(q.correctAnswer),
    explanation: String(q.explanation),
    difficulty: q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium",
  }));
}

export async function evaluateMCQAnswer({
  selectedAnswer, correctAnswer, explanation,
}: {
  question: string; selectedAnswer: string; correctAnswer: string; explanation: string;
}) {
  const isCorrect = selectedAnswer.trim() === correctAnswer.trim();
  return {
    isCorrect,
    score: isCorrect ? 10 : 0,
    feedback: isCorrect
      ? `Correct! ${explanation}`
      : `Incorrect. The correct answer is "${correctAnswer}". ${explanation}`,
  };
}

export async function generateInterviewReport({
  role, topic, difficulty, totalQuestions, correctAnswers, questions,
}: {
  role: string; topic: string; difficulty: string; totalQuestions: number;
  correctAnswers: number;
  questions: Array<{ question: string; category: string; difficulty: string; isCorrect: boolean }>;
}) {
  const percentage = totalQuestions ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  return generateJSON<{
    overallSummary: string; strengths: string[]; weaknesses: string[];
    recommendations: string[]; topicsToStudy: string[]; interviewReadiness: string;
  }>(
    "You are an expert technical interviewer. Give practical, honest feedback based on the supplied results. Return only valid JSON.",
    `Analyze this mock interview. Role: ${role}. Topic: ${topic}. Difficulty: ${difficulty}. Total: ${totalQuestions}. Correct: ${correctAnswers}. Score: ${percentage}/100. Performance: ${JSON.stringify(questions)}. Return JSON with overallSummary (string), strengths (string array), weaknesses (string array), recommendations (string array), topicsToStudy (string array), interviewReadiness (string).`
  );
}

export async function generateVideoInterviewQuestions({
  role, topic, difficulty, count,
}: {
  role: string; topic: string; difficulty: string; count: number;
}) {
  const safeCount = Math.min(Math.max(Number(count) || 5, 5), 10);
  const result = await generateJSON<{ questions: Array<{ question: string; category: string; difficulty: string }> }>(
    "You are an expert technical interviewer. Create realistic spoken technical interview questions, not MCQs or behavioral questions. Return only valid JSON.",
    `Create exactly ${safeCount} video interview questions for role "${role}", topic "${topic}", difficulty "${difficulty}". Return JSON: {"questions":[{"question":"...","category":"...","difficulty":"easy|medium|hard"}]}.`
  );
  if (!Array.isArray(result.questions)) throw new Error("AI returned an invalid video question format.");
  return result.questions.slice(0, safeCount).map((q) => ({
    question: String(q.question),
    category: String(q.category || topic),
    difficulty: q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium",
  }));
}

export async function generateVideoInterviewReport({
  role, topic, difficulty, answers,
}: {
  role: string; topic: string; difficulty: string;
  answers: Array<{ question: string; answer: string }>;
}) {
  return generateJSON<{
    overallScore: number; contentScore: number; communicationScore: number;
    strengths: string[]; weaknesses: string[]; recommendedTopics: string[];
    interviewReadiness: string; report: string;
  }>(
    "You are an expert technical interviewer. Assess only the supplied answers. Do not invent candidate information. Return only valid JSON.",
    `Analyze these video mock interview answers. Role: ${role}. Topic: ${topic}. Difficulty: ${difficulty}. Answers: ${JSON.stringify(answers)}. Return JSON with overallScore (number 0-100), contentScore (number 0-100), communicationScore (number 0-100), strengths (string array), weaknesses (string array), recommendedTopics (string array), interviewReadiness (string), report (string).`
  );
}
