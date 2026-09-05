import Link from "next/link";
import { ArrowRight, BrainCircuit, FileText, Video, ShieldCheck } from "lucide-react";

export default function Home() {
  return <main className="min-h-screen overflow-hidden">
    <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(124,58,237,.25),transparent_35%),radial-gradient(circle_at_80%_30%,rgba(6,182,212,.16),transparent_35%)]"/>
    <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 text-center md:pt-28">
      <div className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-sm text-violet-200"><BrainCircuit size={16}/> AI-powered interview practice</div>
      <h1 className="text-5xl font-black tracking-tight md:text-7xl">Prepare smarter.<br/><span className="gradient-text">Interview better.</span></h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-400">Analyze your resume, practice realistic technical and behavioral interviews, and improve with structured feedback.</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3"><Link href="/signup" className="btn">Get started <ArrowRight size={18}/></Link><Link href="/login" className="rounded-lg border border-white/10 px-5 py-3 font-semibold hover:bg-white/5">Sign in</Link></div>
    </section>
    <section className="mx-auto grid max-w-6xl gap-5 px-6 pb-24 md:grid-cols-3">
      {[
        [FileText,"Resume Analyzer","Upload PDF/DOCX and get an ATS score plus actionable feedback."],
        [BrainCircuit,"AI Text Interview","Practice questions and receive answer-by-answer scoring."],
        [Video,"Video Simulator","Use your camera for a realistic practice session and performance report."]
      ].map(([Icon,title,desc]) => <div key={title as string} className="card p-6"><div className="mb-5 w-fit rounded-xl bg-violet-500/10 p-3 text-violet-300"><Icon size={24}/></div><h3 className="text-xl font-bold">{title as string}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{desc as string}</p></div>)}
    </section>
    <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 pb-12 text-sm text-slate-500"><ShieldCheck size={16}/> Passwords are hashed and sessions use signed JWTs.</div>
  </main>;
}
