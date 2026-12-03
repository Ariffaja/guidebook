"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Icon from "@/components/ui/Icon";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [passwordTooShort, setPasswordTooShort] = useState(false);
  const [confirmationMismatch, setConfirmationMismatch] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setPasswordTooShort(false);
    setConfirmationMismatch(false);

    if (password.length < 8) {
      setError("Sandi minimal 8 karakter");
      window.requestAnimationFrame(() => setPasswordTooShort(true));
      document.getElementById("password")?.focus();
      return;
    }

    if (password !== confirmation) {
      setError("Sandi tidak cocok");
      window.requestAnimationFrame(() => setConfirmationMismatch(true));
      document.getElementById("confirmation")?.focus();
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Kata sandi belum dapat diubah.");
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Kata sandi belum dapat diubah.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10 text-slate-950">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#4269ff]">GUIDEBOOK ADMINDUK</p>
        <h1 className="text-2xl font-bold text-[#101d38]">Atur ulang kata sandi</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Buat kata sandi baru dengan minimal 8 karakter.</p>

        {message ? (
          <div role="status" className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {message}
          </div>
        ) : !token ? (
          <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Tautan reset tidak lengkap. Minta tautan baru dari halaman lupa kata sandi.
          </p>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-800">Kata sandi baru</label>
              <div className="relative mt-2">
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={password} aria-invalid={passwordTooShort} onChange={(event) => { setPassword(event.target.value); setPasswordTooShort(false); setConfirmationMismatch(false); setError(""); }} className={`h-12 w-full rounded-lg border px-4 pr-12 text-sm outline-none ${passwordTooShort ? "animate-login-shake border-red-500 ring-2 ring-red-500/20 focus:border-red-600 focus:ring-red-500/20" : "border-slate-300 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"}`} />
                <button type="button" aria-label={showPassword ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#4269ff]">
                  <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-[20px]" />
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirmation" className="block text-sm font-medium text-slate-800">Ulangi kata sandi baru</label>
              <div className="relative mt-2">
                <input id="confirmation" type={showConfirmation ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} aria-invalid={confirmationMismatch} onChange={(event) => { setConfirmation(event.target.value); setConfirmationMismatch(false); setPasswordTooShort(false); setError(""); }} className={`h-12 w-full rounded-lg border px-4 pr-12 text-sm outline-none ${confirmationMismatch ? "animate-login-shake border-red-500 ring-2 ring-red-500/20 focus:border-red-600 focus:ring-red-500/20" : "border-slate-300 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"}`} />
                <button type="button" aria-label={showConfirmation ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"} aria-pressed={showConfirmation} onClick={() => setShowConfirmation((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#4269ff]">
                  <Icon name={showConfirmation ? "visibility_off" : "visibility"} className="text-[20px]" />
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={pending} className="h-12 w-full rounded-lg bg-[#4269ff] text-sm font-semibold text-white hover:bg-[#3158ec] disabled:cursor-wait disabled:opacity-60">
              {pending ? "Menyimpan..." : "Simpan kata sandi baru"}
            </button>
          </form>
        )}

        <Link href="/login" className="mt-6 inline-block text-sm font-medium text-[#3158ec] hover:underline">
          Kembali ke login
        </Link>
      </section>
    </main>
  );
}
