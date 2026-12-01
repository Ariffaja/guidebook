import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPasswordResetMailConfig, sendPasswordResetEmail } from "@/lib/passwordResetEmail";

export const runtime = "nodejs";

const genericMessage = "Jika email terdaftar, tautan untuk mengatur ulang kata sandi akan dikirim.";
const rateLimitWindowMs = 15 * 60 * 1000;
const attemptsByIp = new Map<string, { count: number; expiresAt: number }>();

function isRateLimited(request: NextRequest) {
  const now = Date.now();
  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwardedIp || request.headers.get("x-real-ip") || "unknown";
  const current = attemptsByIp.get(ip);

  if (!current || current.expiresAt <= now) {
    attemptsByIp.set(ip, { count: 1, expiresAt: now + rateLimitWindowMs });
    return false;
  }

  current.count += 1;
  return current.count > 10;
}

export async function POST(request: NextRequest) {
  if (isRateLimited(request)) {
    return NextResponse.json({ error: "Terlalu banyak permintaan. Coba lagi beberapa saat." }, { status: 429 });
  }

  const mailConfig = getPasswordResetMailConfig();
  if (!mailConfig) {
    return NextResponse.json({ error: "Layanan reset email belum dikonfigurasi. Hubungi admin." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const email = typeof body === "object" && body !== null && "email" in body && typeof body.email === "string"
    ? body.email.trim().toLowerCase()
    : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Masukkan alamat email yang valid." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, isActive: true } });
  if (!user || !user.isActive) {
    return NextResponse.json({ message: genericMessage });
  }

  const now = new Date();
  const previousRequest = await prisma.passwordResetToken.findUnique({ where: { userId: user.id } });
  if (previousRequest && now.getTime() - previousRequest.createdAt.getTime() < 60_000) {
    return NextResponse.json({ message: genericMessage });
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);

  await prisma.passwordResetToken.upsert({
    where: { userId: user.id },
    create: { userId: user.id, tokenHash, expiresAt, createdAt: now },
    update: { tokenHash, expiresAt, createdAt: now, usedAt: null },
  });

  const resetUrl = `${mailConfig.appUrl}/reset-password?token=${token}`;
  try {
    await sendPasswordResetEmail(user.email, resetUrl);
  } catch (error) {
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, tokenHash } });
    const mailError = error as { code?: string; responseCode?: number; command?: string };
    console.error("[password-reset] SMTP send failed.", {
      code: mailError.code,
      responseCode: mailError.responseCode,
      command: mailError.command,
    });
  }

  return NextResponse.json({ message: genericMessage });
}
