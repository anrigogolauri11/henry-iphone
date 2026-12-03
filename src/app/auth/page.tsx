"use client";
import Link from "@/shims/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "@/shims/navigation";
import { login, register } from "@/lib/repo";
import { BUYER_TYPES } from "@/lib/catalog";
import type { BuyerType } from "@/lib/types";
import { useToast } from "@/components/Providers";

function AuthInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<"login" | "register">(sp.get("mode") === "register" ? "register" : "login");
  const [role, setRole] = useState<"user" | "buyer">(sp.get("role") === "buyer" ? "buyer" : "user");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", businessName: "" });
  const [buyerType, setBuyerType] = useState<BuyerType>("private");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [codeIn, setCodeIn] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "register" && !sentCode) {
      if (!terms) return toast("დაეთანხმე წესებს", "err");
      if (!/^\+?[0-9\s-]{9,15}$/.test(f.phone.trim())) return toast("ტელეფონის ნომერი არასწორია", "err");
      setSentCode(String(Math.floor(1000 + Math.random() * 9000)));
      return;
    }
    if (mode === "register" && codeIn !== sentCode) return toast("კოდი არასწორია", "err");
    setBusy(true);
    const r = mode === "login" ? await login(f.email, f.password)
      : terms ? await register({ ...f, role, buyerType: role === "buyer" ? buyerType : undefined }) : ({ ok: false, error: "დაეთანხმე წესებს" } as const);
    setBusy(false);
    if (!r.ok) return toast(r.error, "err");
    toast(mode === "login" ? "კეთილი იყოს შენი დაბრუნება" : "ანგარიში შეიქმნა");
    const next = sp.get("next");
    router.push(next ?? (role === "buyer" && mode === "register" ? "/buyer" : "/account"));
  };

  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-md">
        <div className="card animate-pop p-8">
          <h1 className="text-2xl font-bold">{mode === "login" ? "შესვლა" : "რეგისტრაცია"}</h1>
          <p className="mt-1 text-sm text-ink-soft">{mode === "login" ? "შედი შენს ანგარიშში" : "შენი სახელი და ნომერი საჯაროდ არასოდეს გამოჩნდება — მხოლოდ User #"}</p>

          <div className="mt-5 grid grid-cols-2 rounded-full bg-black/5 p-1 text-sm font-semibold">
            {(["login", "register"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full py-2 transition ${mode === m ? "bg-white shadow-soft" : "text-ink-soft"}`}>{m === "login" ? "შესვლა" : "რეგისტრაცია"}</button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {([["user", "გამყიდველი", "ვყიდი iPhone-ს"], ["buyer", "მყიდველი", "ვყიდულობ / ვამუშავებ"]] as const).map(([r, t, d]) => (
                    <button key={r} type="button" onClick={() => setRole(r)} className={`rounded-2xl border p-3 text-left transition ${role === r ? "border-brand-600 bg-brand-50" : "border-black/10"}`}>
                      <div className="font-semibold">{t}</div><div className="text-xs text-ink-soft">{d}</div>
                    </button>
                  ))}
                </div>
                {role === "buyer" && (
                  <>
                    <div><label className="label">მყიდველის ტიპი</label>
                      <select className="input" value={buyerType} onChange={(e) => setBuyerType(e.target.value as BuyerType)}>{BUYER_TYPES.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
                    {buyerType !== "private" && <div><label className="label">ბიზნესის დასახელება</label><input className="input" value={f.businessName} onChange={set("businessName")} placeholder="მაგ: MobiCenter" /></div>}
                  </>
                )}
                <div><label className="label">სახელი და გვარი <span className="font-normal text-ink-mute">(დაფარულია)</span></label><input className="input" value={f.name} onChange={set("name")} required /></div>
                <div><label className="label">ტელეფონი <span className="font-normal text-ink-mute">(დაფარულია)</span></label><input className="input" inputMode="tel" placeholder="5XX XXX XXX" value={f.phone} onChange={set("phone")} required /></div>
              </>
            )}
            <div><label className="label">ელფოსტა</label><input className="input" type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></div>
            <div><label className="label">პაროლი</label><input className="input" type="password" minLength={mode === "register" ? 8 : undefined} value={f.password} onChange={set("password")} required autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
            {mode === "register" && (
              <label className="flex items-start gap-2 text-sm text-ink-soft"><input type="checkbox" className="mt-1 accent-brand-600" checked={terms} onChange={(e) => setTerms(e.target.checked)} />ვეთანხმები წესებს და ვადასტურებ, რომ არ გავყიდი მოპარულ ან iCloud-ით დაბლოკილ მოწყობილობას.</label>
            )}
            {mode === "register" && sentCode && (
              <div className="rounded-2xl bg-brand-50 p-4">
                <div className="text-sm font-semibold">შეიყვანე SMS კოდი</div>
                <p className="mt-1 text-xs text-ink-soft">კოდი გაიგზავნა ნომერზე {f.phone}. <b className="text-amber-700">დემო რეჟიმი: SMS არ იგზავნება, კოდია {sentCode}</b></p>
                <input className="input mt-2 text-center text-xl tracking-[.5em]" inputMode="numeric" maxLength={4} value={codeIn} onChange={(e) => setCodeIn(e.target.value.replace(/\D/g, ""))} autoFocus />
              </div>
            )}
            <button disabled={busy} className="btn btn-primary btn-lg w-full">{mode === "login" ? "შესვლა" : sentCode ? "დადასტურება და შექმნა" : "გაგზავნე SMS კოდი"}</button>
          </form>
        </div>
        <p className="mt-4 text-center text-sm text-ink-soft">გინდა სწრაფად გამოსცადო? <Link href="/demo" className="font-medium text-brand-700 hover:underline">დემო ანგარიშები →</Link></p>
      </div>
    </div>
  );
}

export default function AuthPage() { return <Suspense><AuthInner /></Suspense>; }
