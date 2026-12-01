import nodemailer from "nodemailer";

export function getPasswordResetMailConfig() {
  const appUrl = process.env.APP_URL?.trim();
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_APP_PASSWORD?.replace(/\s/g, "");

  if (!appUrl || !user || !password) return null;

  try {
    const url = new URL(appUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return { appUrl: url.origin, user, password };
  } catch {
    return null;
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const config = getPasswordResetMailConfig();
  if (!config) throw new Error("Password reset email is not configured.");

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: config.user, pass: config.password },
  });

  await transporter.sendMail({
    from: config.user,
    to,
    subject: "Permintaan atur ulang kata sandi",
    text: [
      "Kami menerima permintaan untuk mengatur ulang kata sandi akun Anda.",
      "",
      `Buka tautan berikut untuk membuat kata sandi baru: ${resetUrl}`,
      "",
      "Tautan berlaku selama 30 menit dan hanya dapat digunakan satu kali.",
      "Jika Anda tidak meminta perubahan ini, abaikan email ini.",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17233d"><h2>Atur ulang kata sandi</h2><p>Kami menerima permintaan untuk mengatur ulang kata sandi akun Anda.</p><p><a href="${resetUrl}" style="display:inline-block;background:#4269ff;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:600">Buat kata sandi baru</a></p><p>Tautan berlaku selama 30 menit dan hanya dapat digunakan satu kali.</p><p>Jika Anda tidak meminta perubahan ini, abaikan email ini.</p></div>`,
  });
}
