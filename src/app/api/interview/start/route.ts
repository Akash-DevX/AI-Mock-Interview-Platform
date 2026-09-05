import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { generateInterviewQuestions } from "@/lib/ai";

export async function POST(request: Request) {
  const userId = getUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const role = String(body?.role || "Full Stack Developer");
    const topic = String(body?.topic || "Mixed Technical");
    const difficulty = String(body?.difficulty || "medium");
    const count = Number(body?.count || 10);

    // Generate MCQs using AI
    const questions = await generateInterviewQuestions({
      role,
      topic,
      difficulty,
      count,
    });

    if (!questions.length) {
      return NextResponse.json(
        { error: "AI could not generate questions." },
        { status: 500 }
      );
    }

    // Create interview
    const interview = await prisma.interview.create({
      data: {
        userId,
        type: "mcq",
        status: "active",
        totalQuestions: questions.length,
        currentQuestion: 0,
        role,
        topic,
        difficulty,

        questions: {
          create: questions.map((q, index) => ({
            questionText: q.question,
            category: q.category,
            order: index,
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            difficulty: q.difficulty,
          })),
        },
      },

      include: {
        questions: {
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    const firstQuestion = interview.questions[0];

    return NextResponse.json({
      interviewId: interview.id,
      totalQuestions: interview.totalQuestions,

      question: {
        id: firstQuestion.id,
        questionText: firstQuestion.questionText,
        category: firstQuestion.category,
        order: firstQuestion.order,
        options: JSON.parse(firstQuestion.options),
        difficulty: firstQuestion.difficulty,
      },
    });
  } catch (e: any) {
    console.error("START MCQ INTERVIEW ERROR:", e);

    return NextResponse.json(
      {
        error:
          e?.message || "Could not start MCQ interview.",
      },
      { status: 500 }
    );
  }
}