// src/app/api/chat/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const groupId = searchParams.get("groupId");

  if (!groupId) {
    return NextResponse.json({ error: "Missing groupId" }, { status: 400 });
  }

  try {
    const messages = await prisma.message.findMany({
      where: { groupId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: true,
      },
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("Failed to load messages", err);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      groupId,
      content,
      username,
      userLevel,
      schoolName,
    }: {
      groupId?: string;
      content?: string;
      username?: string;
      userLevel?: string;
      schoolName?: string | null;
    } = body;

    if (!groupId || !content || !username) {
      return NextResponse.json(
        { error: "Missing groupId, content, or username" },
        { status: 400 }
      );
    }

    const level =
      userLevel === "highschool" || userLevel === "college"
        ? userLevel
        : "college";

    const sender = await prisma.user.upsert({
      where: { username },
      update: { level, schoolName: schoolName ?? null },
      create: {
        username,
        level,
        schoolName: schoolName ?? null,
      },
    });

    const message = await prisma.message.create({
      data: {
        content,
        groupId,
        senderId: sender.id,
      },
      include: {
        sender: true,
      },
    });

    return NextResponse.json({ message });
  } catch (err) {
    console.error("Failed to post message", err);
    return NextResponse.json(
      { error: "Failed to post message" },
      { status: 500 }
    );
  }
}
