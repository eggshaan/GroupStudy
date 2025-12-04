// src/app/api/auth/check-username/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username");

  if (!username) {
    return NextResponse.json(
      { error: "Missing username" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { username },
  });

  return NextResponse.json(
    { available: !existing },
    { status: 200 }
  );
}
