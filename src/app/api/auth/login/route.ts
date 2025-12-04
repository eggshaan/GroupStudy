// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Missing username/email or password." },
        { status: 400 }
      );
    }

    // Right now we only support username login.
    // If you later add an `email` field to your Prisma schema,
    // you can expand this to search by email as well.
    const user = await prisma.user.findUnique({
      where: { username: identifier },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // ⛔ Currently storing plain text password in `passwordHash`.
    // In production, replace this with bcrypt.compare.
    if (user.passwordHash !== password) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 }
      );
    }

    // Minimal user info back to the client
    return NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          username: user.username,
          level: user.level,
          schoolName: user.schoolName,
          firstName: (user as any).firstName ?? null,
          lastName: (user as any).lastName ?? null,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Error in POST /api/auth/login:", err);
    return NextResponse.json(
      { error: "Server error while logging in." },
      { status: 500 }
    );
  }
}
