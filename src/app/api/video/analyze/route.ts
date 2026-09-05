import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import {
  generateVideoInterviewQuestions,
  generateVideoInterviewReport,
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

    const action = String(body?.action || "analyze");

    // =========================
    // START VIDEO INTERVIEW
    // =========================
    if (action === "start") {
      const role = String(
        body?.role || "Full Stack Developer"
      );

      const topic = String(
        body?.topic || "Mixed Technical"
      );

      const difficulty = String(
        body?.difficulty || "medium"
      );

      const count = Math.min(
        Math.max(Number(body?.count) || 5, 5),
        10
      );

      const questions =
        await generateVideoInterviewQuestions({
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

      const interview =
        await prisma.videoSession.create({
          data: {
            userId,

            sessionData: JSON.stringify({
              role,
              topic,
              difficulty,
              questions,
              answers: [],
            }),

            visualScore: null,
            vocalScore: null,
            contentScore: null,
            finalScore: null,
            report: null,
          },
        });

      return NextResponse.json({
        sessionId: interview.id,
        role,
        topic,
        difficulty,
        questions,
      });
    }

    // =========================
    // ANALYZE VIDEO INTERVIEW
    // =========================

    const sessionId = String(
      body?.sessionId || ""
    );

    const role = String(
      body?.role || "Full Stack Developer"
    );

    const topic = String(
      body?.topic || "Mixed Technical"
    );

    const difficulty = String(
      body?.difficulty || "medium"
    );

    const answers = Array.isArray(body?.answers)
      ? body.answers
      : [];

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required." },
        { status: 400 }
      );
    }

    if (!answers.length) {
      return NextResponse.json(
        { error: "No interview answers were provided." },
        { status: 400 }
      );
    }

    const session =
      await prisma.videoSession.findFirst({
        where: {
          id: sessionId,
          userId,
        },
      });

    if (!session) {
      return NextResponse.json(
        { error: "Video interview session not found." },
        { status: 404 }
      );
    }

    const cleanAnswers = answers.map(
      (item: any) => ({
        question: String(
          item?.question || ""
        ),

        answer: String(
          item?.answer || ""
        ),
      })
    );

    const aiReport =
      await generateVideoInterviewReport({
        role,
        topic,
        difficulty,
        answers: cleanAnswers,
      });

    const overallScore = Math.max(
      0,
      Math.min(
        100,
        Number(aiReport.overallScore || 0)
      )
    );

    const contentScore = Math.max(
      0,
      Math.min(
        100,
        Number(aiReport.contentScore || 0)
      )
    );

    const vocalScore = Math.max(
      0,
      Math.min(
        100,
        Number(
          aiReport.communicationScore || 0
        )
      )
    );

    // Lightweight visual practice score.
    const visualScore = 75;

    const report = JSON.stringify({
      overallScore,
      contentScore,
      communicationScore: vocalScore,
      visualScore,

      strengths:
        aiReport.strengths || [],

      weaknesses:
        aiReport.weaknesses || [],

      recommendedTopics:
        aiReport.recommendedTopics || [],

      interviewReadiness:
        aiReport.interviewReadiness || "",

      report:
        aiReport.report || "",

      answers: cleanAnswers,
    });

    await prisma.videoSession.update({
      where: {
        id: sessionId,
      },

      data: {
        sessionData: JSON.stringify({
          role,
          topic,
          difficulty,
          answers: cleanAnswers,
        }),

        visualScore,
        vocalScore,
        contentScore,
        finalScore: overallScore,
        report,
      },
    });

    return NextResponse.json({
      sessionId,

      visualScore,

      vocalScore,

      contentScore,

      finalScore: overallScore,

      strengths:
        aiReport.strengths || [],

      weaknesses:
        aiReport.weaknesses || [],

      recommendedTopics:
        aiReport.recommendedTopics || [],

      interviewReadiness:
        aiReport.interviewReadiness || "",

      report:
        aiReport.report || "",
    });
  } catch (error: any) {
    console.error(
      "VIDEO INTERVIEW ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error?.message ||
          "Video interview failed.",
      },
      { status: 500 }
    );
  }
}