// src/app/api/groups/route.ts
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
    })),
  };
}

/**
 * GET /api/groups
 * Used by the dashboard to:
 *  - load the current user (if username is provided)
 *  - load groups the user has joined
 *  - load all groups
 *
 * Query params:
 *  - username (optional)
 *  - userLevel (optional, only used for future logic; we don’t upsert here)
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const username = url.searchParams.get("username") ?? "";
    // userLevel is not strictly needed here, but kept for future use
    const _userLevel = url.searchParams.get("userLevel") ?? undefined;

    let user: User | null = null;

    if (username) {
      // only read user; we do NOT upsert in GET
      user = await prisma.user.findUnique({
        where: { username },
      });
    }

    let joinedGroups: GroupWithRelations[] = [];
    if (user) {
      joinedGroups = (await prisma.studyGroup.findMany({
        where: {
          members: {
            some: { userId: user.id },
          },
        },
        include: {
          creator: true,
          members: {
            include: { user: true },
          },
        },
        orderBy: { createdAt: "desc" },
      })) as GroupWithRelations[];
    }

    const allGroups = (await prisma.studyGroup.findMany({
      include: {
        creator: true,
        members: {
          include: { user: true },
        },
      },
      orderBy: { createdAt: "desc" },
    })) as GroupWithRelations[];

    return NextResponse.json({
      user,
      joinedGroups: joinedGroups.map(serializeGroup),
      allGroups: allGroups.map(serializeGroup),
    });
  } catch (err: any) {
    console.error("GET /api/groups error:", err);

    const message =
      err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "Unknown error";

    return NextResponse.json(
      { error: `Failed to load groups: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * POST /api/groups
 * Creates a new group and automatically adds the creator as a member.
 *
 * Body:
 *  - name (string, required)
 *  - description (string | null)
 *  - days (string[] of short day labels, e.g. ["Mon","Wed"])
 *  - time (string | null, e.g. "18:00-19:00" or "18:00")
 *  - location (string | null)
 *  - subject ("math" | "science" | "cs" | "general" | "other")
 *  - customSubject (string, used when subject === "other")
 *  - userLevel ("highschool" | "college")
 *  - username (string, required)
 *  - schoolName (string | null)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const {
      name,
      description,
      days,
      time,
      location,
      subject,
      customSubject,
      userLevel,
      username,
      schoolName,
    } = body as {
      name?: string;
      description?: string;
      days?: string[];
      time?: string;
      location?: string;
      subject?: string;
      customSubject?: string;
      userLevel?: string;
      username?: string;
      schoolName?: string | null;
    };

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "Group name is required" },
        { status: 400 }
      );
    }

    if (!username || !username.trim()) {
      return NextResponse.json(
        { error: "Username is required" },
        { status: 400 }
      );
    }

    const normalizedLevel: "highschool" | "college" =
      userLevel === "highschool" || userLevel === "college"
        ? userLevel
        : "college";

    const trimmedSchool =
      typeof schoolName === "string" && schoolName.trim()
        ? schoolName.trim()
        : null;

    const daysArray = Array.isArray(days)
      ? (days as string[]).map((d) => d.trim()).filter(Boolean)
      : [];
    const daysStr = daysArray.join(",");

    let subjectLabel: string;
    if (subject === "other" && customSubject && customSubject.trim()) {
      subjectLabel = customSubject.trim();
    } else if (subject && subject.trim()) {
      subjectLabel = subject.trim();
    } else {
      subjectLabel = "general";
    }

    // 1. Upsert creator user by username
    const creator = await prisma.user.upsert({
      where: { username },
      update: {
        level: normalizedLevel,
        schoolName: trimmedSchool ?? undefined,
      },
      create: {
        username,
        level: normalizedLevel,
        schoolName: trimmedSchool ?? undefined,
      },
    });

    // 2. Create group
    const group = await prisma.studyGroup.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        subject: subjectLabel,
        days: daysStr || null,
        time: time && time.trim() ? time.trim() : null,
        location: location && location.trim() ? location.trim() : null,
        creatorId: creator.id,
      },
    });

    // 3. Add creator as member
    await prisma.groupMember.create({
      data: {
        groupId: group.id,
        userId: creator.id,
      },
    });

    // 4. Reload full group with relations
    const fullGroup = (await prisma.studyGroup.findUnique({
      where: { id: group.id },
      include: {
        creator: true,
        members: {
          include: { user: true },
        },
      },
    })) as GroupWithRelations | null;

    if (!fullGroup) {
      return NextResponse.json(
        { error: "Group created but could not be loaded" },
        { status: 500 }
      );
    }

    const safeGroup = serializeGroup(fullGroup);
    return NextResponse.json({ group: safeGroup });
  } catch (err: any) {
    console.error("POST /api/groups error:", err);

    const message =
      err && typeof err === "object" && "message" in err
        ? String(err.message)
        : "Unknown error";

    return NextResponse.json(
      { error: `Failed to create group: ${message}` },
      { status: 500 }
    );
  }
}
