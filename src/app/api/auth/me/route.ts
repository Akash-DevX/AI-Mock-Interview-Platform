import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET(request: Request) {
  const id = getUserId(request);
  if (!id) return NextResponse.json({ error:"Unauthorized" }, { status:401 });
  const user = await prisma.user.findUnique({ where:{id}, select:{id:true,email:true,name:true,createdAt:true,updatedAt:true} });
  if (!user) return NextResponse.json({ error:"User not found" }, { status:404 });
  return NextResponse.json({ user });
}
