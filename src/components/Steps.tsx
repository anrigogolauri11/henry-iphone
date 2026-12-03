"use client";
import Link from "@/shims/link";

/** ეტაპობრივი ეკრანის ჩარჩო: პროგრესი, უკან, სათაური */
export function StepFrame({ step, total, title, hint, onBack, children }: {
  step: number; total: number; title: string; hint?: string; onBack?: () => void; children: React.ReactNode;
}) {
  return (
    <div className="container-x max-w-xl py-6 sm:py-10">
      <div className="flex items-center gap-3">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="უკან" className="circle-btn !h-9 !w-9">←</button>
        ) : (
          <Link href="/" aria-label="მთავარი" className="circle-btn !h-9 !w-9">←</Link>
        )}
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-ink transition-all duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
        <span className="w-10 text-right text-xs tabular-nums text-ink-soft">{step + 1}/{total}</span>
      </div>
      <div key={step} className="animate-fade-up">
        <h1 className="mt-8 text-balance text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">{title}</h1>
        {hint && <p className="mt-1.5 text-ink-soft">{hint}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
}

/** დიდი არჩევანის ღილაკი: დაჭერისას ავტომატურად გადადის შემდეგ ეტაპზე */
export function Pick({ on, onClick, title, sub }: { on?: boolean; onClick: () => void; title: string; sub?: string }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left transition active:scale-[.99] ${on ? "bg-ink text-white" : "bg-white ring-1 ring-black/[.06] hover:ring-black/25"}`}>
      <span><span className="block font-semibold">{title}</span>{sub && <span className={`block text-xs ${on ? "text-white/60" : "text-ink-soft"}`}>{sub}</span>}</span>
      <span className={on ? "text-white/70" : "text-ink-mute"}>→</span>
    </button>
  );
}
