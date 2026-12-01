"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setPending(true);

    const email = new FormData(event.currentTarget).get("email");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json() as { message?: string; error?: string };
      setFeedback(response.ok
        ? { type: "success", message: result.message ?? "Jika email terdaftar, tautan reset akan dikirim." }
        : { type: "error", message: result.error ?? "Permintaan gagal diproses. Coba lagi." });
    } catch {
      setFeedback({ type: "error", message: "Permintaan gagal diproses. Periksa koneksi lalu coba lagi." });
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="min-h-screen bg-white text-slate-950 md:grid md:grid-cols-[56.4%_43.6%]">
      <aside aria-hidden="true" className="relative min-h-[30vh] overflow-hidden bg-[#0d1b3b] md:min-h-screen">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(44,79,145,0.22),transparent_55%),linear-gradient(145deg,#0d1b3b_0%,#10234a_100%)]" />
        <div className="absolute -left-28 -top-40 h-[28rem] w-[28rem] rounded-full border border-white/[0.035]" />
        <div className="absolute -bottom-64 -right-20 h-[34rem] w-[34rem] rounded-full border border-white/[0.04]" />
      </aside>

      <section className="flex min-h-[70vh] items-center justify-center px-6 py-12 sm:px-12 md:min-h-screen md:px-10 lg:px-16">
        <div className="w-full max-w-[394px]">
          <Link href="/login" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500 transition hover:text-[#4269ff]">
            <span aria-hidden="true">←</span> Kembali ke Login
          </Link>

          <h1 className="mb-2 text-[2.2rem] font-semibold leading-tight tracking-[-0.04em] text-[#101d38] sm:text-[2.4rem]">
            Lupa kata sandi?
          </h1>
          <p className="mb-8 text-sm leading-6 text-slate-600">
            Masukkan email yang terdaftar untuk memulihkan akses akun.
          </p>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#15213a]">
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Masukkan email"
                autoComplete="email"
                required
                className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"
              />
            </div>

            {feedback && (
              <p role={feedback.type === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${feedback.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                {feedback.message}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="h-12 w-full rounded-lg bg-[#4269ff] font-semibold text-white transition hover:bg-[#3158ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4269ff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? "Mengirim..." : "Kirim tautan reset"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
