"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Nav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const path = usePathname();
  if (!user) return null;
  const links = [
    ["/dashboard", "Dashboard"], ["/resume-analyzer", "Resume"], ["/text-interview", "Text Interview"],
    ["/video-interview", "Video Interview"], ["/history", "History"]
  ];
  return <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur">
    <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
      <Link href="/dashboard" className="mr-3 flex items-center gap-2 font-bold"><span className="rounded-lg bg-violet-600 p-2"><Sparkles size={17}/></span> AI Interview</Link>
      <nav className="hidden flex-1 gap-1 md:flex">
        {links.map(([href,label]) => <Link key={href} href={href} className={`rounded-lg px-3 py-2 text-sm ${path===href ? "bg-white/10 text-white":"text-slate-400 hover:text-white"}`}>{label}</Link>)}
      </nav>
      <div className="ml-auto flex items-center gap-3 text-sm text-slate-300"><span className="hidden sm:inline">{user.name || user.email}</span><button onClick={()=>{logout();router.push("/")}} className="rounded-lg border border-white/10 p-2 hover:bg-white/10"><LogOut size={17}/></button></div>
    </div>
  </header>;
}
