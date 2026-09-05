"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
  const { login } = useAuth(); const router = useRouter();
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{await login(email,password);router.push("/dashboard")}catch(err){setError(err instanceof Error?err.message:"Login failed")}finally{setBusy(false)}}
  return <main className="grid min-h-screen place-items-center px-5"><form onSubmit={submit} className="card w-full max-w-md p-7"><h1 className="text-3xl font-black">Welcome back</h1><p className="mt-2 text-slate-400">Sign in to continue your interview practice.</p>{error&&<div className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}<div className="mt-6 space-y-4"><input className="input" type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/><input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required/></div><button className="btn mt-5 w-full" disabled={busy}>{busy?"Signing in…":"Sign in"}</button><p className="mt-5 text-center text-sm text-slate-400">No account? <Link className="text-violet-300" href="/signup">Create one</Link></p></form></main>;
}
