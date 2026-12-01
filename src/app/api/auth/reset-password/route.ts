import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const values = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
  const token = typeof values.token === "string" ? values.token.trim() : "";
  const password = typeof values.password === "string" ? values.password : "";
  const confirmation = typeof values.confirmation === "string" ? values.confirmation : "";

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return NextResponse.json({ error: "Tautan reset tidak valid atau sudah kedaluwarsa." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Kata sandi baru minimal 8 karakter." }, { status: 400 });
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ error: "Kata sandi baru maksimal 72 byte." }, { status: 400 });
  }
  if (password !== confirmation) {
    return NextResponse.json({ error: "Konfirmasi kata sandi belum sama." }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();

  try {
    const changed = await prisma.$transaction(async (transaction) => {
      const resetToken = await transaction.passwordResetToken.findUnique({ where: { tokenHash } });
      if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= now) return false;

      const claimed = await transaction.passwordResetToken.updateMany({
        where: { id: resetToken.id, tokenHash, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;

      const updatedUser = await transaction.user.updateMany({
        where: { id: resetToken.userId, isActive: true },
        data: { password: passwordHash },
      });
      if (updatedUser.count !== 1) throw new Error("PASSWORD_RESET_ACCOUNT_UNAVAILABLE");

      return true;
    });

    if (!changed) {
      return NextResponse.json({ error: "Tautan reset tidak valid atau sudah kedaluwarsa." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Kata sandi gagal diperbarui. Coba lagi." }, { status: 500 });
  }

  return NextResponse.json({ message: "Kata sandi berhasil diperbarui. Silakan masuk kembali." });
}
