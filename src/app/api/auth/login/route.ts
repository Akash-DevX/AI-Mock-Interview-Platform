import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    const user = await prisma.user.findUnique({ where: { email: String(email || "").trim().toLowerCase() } });
    if (!user || !(await verifyPassword(String(password || ""), user.password))) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    return NextResponse.json({ user: { id:user.id,email:user.email,name:user.name,createdAt:user.createdAt,updatedAt:user.updatedAt }, token: generateToken(user.id) });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Login failed. Check your database connection." }, { status: 500 }); }
}
