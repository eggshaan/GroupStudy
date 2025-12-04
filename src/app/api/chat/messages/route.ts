import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // keep this path the same as your existing working import

// GET /api/chat/messages?groupId=...
export async function GET(req: NextRequest) {
  try {
    const groupId = req.nextUrl.searchParams.get("groupId");

    if (!groupId) {
      return NextResponse.json(
        { error: "Missing groupId" },
        { status: 400 }
      );
    }

    const messages = await prisma.message.findMany({
      where: { groupId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: true,
      },
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("Error in GET /api/chat/messages:", err);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

// POST /api/chat/messages  (create a new message)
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

    // Ensure group exists
    const group = await prisma.studyGroup.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      return NextResponse.json(
        { error: "Group not found" },
        { status: 404 }
      );
    }

    // Upsert user by username
    const user = await prisma.user.upsert({
      where: { username },
      update: {
        level: userLevel || "college",
        schoolName: schoolName ?? null,
      },
      create: {
        username,
        level: userLevel || "college",
        schoolName: schoolName ?? null,
      },
    });

    const message = await prisma.message.create({
      data: {
        content,
        groupId,
        senderId: user.id,
      },
      include: {
        sender: true,
      },
    });

    return NextResponse.json({ message });
  } catch (err) {
    console.error("Error in POST /api/chat/messages:", err);
    return NextResponse.json(
      { error: "Failed to post message" },
      { status: 500 }
    );
  }
}

// DELETE /api/chat/messages  (delete a message)
// body: { messageId, username }
export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      messageId,
      username,
    }: {
      messageId?: string;
      username?: string;
    } = body;

    if (!messageId || !username) {
      return NextResponse.json(
        { error: "Missing messageId or username" },
        { status: 400 }
      );
    }

    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        sender: true,
        group: {
          include: {
            creator: true,
          },
        },
      },
    });

    if (!message) {
      return NextResponse.json(
        { error: "Message not found" },
        { status: 404 }
      );
    }

    const isSender = message.sender?.username === username;
    const isHost = message.group.creator?.username === username;

    if (!isSender && !isHost) {
      return NextResponse.json(
        { error: "Not allowed to delete this message" },
        { status: 403 }
      );
    }

    await prisma.message.delete({
      where: { id: messageId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error in DELETE /api/chat/messages:", err);
    return NextResponse.json(
      { error: "Failed to delete message" },
      { status: 500 }
    );
  }
}
