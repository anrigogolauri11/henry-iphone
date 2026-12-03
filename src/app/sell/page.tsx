"use client";
import Link from "@/shims/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "@/shims/navigation";
import { useSession } from "@/lib/store";
import { CITIES, colorsFor, CONDITIONS, MODELS, modelById, STORAGE_LABEL } from "@/lib/catalog";
import { estimate, gel } from "@/lib/valuation";
import { createListing, type ListingInput } from "@/lib/repo";
import type { Condition } from "@/lib/types";
import { useToast } from "@/components/Providers";
import { Pick, StepFrame } from "@/components/Steps";

const DRAFT = "ipm_sell_draft";
type Draft = Omit<ListingInput, "photos" | "askPrice" | "battery"> & { askPrice: string; battery: string; photos: string[] };

async function compress(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const max = 900; const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", 0.72);
}

/** მარტივი ხარისხის შემოწმება: გარჩევადობა, სიბნელე, ბუნდოვანება */
async function quality(dataUrl: string): Promise<string | null> {
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
  if (Math.min(img.width, img.height) < 500) return "ფოტო მცირე გარჩევადობისაა";
  const w = 160, h = Math.max(1, Math.round((160 * img.height) / img.width));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; const gray: number[] = [];
  for (let i = 0; i < d.length; i += 4) gray.push(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
  if (gray.reduce((a, b) => a + b, 0) / gray.length < 35) return "ფოტო ძალიან ბნელია";
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
    sum += lap; sq += lap * lap; n++;
  }
  return sq / n - (sum / n) ** 2 < 25 ? "ფოტო ბუნდოვანია" : null;
}

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className={`rounded-full px-4 py-2 text-sm font-medium transition ${on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-black/10 hover:ring-black/30"}`}>{children}</button>
);

function SellInner() {
  const { user, db, ready } = useSession();
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [step, setStep] = useState(sp.get("model") ? 5 : 0);

  const initModel = modelById(sp.get("model") ?? "") ? sp.get("model")! : "15pm";
  const [d, setD] = useState<Draft>({
    model: initModel, storage: Number(sp.get("storage")) || modelById(initModel)!.storages[0], color: colorsFor(initModel)[0].name,
    battery: sp.get("battery") ?? "", condition: (CONDITIONS.find((c) => c.id === sp.get("condition"))?.id ?? "very_good") as Condition,
    faceId: true, screenOriginal: true, batteryOriginal: true, opened: false, damage: "", allWorks: true,
    box: false, charger: false, cable: false, warranty: false, icloudClear: false, imei: "", photos: [], askPrice: "",
    mode: "quick", city: "თბილისი", description: "", proof: {},
  });
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    try { const raw = sessionStorage.getItem(DRAFT); if (raw) { setD(JSON.parse(raw)); setStep(5); sessionStorage.removeItem(DRAFT); } } catch { /* ignore */ }
  }, []);

  const model = modelById(d.model)!;
  const [ser, setSer] = useState(model.series);
  const sealed = d.condition === "sealed";
  const batt = sealed ? 100 : Number(d.battery);
  const est = useMemo(() => estimate(db, d.model, d.storage, batt >= 50 && batt <= 100 ? batt : 88, d.condition), [db, d.model, d.storage, batt, d.condition]);

  const pickModel = (id: string) => {
    const m = modelById(id)!;
    setD((p) => ({ ...p, model: id, storage: m.storages.includes(p.storage) ? p.storage : m.storages[0], color: colorsFor(id)[0].name }));
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    try {
      const out = await Promise.all([...files].slice(0, 6 - d.photos.length).map(compress));
      const warn = (await Promise.all(out.map(quality))).find(Boolean);
      if (warn) toast(`${warn}. უკეთესი ფოტო მეტ შეთავაზებას მოგიტანს`, "err");
      setD((p) => ({ ...p, photos: [...p.photos, ...out] }));
    } catch { toast("ფოტოს ატვირთვა ვერ მოხერხდა", "err"); }
  };
  const addProof = async (key: "about" | "battery" | "note", file?: File) => {
    if (!file) return;
    try { const url = await compress(file); setD((p) => ({ ...p, proof: { ...p.proof, [key]: url } })); } catch { toast("ატვირთვა ვერ მოხერხდა", "err"); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sealed && !(batt >= 50 && batt <= 100)) return toast("ჩაწერე Battery Health (50–100)", "err");
    if (!(Number(d.askPrice) > 0)) return toast("ჩაწერე ფასი", "err");
    if (d.imei && !/^\d{15}$/.test(d.imei)) return toast("IMEI უნდა იყოს 15 ციფრი", "err");
    if (!d.icloudClear) return toast("დაადასტურე, რომ iCloud გამორთულია", "err");
    if (!user) {
      try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch { try { sessionStorage.setItem(DRAFT, JSON.stringify({ ...d, photos: [], proof: {} })); } catch { /* */ } }
      return router.push("/auth?mode=register&next=/sell");
    }
    setBusy(true);
    const r = await createListing({ ...d, battery: batt, askPrice: Number(d.askPrice), imei: d.imei || undefined });
    setBusy(false);
    if (!r.ok) return toast(r.error, "err");
    toast("გამოქვეყნდა! შეთავაზებები მალე მოვა");
    router.push(`/listing/${r.data}`);
  };

  if (!ready) return <div className="container-x py-16"><div className="h-64 animate-pulse rounded-3xl bg-black/5" /></div>;
  if (user?.role === "admin") return <div className="container-x py-16 text-center">ადმინისტრატორს განცხადების დამატება არ შეუძლია. <Link className="text-brand-700" href="/admin">პანელი →</Link></div>;

  const series = [...new Set(MODELS.map((m) => m.series))].reverse();
  const TOTAL = 6;
  const go = (n: number) => setStep(n);
  const back = step > 0 ? () => go(step === 5 && sealed ? 3 : step - 1) : undefined;

  if (step === 0) return (
    <StepFrame step={0} total={TOTAL} title="რომელი iPhone გაქვს?" hint="აირჩიე სერია">
      <div className="grid grid-cols-2 gap-2.5">
        {series.map((s) => <Pick key={s} on={ser === s} title={`iPhone ${s}`} sub={MODELS.filter((m) => m.series === s).length + " მოდელი"} onClick={() => { setSer(s); go(1); }} />)}
      </div>
    </StepFrame>
  );
  if (step === 1) return (
    <StepFrame step={1} total={TOTAL} title="ზუსტი მოდელი" onBack={back}>
      <div className="grid gap-2.5">{MODELS.filter((m) => m.series === ser).map((m) => <Pick key={m.id} on={d.model === m.id} title={m.name} onClick={() => { pickModel(m.id); go(2); }} />)}</div>
    </StepFrame>
  );
  if (step === 2) return (
    <StepFrame step={2} total={TOTAL} title="მეხსიერება" hint={model.name} onBack={back}>
      <div className="grid grid-cols-2 gap-2.5">{model.storages.map((st) => <Pick key={st} on={d.storage === st} title={STORAGE_LABEL(st)} onClick={() => { set("storage", st); go(3); }} />)}</div>
    </StepFrame>
  );
  if (step === 3) return (
    <StepFrame step={3} total={TOTAL} title="რა მდგომარეობაშია?" onBack={back}>
      <div className="grid gap-2.5">{CONDITIONS.map((c) => <Pick key={c.id} on={d.condition === c.id} title={c.label} sub={c.hint} onClick={() => { set("condition", c.id); go(c.id === "sealed" ? 5 : 4); }} />)}</div>
    </StepFrame>
  );
  if (step === 4) return (
    <StepFrame step={4} total={TOTAL} title="Battery Health" hint="Settings → Battery → Battery Health" onBack={back}>
      <div className="relative">
        <input id="battery" autoFocus className="input !py-5 text-center text-4xl font-extrabold" inputMode="numeric" maxLength={3} placeholder="87" value={d.battery}
          onChange={(e) => set("battery", e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => { if (e.key === "Enter" && batt >= 50 && batt <= 100) go(5); }} />
        <span className="absolute right-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-ink-mute">%</span>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">{[100, 95, 90, 85, 80].map((v) => <Chip key={v} on={batt === v} onClick={() => { set("battery", String(v)); go(5); }}>{v}%</Chip>)}</div>
      <button type="button" disabled={!(batt >= 50 && batt <= 100)} onClick={() => go(5)} className="btn btn-primary btn-lg mt-6 w-full">შემდეგი</button>
    </StepFrame>
  );

  return (
    <form onSubmit={submit}>
      <StepFrame step={5} total={TOTAL} title="რა ფასად ყიდი?" hint={`${model.name} · ${STORAGE_LABEL(d.storage)} · ${sealed ? "გაუხსნელი" : batt + "%"}`} onBack={back}>
        <div className="space-y-6">
          <div>
            <div className="relative">
              <input id="price" autoFocus className="input !py-5 text-center text-4xl font-extrabold" inputMode="numeric" placeholder={est ? String(est.market) : "0"} value={d.askPrice} onChange={(e) => set("askPrice", e.target.value.replace(/\D/g, ""))} />
              <span className="absolute right-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-ink-mute">₾</span>
            </div>
            {est && (
              <button type="button" onClick={() => set("askPrice", String(est.market))} className="mt-2 w-full text-center text-xs text-ink-soft hover:text-ink">
                სატესტო შეფასება: <b className="text-ink">{gel(est.low)}–{gel(est.high)}</b> · <span className="underline">ჩასმა</span>
              </button>
            )}
          </div>
          <div>
            <span className="label">ფოტოები <span className="font-normal text-ink-mute">(სასურველია)</span></span>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {d.photos.map((p, i) => (
                <div key={i} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt="" className="h-full w-full object-cover" />
                  <button type="button" aria-label="წაშლა" onClick={() => set("photos", d.photos.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-[10px] text-white">✕</button>
                </div>
              ))}
              {d.photos.length < 6 && <button type="button" onClick={() => fileRef.current?.click()} className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-2 border-dashed border-black/15 text-2xl text-ink-soft hover:border-ink">＋</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
          </div>

          <button type="button" onClick={() => setMore(!more)} className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-sm font-medium ring-1 ring-black/10">
            დამატებითი დეტალები <span className="text-ink-soft">{more ? "−" : "+"}</span>
          </button>

          {more && (
            <div className="animate-pop space-y-5 rounded-2xl bg-white p-4 ring-1 ring-black/10">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label" htmlFor="city">ქალაქი</label><select id="city" className="input" value={d.city} onChange={(e) => set("city", e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label className="label" htmlFor="color">ფერი</label><select id="color" className="input" value={d.color} onChange={(e) => set("color", e.target.value)}>{colorsFor(d.model).map((c) => <option key={c.name}>{c.name}</option>)}</select></div>
              </div>
              <div>
                <span className="label">რეჟიმი</span>
                <div className="flex flex-wrap gap-2"><Chip on={d.mode === "quick"} onClick={() => set("mode", "quick")}>⚡ სწრაფი (48 სთ)</Chip><Chip on={d.mode === "max"} onClick={() => set("mode", "max")}>მაქს. ფასი (7 დღე)</Chip></div>
              </div>
              <div>
                <span className="label">რა არ არის ორიგინალი ან არ მუშაობს?</span>
                <div className="flex flex-wrap gap-2">
                  <Chip on={!d.screenOriginal} onClick={() => set("screenOriginal", !d.screenOriginal)}>ეკრანი შეცვლილია</Chip>
                  <Chip on={!d.batteryOriginal} onClick={() => set("batteryOriginal", !d.batteryOriginal)}>ელემენტი შეცვლილია</Chip>
                  <Chip on={!d.faceId} onClick={() => set("faceId", !d.faceId)}>Face ID არ მუშაობს</Chip>
                  <Chip on={d.opened} onClick={() => set("opened", !d.opened)}>გახსნილია</Chip>
                  <Chip on={!d.allWorks} onClick={() => set("allWorks", !d.allWorks)}>რაღაც არ მუშაობს</Chip>
                </div>
              </div>
              <div>
                <span className="label">კომპლექტში</span>
                <div className="flex flex-wrap gap-2">{([["box", "ყუთი"], ["charger", "დამტენი"], ["cable", "კაბელი"], ["warranty", "გარანტია"]] as const).map(([k, t]) => <Chip key={k} on={d[k]} onClick={() => set(k, !d[k])}>{t}</Chip>)}</div>
              </div>
              <div><label className="label" htmlFor="desc">კომენტარი</label><textarea id="desc" className="input min-h-20" placeholder="მაგ: უკანა მინა დაზიანებულია" value={d.description} onChange={(e) => set("description", e.target.value)} /></div>
              <div>
                <span className="label">✓ დოკუმენტირებული განცხადება <span className="font-normal text-ink-mute">(მეტი ნდობა)</span></span>
                <div className="grid grid-cols-3 gap-2">
                  {([["about", "Settings → About"], ["battery", "Battery Health"], ["note", "ფურცელი კოდით"]] as const).map(([k, t]) => (
                    <label key={k} className="cursor-pointer text-center text-[11px] text-ink-soft">
                      <div className={`grid aspect-square place-items-center overflow-hidden rounded-xl border-2 border-dashed ${d.proof[k] ? "border-brand-500" : "border-black/15"}`}>
                        {d.proof[k] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={d.proof[k]} alt={t} className="h-full w-full object-cover" /> : "＋"}
                      </div>
                      <div className="mt-1">{t}</div>
                      <input type="file" accept="image/*" hidden onChange={(e) => { addProof(k, e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  ))}
                </div>
              </div>
              <div><label className="label" htmlFor="imei">IMEI <span className="font-normal text-ink-mute">(არ გამოჩნდება)</span></label><input id="imei" className="input" inputMode="numeric" maxLength={15} value={d.imei} onChange={(e) => set("imei", e.target.value.replace(/\D/g, ""))} /></div>
            </div>
          )}

          <label className="flex items-start gap-2.5 text-sm text-ink-soft">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#111]" checked={d.icloudClear} onChange={(e) => set("icloudClear", e.target.checked)} />
            ტელეფონი ჩემია და iCloud / Find My გამოვრთავ გაყიდვისას.
          </label>

          <button disabled={busy} className="btn btn-primary btn-lg w-full">{user ? "გამოქვეყნება" : "გამოქვეყნება (რეგისტრაციით)"}</button>
          <p className="text-center text-xs text-ink-mute">ჩანხარ მხოლოდ როგორც {user ? `User #${user.publicId}` : "User #"}. ნომერი და სახელი დაფარულია.</p>
        </div>
      </StepFrame>
    </form>
  );
}

export default function SellPage() { return <Suspense><SellInner /></Suspense>; }
