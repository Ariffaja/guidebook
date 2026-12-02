"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setPending(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Permintaan belum dapat diproses.");
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Permintaan belum dapat diproses.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-10 text-slate-950">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#4269ff]">GUIDEBOOK ADMINDUK</p>
        <h1 className="text-2xl font-bold text-[#101d38]">Lupa kata sandi?</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Masukkan email akunmu. Jika terdaftar dan aktif, kami akan mengirim tautan untuk mengatur ulang kata sandi.</p>

        {message ? (
          <div role="status" className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">
            {message} Periksa inbox dan folder spam.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label htmlFor="email" className="block text-sm font-medium text-slate-800">
              Email akun
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                maxLength={191}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"
                placeholder="nama@email.com"
              />
            </label>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={pending} className="h-12 w-full rounded-lg bg-[#4269ff] text-sm font-semibold text-white hover:bg-[#3158ec] disabled:cursor-wait disabled:opacity-60">
              {pending ? "Mengirim..." : "Kirim tautan reset"}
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
