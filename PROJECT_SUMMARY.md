# Project Summary

The project keeps the original single-root Next.js full-stack structure:
- `src/app` contains UI pages and API routes
- `src/components` contains reusable UI
- `src/contexts` contains authentication state
- `src/lib` contains Prisma, JWT and AI helpers
- `prisma` contains PostgreSQL schema and migration

Implemented flows:
1. Signup/login with JWT.
2. Protected dashboard.
3. PDF/DOCX resume extraction and ATS scoring.
4. Optional OpenAI feedback with fallback when no key is configured.
5. Five-question text interview with per-answer scoring and persistence.
6. Browser camera/microphone video practice and saved mock report.
7. History for interviews and resume analyses.
