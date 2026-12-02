import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/brevo";

const genericResponse = {
  message: "Jika email terdaftar dan aktif, tautan pengaturan ulang kata sandi akan dikirim.",
};

function getAppUrl() {
  const configuredUrl = process.env.APP_URL;
  const vercelUrl = process.env.VERCEL_URL;
  const value = configuredUrl || (vercelUrl ? `https://${vercelUrl}` : "");
  return value.replace(/\/$/, "");
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }

  const email = typeof body === "object" && body !== null && "email" in body && typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";
  if (!email || email.length > 191 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: "Masukkan alamat email yang valid." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    });
    if (!user || !user.isActive) {
      return NextResponse.json(genericResponse);
    }

    const now = new Date();
    const recentToken = await prisma.passwordResetToken.findUnique({ where: { userId: user.id } });
    if (recentToken && now.getTime() - recentToken.createdAt.getTime() < 60_000) {
      return NextResponse.json(genericResponse);
    }

    const baseUrl = getAppUrl();
    if (!baseUrl) throw new Error("APP_URL atau VERCEL_URL belum tersedia.");

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(now.getTime() + 30 * 60_000);

    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      create: { userId: user.id, tokenHash, expiresAt },
      update: { tokenHash, expiresAt, createdAt: now, usedAt: null },
    });

    try {
      await sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        resetUrl: `${baseUrl}/reset-password?token=${token}`,
      });
    } catch (error) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, tokenHash } });
      throw error;
    }
  } catch (error) {
    console.error("Permintaan reset kata sandi gagal diproses:", error);
  }

  return NextResponse.json(genericResponse);
}
