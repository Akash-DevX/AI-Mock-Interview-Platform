import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY;

const client = apiKey
  ? new OpenAI({
      apiKey,
    })
  : null;

export type InterviewQuestionAI = {
  question: string;
  category: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
};

/**
 * Generate AI-powered MCQ interview questions.
 */
export async function generateInterviewQuestions({
  role,
  topic,
  difficulty,
  count,
}: {
  role: string;
  topic: string;
  difficulty: string;
  count: number;
}): Promise<InterviewQuestionAI[]> {
  if (!client) {
    throw new Error(
      "OpenAI API key is not configured."
    );
  }

  const safeCount = Math.min(
    Math.max(Number(count) || 10, 5),
    15
  );

  const prompt = `
Create ${safeCount} high-quality technical mock interview
MCQ questions.

Candidate role:
${role}

Technical topic:
${topic}

Difficulty:
${difficulty}

Requirements:

1. Questions must be relevant to the selected role.
2. Questions must test real technical knowledge.
3. Avoid trivial or generic questions.
4. Every question must have exactly 4 options.
5. Only ONE option can be correct.
6. correctAnswer must contain the exact text of the correct option.
7. Provide a concise but useful explanation.
8. Mix conceptual and practical questions.
9. Do not repeat questions.
10. Match the requested difficulty.
11. Questions should be useful for actual job interviews.
12. Do not ask behavioral questions because this is a technical MCQ interview.

Return ONLY valid JSON matching the requested schema.
`;

  const response = await client.responses.create({
    model: "gpt-5.6-luna",

    instructions: `
You are an expert technical interviewer and question designer.

Your job is to create realistic technical multiple-choice
interview questions for software engineering candidates.

Questions must be technically accurate and suitable for
real-world interviews.
`,

    input: prompt,

    text: {
      format: {
        type: "json_schema",

        name: "technical_interview_questions",

        strict: true,

        schema: {
          type: "object",

          properties: {
            questions: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  question: {
                    type: "string",
                  },

                  category: {
                    type: "string",
                  },

                  options: {
                    type: "array",

                    items: {
                      type: "string",
                    },

                    minItems: 4,
                    maxItems: 4,
                  },

                  correctAnswer: {
                    type: "string",
                  },

                  explanation: {
                    type: "string",
                  },

                  difficulty: {
                    type: "string",

                    enum: [
                      "easy",
                      "medium",
                      "hard",
                    ],
                  },
                },

                required: [
                  "question",
                  "category",
                  "options",
                  "correctAnswer",
                  "explanation",
                  "difficulty",
                ],

                additionalProperties: false,
              },
            },
          },

          required: ["questions"],

          additionalProperties: false,
        },
      },
    },
  });

  const parsed = JSON.parse(
    response.output_text
  );

  if (
    !parsed.questions ||
    !Array.isArray(parsed.questions)
  ) {
    throw new Error(
      "AI returned an invalid question format."
    );
  }

  return parsed.questions
    .slice(0, safeCount)
    .map((q: any) => ({
      question: String(q.question),

      category: String(
        q.category || topic
      ),

      options: Array.isArray(q.options)
        ? q.options
            .slice(0, 4)
            .map((option: any) =>
              String(option)
            )
        : [],

      correctAnswer: String(
        q.correctAnswer
      ),

      explanation: String(
        q.explanation
      ),

      difficulty:
        q.difficulty === "easy" ||
        q.difficulty === "hard"
          ? q.difficulty
          : "medium",
    }));
}

/**
 * Evaluate the candidate's MCQ answer.
 */
export async function evaluateMCQAnswer({
  question,
  selectedAnswer,
  correctAnswer,
  explanation,
}: {
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  explanation: string;
}) {
  const isCorrect =
    selectedAnswer.trim() ===
    correctAnswer.trim();

  return {
    isCorrect,

    score: isCorrect ? 10 : 0,

    feedback: isCorrect
      ? `Correct! ${explanation}`
      : `Incorrect. The correct answer is "${correctAnswer}". ${explanation}`,
  };
}

/**
 * Generate final AI performance insights.
 */
export async function generateInterviewReport({
  role,
  topic,
  difficulty,
  totalQuestions,
  correctAnswers,
  questions,
}: {
  role: string;
  topic: string;
  difficulty: string;
  totalQuestions: number;
  correctAnswers: number;
  questions: Array<{
    question: string;
    category: string;
    difficulty: string;
    isCorrect: boolean;
  }>;
}) {
  if (!client) {
    throw new Error(
      "OpenAI API key is not configured."
    );
  }

  const percentage = Math.round(
    (correctAnswers / totalQuestions) * 100
  );

  const response = await client.responses.create({
    model: "gpt-5.6-luna",

    instructions: `
You are an expert technical interviewer.

Analyze the candidate's completed mock interview.

Give practical and honest feedback.

Do not simply repeat the score.

Identify:
- strong technical areas
- weak technical areas
- topic-wise performance
- interview readiness
- what the candidate should study next
- practical recommendations

Return ONLY valid JSON.
`,

    input: `
Role:
${role}

Topic:
${topic}

Difficulty:
${difficulty}

Total questions:
${totalQuestions}

Correct answers:
${correctAnswers}

Score:
${percentage}/100

Question performance:
${JSON.stringify(questions)}
`,

    text: {
      format: {
        type: "json_schema",

        name: "interview_report",

        strict: true,

        schema: {
          type: "object",

          properties: {
            overallSummary: {
              type: "string",
            },

            strengths: {
              type: "array",
              items: {
                type: "string",
              },
            },

            weaknesses: {
              type: "array",
              items: {
                type: "string",
              },
            },

            recommendations: {
              type: "array",
              items: {
                type: "string",
              },
            },

            topicsToStudy: {
              type: "array",
              items: {
                type: "string",
              },
            },

            interviewReadiness: {
              type: "string",
            },
          },

          required: [
            "overallSummary",
            "strengths",
            "weaknesses",
            "recommendations",
            "topicsToStudy",
            "interviewReadiness",
          ],

          additionalProperties: false,
        },
      },
    },
  });

  return JSON.parse(
    response.output_text
  );
}

/**
 * Generate AI questions for Video Interview.
 */
export async function generateVideoInterviewQuestions({
  role,
  topic,
  difficulty,
  count,
}: {
  role: string;
  topic: string;
  difficulty: string;
  count: number;
}) {
  if (!client) {
    throw new Error("OpenAI API key is not configured.");
  }

  const safeCount = Math.min(
    Math.max(Number(count) || 5, 5),
    10
  );

  const response = await client.responses.create({
    model: "gpt-5.6-luna",

    instructions: `
You are an expert technical interviewer.

Create realistic technical interview questions for a
candidate doing a VIDEO mock interview.

The candidate will answer each question verbally.

Questions should:
- be relevant to the selected role and topic
- test practical technical knowledge
- be suitable for spoken answers
- encourage the candidate to explain their reasoning
- avoid MCQ format
- avoid behavioral questions
- avoid duplicate questions
- match the requested difficulty
`,

    input: `
Role: ${role}
Topic: ${topic}
Difficulty: ${difficulty}
Number of questions: ${safeCount}

Return exactly ${safeCount} questions.
`,

    text: {
      format: {
        type: "json_schema",

        name: "video_interview_questions",

        strict: true,

        schema: {
          type: "object",

          properties: {
            questions: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  question: {
                    type: "string",
                  },

                  category: {
                    type: "string",
                  },

                  difficulty: {
                    type: "string",
                    enum: [
                      "easy",
                      "medium",
                      "hard",
                    ],
                  },
                },

                required: [
                  "question",
                  "category",
                  "difficulty",
                ],

                additionalProperties: false,
              },
            },
          },

          required: ["questions"],

          additionalProperties: false,
        },
      },
    },
  });

  const parsed = JSON.parse(response.output_text);

  if (
    !parsed.questions ||
    !Array.isArray(parsed.questions)
  ) {
    throw new Error(
      "AI returned an invalid video question format."
    );
  }

  return parsed.questions
    .slice(0, safeCount)
    .map((q: any) => ({
      question: String(q.question),
      category: String(q.category || topic),
      difficulty:
        q.difficulty === "easy" ||
        q.difficulty === "hard"
          ? q.difficulty
          : "medium",
    }));
}


/**
 * Generate final AI report for Video Interview.
 */
export async function generateVideoInterviewReport({
  role,
  topic,
  difficulty,
  answers,
}: {
  role: string;
  topic: string;
  difficulty: string;
  answers: Array<{
    question: string;
    answer: string;
  }>;
}) {
  if (!client) {
    throw new Error("OpenAI API key is not configured.");
  }

  const response = await client.responses.create({
    model: "gpt-5.6-luna",

    instructions: `
You are an expert technical interviewer.

Analyze a candidate's answers from a technical video mock
interview.

Evaluate:
- technical correctness
- depth of explanation
- clarity
- communication
- practical understanding
- confidence based only on the answer content

Do not invent information about the candidate.

Provide:
- overall score
- content score
- communication score
- strengths
- weaknesses
- recommended topics
- interview readiness
- concise overall report

Return ONLY valid JSON.
`,

    input: `
Candidate Role:
${role}

Topic:
${topic}

Difficulty:
${difficulty}

Candidate Answers:
${JSON.stringify(answers)}
`,

    text: {
      format: {
        type: "json_schema",

        name: "video_interview_report",

        strict: true,

        schema: {
          type: "object",

          properties: {
            overallScore: {
              type: "number",
            },

            contentScore: {
              type: "number",
            },

            communicationScore: {
              type: "number",
            },

            strengths: {
              type: "array",
              items: {
                type: "string",
              },
            },

            weaknesses: {
              type: "array",
              items: {
                type: "string",
              },
            },

            recommendedTopics: {
              type: "array",
              items: {
                type: "string",
              },
            },

            interviewReadiness: {
              type: "string",
            },

            report: {
              type: "string",
            },
          },

          required: [
            "overallScore",
            "contentScore",
            "communicationScore",
            "strengths",
            "weaknesses",
            "recommendedTopics",
            "interviewReadiness",
            "report",
          ],

          additionalProperties: false,
        },
      },
    },
  });

  return JSON.parse(response.output_text);
}