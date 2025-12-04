// src/app/api/groups/delete/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const groupId = body?.groupId as string | undefined;

    if (!groupId) {
      return NextResponse.json(
        { error: "Missing groupId" },
        { status: 400 }
      );
    }

    // 1) Delete all chat messages for this group
    await prisma.message.deleteMany({
      where: { groupId },
    });

    // 2) Delete all members of this group
    await prisma.groupMember.deleteMany({
      where: { groupId },
    });

    // 3) Delete the group itself
    await prisma.studyGroup.delete({
      where: { id: groupId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/groups/delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete group" },
      { status: 500 }
    );
  }
}
