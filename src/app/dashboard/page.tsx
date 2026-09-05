"use client";
import Link from "next/link";
import { ArrowRight, FileText, MessageSquare, Video } from "lucide-react";
import Nav from "@/components/Nav"; import Protected from "@/components/Protected"; import { useAuth } from "@/contexts/AuthContext";

export default function Dashboard(){return <Protected><Nav/><DashboardBody/></Protected>}
function DashboardBody(){const{user}=useAuth();return <main className="mx-auto max-w-7xl px-5 py-10"><p className="text-sm text-violet-300">Your workspace</p><h1 className="mt-2 text-4xl font-black">Hi, {user?.name||"there"} 👋</h1><p className="mt-2 text-slate-400">Choose a tool and start improving.</p><div className="mt-9 grid gap-5 md:grid-cols-3">{[
["/resume-analyzer",FileText,"Resume Analyzer","Get an ATS score and improve your resume."],
["/text-interview",MessageSquare,"Text Interview","Practice a five-question AI interview."],
["/video-interview",Video,"Video Interview","Practice on camera and receive a report."]
].map(([href,Icon,title,desc])=><Link href={href as string} key={title as string} className="card group p-6 hover:-translate-y-1 hover:border-violet-400/30"><div className="mb-6 flex items-center justify-between"><span className="rounded-xl bg-violet-500/10 p-3 text-violet-300"><Icon size={25}/></span><ArrowRight className="text-slate-600 group-hover:text-white"/></div><h2 className="text-xl font-bold">{title as string}</h2><p className="mt-2 text-sm leading-6 text-slate-400">{desc as string}</p></Link>)}</div></main>}
