# AI Interview Platform

An AI-powered full-stack interview preparation platform built with Next.js, PostgreSQL, Prisma, and OpenAI.

The platform helps candidates prepare for technical interviews through AI-generated MCQ interviews, video interview practice, resume ATS analysis, performance reports, and interview history.

---

## 🚀 Features

### 🤖 AI Technical MCQ Interview

Create personalized mock interviews based on:

- Developer role
- Technical topic
- Difficulty level
- Number of questions

**Supported Roles:**

- Frontend Developer
- Backend Developer
- Full Stack Developer
- MERN Stack Developer
- Java Developer
- Python Developer
- Data Analyst
- Data Scientist
- DevOps Engineer
- Software Engineer

**Supported Topics:**

- JavaScript
- React
- Next.js
- Node.js
- MongoDB
- SQL
- DSA
- System Design
- Mixed Technical

Each question includes 4 options, instant answer evaluation, explanation, difficulty level, and technical category.

After completing the interview, AI generates a performance report with score, strengths, weaknesses, recommended topics, and interview readiness.

### 🎥 Video Interview Practice

Practice technical interviews using your camera and microphone with AI-generated questions, speech recognition, spoken answer transcription, and AI-based technical and communication analysis.

### 📄 Resume ATS Analyzer

Upload PDF or DOCX resumes and analyze ATS compatibility, technical skills, resume content, improvements, and interview preparation insights.

### 🔐 Authentication

Secure user authentication using:

- JWT
- bcryptjs
- Protected routes
- User-specific data

### 📊 Dashboard & History

Users can view their previous activities and interview performance, including:

- MCQ interview results
- Video interview sessions
- Resume analysis
- Scores
- AI-generated feedback

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes, Node.js, JWT, bcryptjs
- **Database:** PostgreSQL, Prisma ORM
- **AI:** OpenAI API
- **Document Processing:** PDF and DOCX parsing

---

## 🏗️ Architecture

```text
                    AI Interview Platform
                            │
            ┌───────────────┼───────────────┐
            │               │               │
        Frontend         API Routes       Database
            │               │               │
         Next.js         Next.js API      PostgreSQL
         React           Endpoints       + Prisma
            │               │
            │               ├── Authentication
            │               ├── Resume Analysis
            │               ├── MCQ Interview
            │               ├── Video Interview
            │               └── History
            │
            └────────────── OpenAI API


 ⚙️ Setup

Install Node.js and PostgreSQL, clone the repository, install dependencies, configure the environment variables, and set up the database.

npm install
npx prisma generate
npx prisma db push
npm run dev

Open http://localhost:3000 in your browser.

📌 Main Routes
/dashboard
/resume-analyzer
/text-interview
/video-interview
/history
/login
/signup
⚠️ Note

OpenAI API is required for AI-generated interview questions and AI reports.

Never commit .env files or API keys to GitHub.