"use client";

import { useActionState, useState } from "react";
import { changeOwnPassword } from "@/app/account-management/actions";
import Icon from "@/components/ui/Icon";

export default function ChangeOwnPasswordForm() {
  const [state, formAction, pending] = useActionState(changeOwnPassword, {});
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const canSubmit = password.length > 0 && confirmation.length > 0;

  function passwordField(
    id: string,
    name: "password" | "confirmation",
    label: string,
    value: string,
    setValue: (value: string) => void,
    visible: boolean,
    setVisible: (visible: boolean) => void,
  ) {
    return (
      <div>
        <label htmlFor={id} className="block text-xs font-medium text-slate-600">{label}</label>
        <div className="relative mt-1">
          <input
            id={id}
            name={name}
            type={visible ? "text" : "password"}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-11 text-sm text-slate-900 outline-none focus:border-blue-600"
          />
          <button
            type="button"
            aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Icon name={visible ? "visibility_off" : "visibility"} className="text-[20px]" />
          </button>
        </div>
        {name === "password" && <span className="mt-1 block text-xs font-normal text-slate-500">Minimal 8 karakter.</span>}
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-3 space-y-3 border-t border-slate-200 pt-3">
      {passwordField("profile-new-password", "password", "Sandi baru", password, setPassword, showPassword, setShowPassword)}
      {passwordField("profile-password-confirmation", "confirmation", "Konfirmasi sandi baru", confirmation, setConfirmation, showConfirmation, setShowConfirmation)}
      {state.error && <p role="alert" className="text-xs text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="text-xs text-emerald-700">{state.success}</p>}
      <button disabled={!canSubmit || pending} className={`w-full rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${canSubmit && !pending ? "cursor-pointer bg-[#0056B3] text-white hover:bg-[#003F87]" : "cursor-not-allowed bg-[#d8e3f0] text-[#718096]"}`}>{pending ? "Menyimpan..." : "Simpan"}</button>
    </form>
  );
}
