"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";

type Feedback = { type: "success" | "error"; message: string };

export default function ResetPasswordForm({ token }: { token: string }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setPending(true);
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password: formData.get("password"),
          confirmation: formData.get("confirmation"),
        }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (response.ok) {
        form.reset();
        setFeedback({ type: "success", message: result.message ?? "Kata sandi berhasil diperbarui." });
      } else {
        setFeedback({ type: "error", message: result.error ?? "Tautan reset tidak valid atau sudah kedaluwarsa." });
      }
    } catch {
      setFeedback({ type: "error", message: "Permintaan gagal diproses. Periksa koneksi lalu coba lagi." });
    } finally {
      setPending(false);
    }
  }

  function passwordField(name: "password" | "confirmation", label: string, visible: boolean, setVisible: (value: boolean) => void) {
    return (
      <label htmlFor={name} className="block text-sm font-medium text-[#15213a]">
        {label}
        <span className="relative mt-2 block">
          <input
            id={name}
            type={visible ? "text" : "password"}
            name={name}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
            className="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"
          />
          <button
            type="button"
            aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#4269ff]"
          >
            <Icon name={visible ? "visibility_off" : "visibility"} className="text-[20px]" />
          </button>
        </span>
      </label>
    );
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
            Buat kata sandi baru
          </h1>
          <p className="mb-8 text-sm leading-6 text-slate-600">
            Gunakan minimal 8 karakter untuk mengamankan akunmu.
          </p>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {passwordField("password", "Kata sandi baru", showPassword, setShowPassword)}
            {passwordField("confirmation", "Konfirmasi kata sandi baru", showConfirmation, setShowConfirmation)}

            {feedback && (
              <p role={feedback.type === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${feedback.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
                {feedback.message}
              </p>
            )}

            {feedback?.type === "success" ? (
              <Link href="/login" className="flex h-12 w-full items-center justify-center rounded-lg bg-[#4269ff] font-semibold text-white transition hover:bg-[#3158ec]">
                Kembali ke Login
              </Link>
            ) : (
              <button
                type="submit"
                disabled={pending || !token}
                className="h-12 w-full rounded-lg bg-[#4269ff] font-semibold text-white transition hover:bg-[#3158ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4269ff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending ? "Menyimpan..." : "Simpan kata sandi baru"}
              </button>
            )}
            {!token && <p role="alert" className="text-sm text-red-700">Tautan reset tidak valid. Minta tautan baru dari halaman lupa kata sandi.</p>}
          </form>
        </div>
      </section>
    </main>
  );
}
