"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "@/shims/navigation";
import { useStore } from "@/lib/store";
import { CITIES, CONDITIONS, MODELS, modelById, modelName, STORAGE_LABEL } from "@/lib/catalog";
import { ListingCard } from "@/components/ListingCard";
import { Empty, Skeleton } from "@/components/ui";
import type { Condition } from "@/lib/types";

const STORAGES = [64, 128, 256, 512, 1024, 2048];
const TIMES = [
  { id: "all", label: "ნებისმიერი დრო", ms: 0 },
  { id: "24h", label: "ბოლო 24 საათი", ms: 24 * 3600_000 },
  { id: "7d", label: "ბოლო 7 დღე", ms: 7 * 24 * 3600_000 },
  { id: "30d", label: "ბოლო 30 დღე", ms: 30 * 24 * 3600_000 },
];

function BrowseInner() {
  const { db, ready } = useStore();
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [model, setModel] = useState(sp.get("model") ?? "");
  const [storage, setStorage] = useState<number | "">("");
  const [min, setMin] = useState(sp.get("min") ?? "");
  const [max, setMax] = useState(sp.get("max") ?? "");
  const [series, setSeries] = useState(sp.get("series") ?? "");
  const [battery, setBattery] = useState(0);
  const [cond, setCond] = useState<Condition[]>([]);
  const [city, setCity] = useState("");
  const [time, setTime] = useState("all");
  const [sort, setSort] = useState("new");
  const [showF, setShowF] = useState(false);

  const list = useMemo(() => {
    const t = TIMES.find((x) => x.id === time)!.ms;
    const now = Date.now();
    const needle = q.trim().toLowerCase();
    let r = db.listings.filter((l) => l.status === "active");
    r = r.filter((l) =>
      (!needle || (modelName(l.model) + " " + l.city + " " + l.color + " " + l.description).toLowerCase().includes(needle)) &&
      (!model || l.model === model) && (!series || String(modelById(l.model)?.series) === series) && (!storage || l.storage === storage) &&
      (!min || l.askPrice >= +min) && (!max || l.askPrice <= +max) && l.battery >= battery &&
      (!cond.length || cond.includes(l.condition)) && (!city || l.city === city) && (!t || now - l.createdAt <= t));
    const cmp: Record<string, (a: typeof r[0], b: typeof r[0]) => number> = {
      new: (a, b) => b.createdAt - a.createdAt,
      cheap: (a, b) => a.askPrice - b.askPrice,
      exp: (a, b) => b.askPrice - a.askPrice,
      batt: (a, b) => b.battery - a.battery,
    };
    return r.sort((a, b) => (+b.boosted - +a.boosted) || cmp[sort](a, b));
  }, [db, q, model, series, storage, min, max, battery, cond, city, time, sort]);

  const reset = () => { setQ(""); setModel(""); setSeries(""); setStorage(""); setMin(""); setMax(""); setBattery(0); setCond([]); setCity(""); setTime("all"); };
  const toggleCond = (c: Condition) => setCond((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  const filters = (
    <div className="space-y-5">
      <div><label className="label">მოდელი</label>
        <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
          <option value="">ყველა მოდელი</option>
          {MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></div>
      <div><label className="label">მეხსიერება</label>
        <div className="flex flex-wrap gap-2">
          {STORAGES.map((s) => <button key={s} onClick={() => setStorage(storage === s ? "" : s)} className={`chip !px-3 !py-1.5 ${storage === s ? "!bg-ink !text-white" : ""}`}>{STORAGE_LABEL(s)}</button>)}
        </div></div>
      <div><label className="label">ფასი (₾)</label>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" inputMode="numeric" placeholder="დან" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <input className="input" inputMode="numeric" placeholder="მდე" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
        </div></div>
      <div><label className="label">Battery Health: მინ. {battery}%</label>
        <input type="range" min={0} max={100} step={5} value={battery} onChange={(e) => setBattery(+e.target.value)} className="w-full accent-brand-600" /></div>
      <div><label className="label">მდგომარეობა</label>
        <div className="space-y-1.5">
          {CONDITIONS.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={cond.includes(c.id)} onChange={() => toggleCond(c.id)} />{c.label}
            </label>
          ))}
        </div></div>
      <div><label className="label">ქალაქი</label>
        <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">ყველა ქალაქი</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select></div>
      <div><label className="label">დამატების დრო</label>
        <select className="input" value={time} onChange={(e) => setTime(e.target.value)}>
          {TIMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select></div>
      <button className="btn btn-secondary w-full" onClick={reset}>ფილტრების გასუფთავება</button>
    </div>
  );

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-bold tracking-tight">iPhone-ები</h1>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input className="input flex-1" placeholder="🔍 მოძებნე მოდელი, ქალაქი ან ფერი…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input sm:w-56" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">ახალი პირველი</option><option value="cheap">ფასი: ზრდადი</option>
          <option value="exp">ფასი: კლებადი</option><option value="batt">საუკეთესო Battery</option>
        </select>
        <button className="btn btn-secondary lg:hidden" onClick={() => setShowF(!showF)}>ფილტრები</button>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className={`${showF ? "block" : "hidden"} lg:block`}>
          <div className="card p-5 lg:sticky lg:top-28">{filters}</div>
        </aside>
        <section>
          {!ready ? <Skeleton /> : (
            <>
              <div className="mb-4 text-sm text-ink-soft">ნაპოვნია: <b className="text-ink">{list.length}</b> განცხადება</div>
              {list.length === 0 ? (
                <Empty title="ვერაფერი მოიძებნა" hint="სცადე ფილტრების შემცირება ან სხვა საძიებო სიტყვა."><button onClick={reset} className="btn btn-primary">გასუფთავება</button></Empty>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((l) => <ListingCard key={l.id} l={l} db={db} />)}</div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function BrowsePage() { return <Suspense fallback={<Skeleton />}><BrowseInner /></Suspense>; }
