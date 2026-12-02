import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }

  const token = typeof body === "object" && body !== null && "token" in body && typeof body.token === "string"
    ? body.token
    : "";
  const password = typeof body === "object" && body !== null && "password" in body && typeof body.password === "string"
    ? body.password
    : "";
  if (!/^[a-f0-9]{64}$/.test(token) || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ message: "Tautan tidak valid atau kata sandi tidak memenuhi ketentuan." }, { status: 400 });
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const changed = await prisma.$transaction(async (transaction) => {
      const resetToken = await transaction.passwordResetToken.findUnique({ where: { tokenHash } });
      if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= now) return false;

      const claimed = await transaction.passwordResetToken.updateMany({
        where: { id: resetToken.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;

      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { password: passwordHash },
      });
      await transaction.passwordResetToken.deleteMany({ where: { userId: resetToken.userId } });
      return true;
    });

    if (!changed) {
      return NextResponse.json({ message: "Tautan sudah tidak berlaku. Minta tautan reset yang baru." }, { status: 400 });
    }

    return NextResponse.json({ message: "Kata sandi berhasil diubah." });
  } catch (error) {
    console.error("Reset kata sandi gagal diproses:", error);
    return NextResponse.json({ message: "Reset kata sandi gagal diproses. Coba lagi." }, { status: 500 });
  }
}
