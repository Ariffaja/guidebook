"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Icon from "@/components/ui/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginFailed, setLoginFailed] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [emailShake, setEmailShake] = useState(false);

  function showEmailError(message: string) {
    setError(message);
    setEmailInvalid(true);
    setEmailShake(false);
    window.requestAnimationFrame(() => setEmailShake(true));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoginFailed(false);
    setEmailInvalid(false);
    setEmailShake(false);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const [localPart, domain, ...extraParts] = email.split("@");
    const domainPattern = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

    if (!email.includes("@")) {
      showEmailError("Format email belum benar: tambahkan tanda @, misalnya nama@domain.com.");
      return;
    }
    if (!localPart || !domain || extraParts.length > 0 || /\s/.test(email)) {
      showEmailError("Format email belum benar: periksa bagian sebelum dan sesudah tanda @.");
      return;
    }
    if (!domainPattern.test(domain) || (domain.split(".").at(-1)?.length ?? 0) < 2) {
      showEmailError("Domain email belum benar: periksa nama domain dan akhirannya, misalnya .com atau .id.");
      return;
    }

    const password = String(formData.get("password") ?? "");
    if (!password) {
      setError("Masukkan kata sandi.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      // With redirect disabled, NextAuth may respond HTTP 200 while its callback
      // URL still contains an authentication error (for example CredentialsSignin).
      if (result?.ok && !result.error) {
        router.push("/");
        return;
      }

      setError("Email atau kata sandi salah. Periksa kembali lalu coba lagi.");
      setLoginFailed(true);
    } catch {
      setError("Email atau kata sandi salah. Periksa kembali lalu coba lagi.");
      setLoginFailed(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-white text-slate-950 md:grid md:grid-cols-[56.4%_43.6%]">
      <aside
        aria-hidden="true"
        className="relative min-h-[30vh] overflow-hidden bg-[#0d1b3b] md:min-h-screen"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(44,79,145,0.22),transparent_55%),linear-gradient(145deg,#0d1b3b_0%,#10234a_100%)]" />
        <div className="absolute -left-28 -top-40 h-[28rem] w-[28rem] rounded-full border border-white/[0.035]" />
        <div className="absolute -bottom-64 -right-20 h-[34rem] w-[34rem] rounded-full border border-white/[0.04]" />
        {/* Panel ini disiapkan untuk logo dan nama aplikasi yang akan ditentukan nanti. */}
      </aside>

      <section className="flex min-h-[70vh] items-center justify-center px-6 py-12 sm:px-12 md:min-h-screen md:px-10 lg:px-16">
        <div className="w-full max-w-[394px]">
          <h1 className="mb-8 text-[2.35rem] font-semibold leading-tight tracking-[-0.04em] text-[#101d38] sm:text-[2.5rem]">
            Login
          </h1>

          <form noValidate className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#15213a]">
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Masukkan email"
                autoComplete="username"
                required
                aria-invalid={emailInvalid}
                onChange={() => {
                  setError("");
                  setEmailInvalid(false);
                  setEmailShake(false);
                  setLoginFailed(false);
                }}
                className={`h-12 w-full rounded-lg border bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 ${emailInvalid ? `border-red-500 ring-2 ring-red-500/20 focus:border-red-600 focus:ring-red-500/20 ${emailShake ? "animate-login-shake" : ""}` : "border-slate-200 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"}`}
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-[#15213a]">
                Kata sandi
              </label>
              <div className={`relative rounded-lg ${loginFailed ? "animate-login-shake" : ""}`}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                  aria-invalid={loginFailed}
                  onChange={() => {
                    setLoginFailed(false);
                    setError("");
                  }}
                  className={`h-12 w-full rounded-lg border bg-white px-4 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 ${loginFailed ? "border-red-500 ring-2 ring-red-500/20 focus:border-red-600 focus:ring-red-500/20" : "border-slate-200 focus:border-[#4269ff] focus:ring-2 focus:ring-[#4269ff]/15"}`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-[#4269ff]"
                >
                  <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-[20px]" />
                </button>
              </div>
            </div>

            <div className="-mt-2 text-right">
              <a href="/forgot-password" className="text-sm font-medium text-[#3158ec] hover:underline">
                Lupa kata sandi?
              </a>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 h-12 w-full rounded-lg bg-[#4269ff] font-semibold text-white transition hover:bg-[#3158ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4269ff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
