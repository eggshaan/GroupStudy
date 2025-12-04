// src/app/api/groups/join/route.ts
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
    // --- parse + validate body defensively ---
    const body = await req.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const groupId = String((body as any).groupId ?? "");
    const username = String((body as any).username ?? "");
    const userLevelRaw = (body as any).userLevel as string | undefined;
    const schoolNameRaw = (body as any).schoolName as string | null | undefined;

    if (!groupId || !username) {
      return NextResponse.json(
        { error: "Missing groupId or username" },
        { status: 400 }
      );
    }

    const level: "highschool" | "college" =
      userLevelRaw === "highschool" || userLevelRaw === "college"
        ? userLevelRaw
        : "college";

    const schoolName =
      typeof schoolNameRaw === "string" && schoolNameRaw.trim()
        ? schoolNameRaw
        : null;

    // --- upsert user by username ---
    const user = await prisma.user.upsert({
      where: { username },
      update: {
        level,
        schoolName: schoolName ?? undefined,
      },
      create: {
        username,
        level,
        schoolName: schoolName ?? undefined,
      },
    });

    // --- make sure the group exists before creating membership ---
    const existingGroup = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      select: { id: true },
    });

    if (!existingGroup) {
      return NextResponse.json(
        { error: "Group not found" },
        { status: 404 }
      );
    }

    // --- only create membership if not already in group ---
    const existingMembership = await prisma.groupMember.findFirst({
      where: {
        groupId,
        userId: user.id,
      },
    });

    if (!existingMembership) {
      await prisma.groupMember.create({
        data: {
          groupId,
          userId: user.id,
        },
      });
    }

    // --- reload group + members for the response ---
    const fullGroup = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: {
        creator: true,
        members: {
          include: { user: true },
        },
      },
    });

    if (!fullGroup) {
      return NextResponse.json(
        { error: "Group not found after join" },
        { status: 500 }
      );
    }

    const safeGroup = serializeGroup(fullGroup as GroupWithRelations);
    return NextResponse.json({ group: safeGroup });
  } catch (err: any) {
    console.error("POST /api/groups/join error:", err);

    const message =
      err && typeof err === "object" && "message" in err
        ? String((err as any).message)
        : "Unknown error";

    // send back the *real* message so you can see it in the browser console
    return NextResponse.json(
      { error: `Failed to join group: ${message}` },
      { status: 500 }
    );
  }
}
