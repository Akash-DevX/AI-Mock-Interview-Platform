import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import pdf from "pdf-parse";
import mammoth from "mammoth";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenAI({ apiKey }) : null;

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
    const jobDescription = String(form.get("jobDescription") || "");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF or DOCX resume." },
        { status: 400 }
      );
    }

    const max = Number(process.env.MAX_FILE_SIZE || 10485760);

    if (file.size > max) {
      return NextResponse.json(
        { error: "File is too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();

    if (!fileName.endsWith(".pdf") && !fileName.endsWith(".docx")) {
      return NextResponse.json(
        { error: "Only PDF and DOCX files are supported." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    let resumeText = "";

    if (fileName.endsWith(".pdf")) {
      const parsed = await pdf(bytes);
      resumeText = parsed.text;
    }

    if (fileName.endsWith(".docx")) {
      const parsed = await mammoth.extractRawText({ buffer: bytes });
      resumeText = parsed.value;
    }

    resumeText = resumeText.trim();

    if (!resumeText) {
      return NextResponse.json(
        { error: "Could not extract readable text from this resume." },
        { status: 400 }
      );
    }

    if (!genAI) {
      return NextResponse.json(
        {
          error:
            "Gemini API key is not configured. Add GEMINI_API_KEY to your .env file.",
        },
        { status: 500 }
      );
    }

    const resumeForAI = resumeText.slice(0, 20000);
    const jobForAI = jobDescription
      ? jobDescription.slice(0, 12000)
      : "No specific job description was provided.";

    const response = await genAI.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
Analyze the candidate's resume against the provided job description.

The ATS score must be based ONLY on the actual resume content and job description provided. Do not give every resume a fixed or default score.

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

Be realistic. A weak resume should receive a low score. A strong resume should receive a high score.
Return only a valid JSON object with exactly these fields:
{
  "atsScore": integer from 0 to 100,
  "summary": "string",
  "strengths": ["string"],
  "improvements": ["string"],
  "matchedSkills": ["string"],
  "missingSkills": ["string"],
  "experienceScore": integer from 0 to 100,
  "skillsScore": integer from 0 to 100,
  "formattingScore": integer from 0 to 100,
  "keywordScore": integer from 0 to 100
}

JOB DESCRIPTION:
${jobForAI}

RESUME:
${resumeForAI}
`,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const outputText = response.text;

    if (!outputText) {
      return NextResponse.json(
        { error: "Gemini returned an empty analysis response." },
        { status: 500 }
      );
    }

    let analysis: any;

    try {
      analysis = JSON.parse(outputText);
    } catch (parseError) {
      console.error("AI JSON parsing error:", parseError);
      return NextResponse.json(
        { error: "AI returned an invalid analysis response." },
        { status: 500 }
      );
    }

    const scoreFields = [
      "atsScore",
      "experienceScore",
      "skillsScore",
      "formattingScore",
      "keywordScore",
    ];

    for (const field of scoreFields) {
      if (
        !Number.isInteger(analysis[field]) ||
        analysis[field] < 0 ||
        analysis[field] > 100
      ) {
        return NextResponse.json(
          { error: "AI returned an invalid score in the analysis." },
          { status: 500 }
        );
      }
    }

    const arrayFields = [
      "strengths",
      "improvements",
      "matchedSkills",
      "missingSkills",
    ];

    if (
      typeof analysis.summary !== "string" ||
      arrayFields.some((field) => !Array.isArray(analysis[field]))
    ) {
      return NextResponse.json(
        { error: "AI returned an incomplete analysis response." },
        { status: 500 }
      );
    }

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
    console.error("RESUME ANALYSIS ERROR:", error);

    return NextResponse.json(
      { error: error?.message || "Resume analysis failed." },
      { status: 500 }
    );
  }
}
