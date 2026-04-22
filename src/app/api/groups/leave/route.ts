// src/app/api/groups/leave/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { type GroupWithRelations, serializeGroup } from "@/lib/groups";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { groupId, username } = body as {
      groupId: string;
      username: string;
    };

    if (!groupId || !username) {
      return NextResponse.json(
        { error: "Missing groupId or username" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      // if user doesn't exist, just return success-ish
      return NextResponse.json({ group: null });
    }

    await prisma.groupMember.deleteMany({
      where: {
        groupId,
        userId: user.id,
      },
    });

    const group = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: {
        creator: true,
        members: {
          include: { user: true },
        },
      },
    });

    if (!group) {
      return NextResponse.json({ group: null });
    }

    const safeGroup = serializeGroup(group as GroupWithRelations);
    return NextResponse.json({ group: safeGroup });
  } catch (err) {
    console.error("POST /api/groups/leave error:", err);
    return NextResponse.json(
      { error: "Failed to leave group" },
      { status: 500 }
    );
  }
}
