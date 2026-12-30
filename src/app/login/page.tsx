"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Icon from "@/components/ui/Icon";
import LocalSliderCaptcha from "@/components/auth/LocalSliderCaptcha";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginFailed, setLoginFailed] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  function shakeElements(...targets: (HTMLElement | { current: HTMLElement | null } | null)[]) {
    window.requestAnimationFrame(() => {
      for (const target of targets) {
        const element = target instanceof HTMLElement ? target : target?.current ?? null;
        if (!element) continue;
        element.getAnimations().forEach((animation) => animation.cancel());
        element.animate(
          [
            { transform: "translateX(0)" },
            { transform: "translateX(-5px)" },
            { transform: "translateX(5px)" },
            { transform: "translateX(-5px)" },
            { transform: "translateX(5px)" },
            { transform: "translateX(0)" },
          ],
          { duration: 360, easing: "ease-in-out" },
        );
      }
    });
  }

  function showEmailError(message: string) {
    setError(message);
    setEmailInvalid(true);
    shakeElements(emailRef, errorRef);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoginFailed(false);
    setEmailInvalid(false);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    if (!email && !password) {
      setError("Email dan kata sandi wajib diisi.");
      setEmailInvalid(true);
      setLoginFailed(true);
      shakeElements(emailRef, passwordRef, errorRef);
      return;
    }
    if (!email) {
      setError("Email wajib diisi.");
      setEmailInvalid(true);
      shakeElements(emailRef, errorRef);
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      setLoginFailed(true);
      shakeElements(passwordRef, errorRef);
      return;
    }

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
    if (!captchaVerified) {
      setError("Selesaikan verifikasi captcha terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.ok && !result.error) {
        router.push("/");
        return;
      }
      setError("Email atau kata sandi salah. Periksa kembali lalu coba lagi.");
      setLoginFailed(true);
      shakeElements(passwordRef, errorRef);
    } catch {
      setError("Email atau kata sandi salah. Periksa kembali lalu coba lagi.");
      setLoginFailed(true);
      shakeElements(passwordRef, errorRef);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main
      className="relative grid min-h-screen place-items-center overflow-hidden bg-[#0b1c29] bg-cover bg-center"
      style={{ backgroundImage: "url(/login-background.jpeg)" }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[#071726]/25" />
      <section
        aria-label="Masuk ke GuBook"
        className="relative z-10 flex min-h-[min(640px,calc(100vh-32px))] w-[min(640px,max(31.6vw,56.2vh))] flex-col items-center justify-center rounded-[24px] border border-white/30 bg-white/[0.08] px-[4%] py-10 shadow-[0_24px_80px_rgba(4,12,24,0.24)] backdrop-blur-xl"
      >
        <div className="w-full max-w-none" style={{ width: "100%" }}>
          <img
            src="/login-logo.png"
            alt="Logo GuBook"
            className="mx-auto block h-[max(96px,7vw,12vh)] w-[max(96px,7vw,12vh)] object-contain"
          />
          <h1 className="mt-[max(18px,1.7vw,3vh)] whitespace-nowrap text-center text-[max(28px,2.35vw,4.2vh)] font-normal leading-tight tracking-[-0.035em] text-white">
            Selamat datang
          </h1>

          <form noValidate className="mt-[max(22px,1.9vw,3.3vh)] block w-full max-w-none" style={{ width: "100%" }} onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-[max(10px,0.72vw,1.25vh)] font-medium text-white/85">Email</label>
              <input
                id="email"
                ref={emailRef}
                type="email"
                name="email"
                placeholder="nama@email.com"
                autoComplete="username"
                required
                aria-invalid={emailInvalid}
                onChange={() => { setError(""); setEmailInvalid(false); setLoginFailed(false); }}
                className={`block h-[max(40px,3.2vw,5.8vh)] w-full max-w-none rounded-[13px] border bg-white/[0.09] px-3 text-[max(12px,0.9vw,1.6vh)] text-white outline-none transition placeholder:text-white/65 focus:bg-white/[0.13] ${emailInvalid ? "border-red-300 ring-2 ring-red-400/30" : "border-white/25 focus:border-white/55"}`}
                style={{ width: "100%" }}
              />
            </div>

            <div className="mt-[max(12px,1vw,1.8vh)]">
              <label htmlFor="password" className="mb-1.5 block text-[max(10px,0.72vw,1.25vh)] font-medium text-white/85">Kata sandi</label>
              <div className="relative w-full">
                <input
                  id="password"
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  required
                  aria-invalid={loginFailed}
                  onChange={() => { setLoginFailed(false); setError(""); }}
                  className={`block h-[max(40px,3.2vw,5.8vh)] w-full max-w-none rounded-[13px] border bg-white/[0.09] px-3 pr-11 text-[max(12px,0.9vw,1.6vh)] text-white outline-none transition placeholder:text-white/65 focus:bg-white/[0.13] ${loginFailed ? "border-red-300 ring-2 ring-red-400/30" : "border-white/25 focus:border-white/55"}`}
                  style={{ width: "100%" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-r-[13px] text-white/75 transition hover:text-white focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white"
                >
                  <Icon name={showPassword ? "visibility_off" : "visibility"} className="text-[20px]" />
                </button>
              </div>
            </div>

            <LocalSliderCaptcha onVerified={setCaptchaVerified} />

            {error && <p ref={errorRef} role="alert" className="mt-3 rounded-lg border border-red-200/50 bg-red-950/35 px-3 py-2 text-xs text-red-100">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-[max(14px,1.1vw,2vh)] block h-[max(40px,3.2vw,5.8vh)] w-full max-w-none rounded-full bg-[#f4f8fb] text-[max(12px,0.9vw,1.6vh)] font-semibold text-[#263d50] shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-65"
              style={{ width: "100%" }}
            >
              {isSubmitting ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
