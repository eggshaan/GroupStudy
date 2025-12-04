// src/app/api/auth/signup/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const {
      firstName,
      lastName,
      username,
      password,
      level,
      schoolName,
    } = await req.json();

    // Basic validation
    if (!firstName || !lastName || !username || !password || !level) {
      return NextResponse.json(
        { error: "Missing required fields." },
        { status: 400 }
      );
    }

    // Enforce username uniqueness
    const existing = await prisma.user.findUnique({
      where: { username },
    });

    if (existing) {
      return NextResponse.json(
        { error: "That username is already taken." },
        { status: 409 }
      );
    }

    // For now we just store the password as-is in passwordHash.
    // TODO: hash this before production (bcrypt, etc.)
    const user = await prisma.user.create({
      data: {
        username,
        level,
        schoolName,
        passwordHash: password,
        firstName,
        lastName,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          username: user.username,
          level: user.level,
          schoolName: user.schoolName,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error in POST /api/auth/signup:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Server error while creating account.";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
