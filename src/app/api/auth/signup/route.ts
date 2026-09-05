import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken, hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();
    const normalized = String(email || "").trim().toLowerCase();
    if (!normalized || !password || String(password).length < 8) return NextResponse.json({ error: "Valid email and password (8+ chars) are required." }, { status: 400 });
    const exists = await prisma.user.findUnique({ where: { email: normalized } });
    if (exists) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const user = await prisma.user.create({ data: { name: String(name || "").trim() || null, email: normalized, password: await hashPassword(password) } });
    return NextResponse.json({ user: { id:user.id,email:user.email,name:user.name,createdAt:user.createdAt,updatedAt:user.updatedAt }, token: generateToken(user.id) }, { status: 201 });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Unable to create account. Check your database connection." }, { status: 500 }); }
}
