"use client";
import Link from "@/shims/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { CONDITIONS, MODELS, modelById, STORAGE_LABEL } from "@/lib/catalog";
import { estimate, gel } from "@/lib/valuation";
import type { Condition } from "@/lib/types";

export default function ValuationPage() {
  const { db } = useStore();
  const [model, setModel] = useState("16pm");
  const [storage, setStorage] = useState(256);
  const [battery, setBattery] = useState(90);
  const [cond, setCond] = useState<Condition>("ideal");
  const m = modelById(model)!;
  const st = m.storages.includes(storage) ? storage : m.storages[0];
  const v = useMemo(() => estimate(db, model, st, battery, cond), [db, model, st, battery, cond]);

  return (
    <div className="container-x py-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">რამდენად ღირს ჩემი iPhone?</h1>
        <p className="mt-2 text-ink-soft">აირჩიე მონაცემები და ნახე სავარაუდო ფასი.</p>
      </div>
      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        ⚠️ <b>სატესტო ფასები.</b> ქვემოთ მოცემული თანხები დემონსტრაციული ფორმულით გამოითვლება და არ წარმოადგენს რეალურ საბაზრო ფასს. სისტემა მზადაა რეალური გარიგებებით ავტომატურად განახლებისთვის.
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card space-y-5 p-6">
          <div><label className="label">მოდელი</label>
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div><label className="label">მეხსიერება</label>
            <div className="flex flex-wrap gap-2">{m.storages.map((s) => <button key={s} onClick={() => setStorage(s)} className={`btn !px-4 !py-2 ${st === s ? "btn-dark" : "btn-secondary"}`}>{STORAGE_LABEL(s)}</button>)}</div></div>
          <div><label className="label">Battery Health: <b>{cond === "sealed" ? 100 : battery}%</b></label>
            <input type="range" min={60} max={100} value={cond === "sealed" ? 100 : battery} disabled={cond === "sealed"} onChange={(e) => setBattery(+e.target.value)} className="w-full accent-brand-600" /></div>
          <div><label className="label">მდგომარეობა</label>
            <div className="grid gap-2">{CONDITIONS.map((c) => (
              <button key={c.id} onClick={() => setCond(c.id)} className={`rounded-2xl border p-3 text-left transition ${cond === c.id ? "border-brand-600 bg-brand-50" : "border-black/10 hover:border-black/25"}`}>
                <div className="text-sm font-semibold">{c.label}</div><div className="text-xs text-ink-soft">{c.hint}</div></button>))}</div></div>
        </div>

        {v && (
          <div className="space-y-5">
            <div className="card bg-ink p-8 text-white">
              <div className="flex items-center gap-2 text-sm text-white/60">სავარაუდო საბაზრო ფასი <span className="chip !bg-amber-400/20 !text-amber-300">სატესტო</span></div>
              <div className="mt-2 text-5xl font-extrabold tracking-tight">{gel(v.market)}</div>
              <div className="mt-1 text-sm text-white/60">დიაპაზონი: {gel(v.low)} – {gel(v.high)}</div>
              <div className="mt-6 rounded-2xl bg-white/10 p-4">
                <div className="text-sm text-white/60">სავარაუდო სწრაფი გაყიდვის ფასი <span className="chip !bg-amber-400/20 !text-amber-300">სატესტო</span></div>
                <div className="text-3xl font-bold text-brand-300">{gel(v.quick)}</div>
              </div>
            </div>
            <div className="card p-6">
              <h2 className="font-bold">რეალური შეთავაზებები პლატფორმაზე</h2>
              {v.realOffers.count ? (
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-canvas p-3"><div className="text-2xl font-bold">{v.realOffers.count}</div><div className="text-xs text-ink-soft">შეთავაზება</div></div>
                  <div className="rounded-2xl bg-canvas p-3"><div className="text-2xl font-bold">{gel(v.realOffers.avg!)}</div><div className="text-xs text-ink-soft">საშუალო</div></div>
                  <div className="rounded-2xl bg-brand-50 p-3"><div className="text-2xl font-bold text-brand-700">{gel(v.realOffers.max!)}</div><div className="text-xs text-ink-soft">მაქსიმალური</div></div>
                </div>
              ) : <p className="mt-2 text-sm text-ink-soft">ამ მოდელზე და მეხსიერებაზე შეთავაზებები ჯერ არ არის. განათავსე განცხადება და მიიღებ პირველს.</p>}
              <p className="mt-3 text-xs text-ink-mute">შეთავაზებები გამოითვლება პლატფორმაზე არსებული მონაცემებიდან (დემო რეჟიმში — სატესტო მყიდველებისგან).</p>
            </div>
            <Link href={`/sell?model=${model}&storage=${st}&battery=${battery}&condition=${cond}`} className="btn btn-primary btn-lg w-full">გაყიდე ეს iPhone</Link>
          </div>
        )}
      </div>
    </div>
  );
}
