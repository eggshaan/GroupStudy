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

    const { groupId, memberId, requesterUsername } = body as {
      groupId?: string;
      memberId?: string;
      requesterUsername?: string;
    };

    if (!groupId || !memberId || !requesterUsername) {
      return NextResponse.json(
        { error: "Missing groupId, memberId, or requesterUsername." },
        { status: 400 }
      );
    }

    const requester = await prisma.user.findUnique({
      where: { username: requesterUsername },
    });

    if (!requester) {
      return NextResponse.json(
        { error: "Requester not found." },
        { status: 404 }
      );
    }

    const membership = await prisma.groupMember.findFirst({
      where: {
        id: memberId,
        groupId,
      },
      include: {
        group: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Membership not found." },
        { status: 404 }
      );
    }

    const isSelf = membership.userId === requester.id;
    const isCreator = membership.group.creatorId === requester.id;

    if (!isSelf && !isCreator) {
      return NextResponse.json(
        { error: "Forbidden: Not authorized to remove this member." },
        { status: 403 }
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
