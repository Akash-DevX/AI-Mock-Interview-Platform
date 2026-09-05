import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import {
  evaluateMCQAnswer,
  generateInterviewReport,
} from "@/lib/ai";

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

    const interviewId = String(body?.interviewId || "");
    const questionId = String(body?.questionId || "");
    const selectedAnswer = String(body?.selectedAnswer || "");

    if (!interviewId || !questionId || !selectedAnswer) {
      return NextResponse.json(
        {
          error:
            "Interview, question and answer are required.",
        },
        { status: 400 }
      );
    }

    // Find interview
    const interview = await prisma.interview.findFirst({
      where: {
        id: interviewId,
        userId,
      },
      include: {
        questions: {
          orderBy: {
            order: "asc",
          },
        },
      },
    });

    if (!interview) {
      return NextResponse.json(
        { error: "Interview not found." },
        { status: 404 }
      );
    }

    // Find current question
    const question = interview.questions.find(
      (q) => q.id === questionId
    );

    if (!question) {
      return NextResponse.json(
        { error: "Question not found." },
        { status: 404 }
      );
    }

    // Check answer locally
    const result = await evaluateMCQAnswer({
      question: question.questionText,
      selectedAnswer,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
    });

    // Save answer
    await prisma.interviewAnswer.upsert({
      where: {
        questionId: question.id,
      },
      update: {
        answerText: selectedAnswer,
        selectedAnswer,
        isCorrect: result.isCorrect,
        score: result.score,
        feedback: result.feedback,
      },
      create: {
        questionId: question.id,
        interviewId: interview.id,
        answerText: selectedAnswer,
        selectedAnswer,
        isCorrect: result.isCorrect,
        score: result.score,
        feedback: result.feedback,
      },
    });

    const nextIndex = question.order + 1;
    const completed =
      nextIndex >= interview.questions.length;

    // Interview completed
    if (completed) {
      const answers =
        await prisma.interviewAnswer.findMany({
          where: {
            interviewId: interview.id,
          },
        });

      const correctAnswers = answers.filter(
        (answer) => answer.isCorrect === true
      ).length;

      const totalQuestions =
        interview.questions.length;

      const percentage =
        totalQuestions > 0
          ? Math.round(
              (correctAnswers / totalQuestions) * 100
            )
          : 0;

      // Prepare complete question performance data
      const reportQuestions = interview.questions.map(
        (q) => {
          const answer = answers.find(
            (a) => a.questionId === q.id
          );

          return {
            question: q.questionText,
            selectedAnswer:
              answer?.selectedAnswer || "",
            correctAnswer: q.correctAnswer,
            isCorrect: answer?.isCorrect === true,
            explanation: q.explanation,
            category: q.category,
            difficulty: q.difficulty,
          };
        }
      );

      // Generate final AI report
      const report = await generateInterviewReport({
        role:
          interview.role || "Software Engineer",
        topic:
          interview.topic || "Mixed Technical",
        difficulty:
          interview.difficulty || "medium",
        totalQuestions,
        correctAnswers,
        questions: reportQuestions,
      });

      // Mark interview as completed
      await prisma.interview.update({
        where: {
          id: interview.id,
        },
        data: {
          status: "completed",
          currentQuestion: totalQuestions,
          score: percentage,
          feedback: JSON.stringify(report),
        },
      });

      return NextResponse.json({
        completed: true,
        isCorrect: result.isCorrect,
        score: result.score,
        feedback: result.feedback,
        overallScore: percentage,
        correctAnswers,
        totalQuestions,
        report,
      });
    }

    // Move to next question
    await prisma.interview.update({
      where: {
        id: interview.id,
      },
      data: {
        currentQuestion: nextIndex,
      },
    });

    const nextQuestion =
      interview.questions[nextIndex];

    return NextResponse.json({
      completed: false,

      isCorrect: result.isCorrect,
      score: result.score,
      feedback: result.feedback,

      nextQuestion: {
        id: nextQuestion.id,
        questionText: nextQuestion.questionText,
        category: nextQuestion.category,
        order: nextQuestion.order,
        options: JSON.parse(nextQuestion.options),
        difficulty: nextQuestion.difficulty,
      },
    });
  } catch (e: any) {
    console.error("ANSWER MCQ ERROR:", e);

    return NextResponse.json(
      {
        error:
          e?.message ||
          "Could not submit answer.",
      },
      { status: 500 }
    );
  }
}