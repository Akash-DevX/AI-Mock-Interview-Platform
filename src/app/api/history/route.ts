import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export async function GET(request: Request){
  const userId=getUserId(request); if(!userId)return NextResponse.json({error:"Unauthorized"},{status:401});
  const [interviews,resumes,videos]=await Promise.all([
    prisma.interview.findMany({where:{userId},orderBy:{createdAt:"desc"},include:{questions:{include:{answer:true},orderBy:{order:"asc"}}},take:20}),
    prisma.resume.findMany({where:{userId},orderBy:{createdAt:"desc"},select:{id:true,originalName:true,atsScore:true,feedback:true,createdAt:true},take:20}),
    prisma.videoSession.findMany({where:{userId},orderBy:{createdAt:"desc"},take:20})
  ]);
  return NextResponse.json({interviews,resumes,videos});
}
