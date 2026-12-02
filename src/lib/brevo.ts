type SendPasswordResetEmailInput = {
  email: string;
  name: string;
  resetUrl: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function sendPasswordResetEmail({ email, name, resetUrl }: SendPasswordResetEmailInput) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "GUIDEBOOK ADMINDUK";

  if (!apiKey || !senderEmail) {
    throw new Error("Konfigurasi email Brevo belum lengkap.");
  }

  const safeName = escapeHtml(name || "Pengguna");
  const safeUrl = escapeHtml(resetUrl);
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: [{ email }],
      subject: "Tautan untuk mengatur ulang kata sandi GUIDEBOOK ADMINDUK",
      textContent: `Halo ${name || "Pengguna"},\n\nGunakan tautan berikut untuk mengatur ulang kata sandi akun GUIDEBOOK ADMINDUK. Tautan berlaku selama 30 menit dan hanya dapat digunakan sekali.\n\n${resetUrl}\n\nJika kamu tidak meminta pengaturan ulang kata sandi, abaikan email ini.`,
      htmlContent: `<p>Halo ${safeName},</p><p>Kami menerima permintaan untuk mengatur ulang kata sandi akun GUIDEBOOK ADMINDUK.</p><p><a href="${safeUrl}">Atur ulang kata sandi</a></p><p>Tautan ini berlaku selama 30 menit dan hanya dapat digunakan sekali.</p><p>Jika kamu tidak meminta pengaturan ulang kata sandi, abaikan email ini.</p>`,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorDetails = await response.text().catch(() => "");
    console.error("Brevo gagal mengirim email reset kata sandi:", response.status, errorDetails);
    throw new Error("Brevo menolak permintaan pengiriman email.");
  }
}
