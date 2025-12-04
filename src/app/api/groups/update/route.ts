// src/app/api/groups/update/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function daysArrayToString(days: string[] | undefined): string | null {
  if (!days || days.length === 0) return null;
  return days.join(",");
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);

    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const {
      groupId,
      description,
      days,
      time,
      location,
    } = body as {
      groupId?: string;
      description?: string;
      days?: string[];
      time?: string;
      location?: string;
    };

    if (!groupId) {
      return NextResponse.json(
        { error: "Missing groupId." },
        { status: 400 }
      );
    }

    const group = await prisma.studyGroup.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      return NextResponse.json(
        { error: "Group not found." },
        { status: 404 }
      );
    }

    const daysString = daysArrayToString(days);
    const timeString = time || null;
    const locationString = location || null;

    const updatedGroup = await prisma.studyGroup.update({
      where: { id: groupId },
      data: {
        description: description ?? null,
        days: daysString,
        time: timeString,
        location: locationString,
      },
      include: {
        creator: true,
        members: {
          include: {
            user: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        ok: true,
        group: updatedGroup,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Error in POST /api/groups/update:", err);
    return NextResponse.json(
      { error: "Failed to update group." },
      { status: 500 }
    );
  }
}
