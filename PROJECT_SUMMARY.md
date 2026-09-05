# Project Summary

AI Interview Platform is a full-stack Next.js application designed for technical interview preparation, combining AI-powered mock interviews, video interview practice, resume ATS analysis, authentication, and performance tracking.

## Project Structure

- `src/app` contains UI pages and API routes
- `src/components` contains reusable UI components
- `src/contexts` contains authentication state
- `src/lib` contains Prisma, JWT, and OpenAI AI helpers
- `prisma` contains the PostgreSQL database schema and migrations

## Implemented Features

1. User signup and login with JWT authentication.
2. Protected dashboard and user-specific data.
3. PDF/DOCX resume extraction and ATS analysis.
4. AI-powered technical MCQ interviews with role, topic, difficulty, and question-count selection.
5. Four-option MCQs with instant answer evaluation and explanations.
6. AI-generated final interview reports with scores, strengths, weaknesses, recommended topics, and interview readiness.
7. Video interview practice using camera, microphone, AI-generated technical questions, and speech recognition.
8. AI-based evaluation of spoken answers with technical and communication feedback.
9. Interview and resume analysis history.
10. PostgreSQL database management using Prisma ORM.

## AI Integration

The platform uses the OpenAI API to generate technical interview questions and analyze candidate performance. AI responses are returned in structured formats for reliable application processing.

## Current Limitations

- Video visual scoring is currently a lightweight practice score.
- Speech recognition depends on browser support.
- OpenAI API is required for AI-generated questions and AI performance reports.