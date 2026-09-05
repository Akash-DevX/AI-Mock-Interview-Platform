import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  const userId = getUserId(request);

  if (!userId) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const form = await request.formData();

    const file = form.get("file");
    const jobDescription = String(
      form.get("jobDescription") || ""
    );

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          error: "Please upload a PDF or DOCX resume.",
        },
        { status: 400 }
      );
    }

    const max = Number(
      process.env.MAX_FILE_SIZE || 10485760
    );

    if (file.size > max) {
      return NextResponse.json(
        {
          error: "File is too large. Maximum size is 10MB.",
        },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();

    if (
      !fileName.endsWith(".pdf") &&
      !fileName.endsWith(".docx")
    ) {
      return NextResponse.json(
        {
          error: "Only PDF and DOCX files are supported.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // Extract text from uploaded resume
    // --------------------------------------------------

    const bytes = Buffer.from(await file.arrayBuffer());

    let resumeText = "";

    if (fileName.endsWith(".pdf")) {
      const parsed = await pdf(bytes);
      resumeText = parsed.text;
    }

    if (fileName.endsWith(".docx")) {
      const parsed = await mammoth.extractRawText({
        buffer: bytes,
      });

      resumeText = parsed.value;
    }

    resumeText = resumeText.trim();

    if (!resumeText) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this resume.",
        },
        { status: 400 }
      );
    }

    // --------------------------------------------------
    // Check OpenAI API key
    // --------------------------------------------------

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        {
          error:
            "OpenAI API key is not configured. Add OPENAI_API_KEY to your .env file.",
        },
        { status: 500 }
      );
    }

    // Limit the amount of resume text sent to the model.
    // This keeps API usage reasonable.
    const resumeForAI = resumeText.slice(0, 20000);

    const jobForAI = jobDescription
      ? jobDescription.slice(0, 12000)
      : "No specific job description was provided.";

    // --------------------------------------------------
    // REAL AI RESUME ANALYSIS
    // --------------------------------------------------

    const response = await openai.responses.create({
      model: "gpt-5.6-luna",

      instructions: `
You are an expert ATS resume analyzer and professional technical recruiter.

Analyze the candidate's resume against the provided job description.

The ATS score must be based ONLY on the actual resume content and job description provided.

Do NOT give every resume a fixed or default score.

Evaluate:

1. Keyword match
2. Required skills
3. Technical skills
4. Relevant experience
5. Education
6. Projects
7. Resume structure
8. ATS readability
9. Measurable achievements
10. Relevance to the target job

Scoring rules:

0-39 = Very weak match
40-59 = Needs significant improvement
60-74 = Average
75-89 = Strong
90-100 = Excellent

Be realistic. A weak resume should receive a low score.
A strong resume should receive a high score.

Return ONLY valid JSON.
`,

      input: `
JOB DESCRIPTION:

${jobForAI}


RESUME:

${resumeForAI}
`,

      text: {
        format: {
          type: "json_schema",
          name: "resume_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              atsScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },

              summary: {
                type: "string",
              },

              strengths: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              improvements: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              matchedSkills: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              missingSkills: {
                type: "array",
                items: {
                  type: "string",
                },
              },

              experienceScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },

              skillsScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },

              formattingScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },

              keywordScore: {
                type: "integer",
                minimum: 0,
                maximum: 100,
              },
            },

            required: [
              "atsScore",
              "summary",
              "strengths",
              "improvements",
              "matchedSkills",
              "missingSkills",
              "experienceScore",
              "skillsScore",
              "formattingScore",
              "keywordScore",
            ],

            additionalProperties: false,
          },
        },
      },
    });

    // --------------------------------------------------
    // Parse AI result
    // --------------------------------------------------

    let analysis: any;

    try {
      analysis = JSON.parse(response.output_text);
    } catch (parseError) {
      console.error(
        "AI JSON parsing error:",
        parseError
      );

      return NextResponse.json(
        {
          error:
            "AI returned an invalid analysis response.",
        },
        { status: 500 }
      );
    }

    // --------------------------------------------------
    // Prepare feedback for database
    // --------------------------------------------------

    const feedback = JSON.stringify({
      summary: analysis.summary,
      strengths: analysis.strengths,
      improvements: analysis.improvements,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      experienceScore: analysis.experienceScore,
      skillsScore: analysis.skillsScore,
      formattingScore: analysis.formattingScore,
      keywordScore: analysis.keywordScore,
    });

    // --------------------------------------------------
    // Save analysis
    // --------------------------------------------------

    const saved = await prisma.resume.create({
      data: {
        userId,
        filename: `${Date.now()}-${file.name}`,
        originalName: file.name,
        content: resumeText,
        atsScore: analysis.atsScore,
        feedback,
      },
    });

    // --------------------------------------------------
    // Return result to frontend
    // --------------------------------------------------

    return NextResponse.json({
      resumeId: saved.id,
      filename: file.name,

      atsScore: analysis.atsScore,

      summary: analysis.summary,

      strengths: analysis.strengths,

      improvements: analysis.improvements,

      matchedSkills: analysis.matchedSkills,

      missingSkills: analysis.missingSkills,

      experienceScore: analysis.experienceScore,

      skillsScore: analysis.skillsScore,

      formattingScore: analysis.formattingScore,

      keywordScore: analysis.keywordScore,

      feedback,
    });
  } catch (error: any) {
    console.error(
      "RESUME ANALYSIS ERROR:",
      error
    );

    return NextResponse.json(
      {
        error:
          error?.message ||
          "Resume analysis failed.",
      },
      { status: 500 }
    );
  }
}