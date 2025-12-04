// src/app/api/groups/leave/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { User, StudyGroup, GroupMember } from "@prisma/client";

type GroupWithRelations = StudyGroup & {
  creator: User;
  members: (GroupMember & { user: User })[];
};

function serializeGroup(group: GroupWithRelations) {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    subject: group.subject,
    days: group.days,
    time: group.time,
    location: group.location,
    creator: {
      id: group.creator.id,
      username: group.creator.username,
      schoolName: group.creator.schoolName,
    },
    members: group.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      groupId: m.groupId,
      username: m.user.username,
      firstName: (m.user as any).firstName ?? null,
    })),
  };
}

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
