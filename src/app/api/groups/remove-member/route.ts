// src/app/api/groups/remove-member/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);

    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON body." },
        { status: 400 }
      );
    }

    const { groupId, memberId } = body as {
      groupId?: string;
      memberId?: string;
    };

    if (!groupId || !memberId) {
      return NextResponse.json(
        { error: "Missing groupId or memberId." },
        { status: 400 }
      );
    }

    const membership = await prisma.groupMember.findFirst({
      where: {
        id: memberId,
        groupId,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Membership not found." },
        { status: 404 }
      );
    }

    await prisma.groupMember.delete({
      where: { id: membership.id },
    });

    // Optionally return updated group
    const updatedGroup = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: {
        creator: true,
        members: {
          include: { user: true },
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
    console.error("Error in POST /api/groups/remove-member:", err);
    return NextResponse.json(
      { error: "Failed to remove member." },
      { status: 500 }
    );
  }
}
