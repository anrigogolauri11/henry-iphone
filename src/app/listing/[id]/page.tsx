"use client";
import Link from "@/shims/link";
import { useParams, useRouter } from "@/shims/navigation";
import { useState } from "react";
import { useSession } from "@/lib/store";
import { colorHex, conditionLabel, modelName, STORAGE_LABEL } from "@/lib/catalog";
import { estimate, gel } from "@/lib/valuation";
import { acceptOffer, deleteListing, makeOffer, openThread, rejectOffer, reportListing, withdrawOffer } from "@/lib/repo";
import { PhoneArt } from "@/components/PhoneArt";
import { BuyerBadge, Empty, Skeleton, Stars, StatusChip, timeAgo } from "@/components/ui";
import { useToast } from "@/components/Providers";

const yn = (v: boolean) => (v ? <span className="text-brand-700">დიახ</span> : <span className="text-red-600">არა</span>);

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const { user, db, ready } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [photo, setPhoto] = useState(0);
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!ready) return <Skeleton />;
  const l = db.listings.find((x) => x.id === id);
  if (!l) return <div className="container-x py-16"><Empty title="განცხადება ვერ მოიძებნა"><Link href="/browse" className="btn btn-primary">დაბრუნება</Link></Empty></div>;

  const seller = db.users.find((u) => u.id === l.sellerId);
  const isOwner = user?.id === l.sellerId;
  const isAdmin = user?.role === "admin";
  const offers = db.offers.filter((o) => o.listingId === l.id).sort((a, b) => b.amount - a.amount);
  const live = offers.filter((o) => o.status === "pending" || o.status === "accepted");
  const best = live[0]?.amount;
  const mine = user ? offers.find((o) => o.buyerId === user.id && o.status === "pending") : undefined;
  const est = estimate(db, l.model, l.storage, l.battery, l.condition);
  const expired = Date.now() > l.offersUntil;
  const hoursLeft = Math.max(0, Math.round((l.offersUntil - Date.now()) / 3600_000));
  const documented = !!(l.proof?.about && l.proof?.battery);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) toast((r as { error: string }).error, "err"); else if (success) toast(success);
    return r;
  };

  const submitOffer = async () => {
    if (!user) return router.push(`/auth?next=/listing/${l.id}`);
    const r = await run(() => makeOffer(l.id, Number(amount), msg), mine ? "შეთავაზება განახლდა" : "შეთავაზება გაიგზავნა");
    if (r.ok) { setAmount(""); setMsg(""); }
  };
  const contact = async () => {
    if (!user) return router.push(`/auth?next=/listing/${l.id}`);
    const r = await openThread(l.id);
    if (r.ok) router.push(`/messages?t=${r.data}`); else toast(r.error, "err");
  };

  const specs: [string, React.ReactNode][] = [
    ["მეხსიერება", STORAGE_LABEL(l.storage)], ["ფერი", <span key="c" className="inline-flex items-center gap-2"><i className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15" style={{ background: colorHex(l.model, l.color) }} />{l.color}</span>],
    ["Battery Health", `${l.battery}%`], ["მდგომარეობა", conditionLabel(l.condition)],
    ["Face ID", yn(l.faceId)], ["ეკრანი ორიგინალია", yn(l.screenOriginal)], ["ელემენტი ორიგინალია", yn(l.batteryOriginal)],
    ["გახსნილია / შეკეთებული", l.opened ? <span className="text-amber-700">დიახ</span> : "არა"], ["ყველა ფუნქცია მუშაობს", yn(l.allWorks)],
    ["iCloud / Find My გათიშულია", yn(l.icloudClear)],
    ["კომპლექტი", [l.box && "ყუთი", l.charger && "დამტენი", l.cable && "კაბელი", l.warranty && "გარანტია"].filter(Boolean).join(", ") || "მხოლოდ ტელეფონი"],
    ["ქალაქი", l.city],
  ];

  return (
    <div className="container-x py-8">
      <Link href="/browse" className="text-sm text-ink-soft hover:text-ink">← ყველა განცხადება</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
        {/* LEFT */}
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="grid aspect-[4/3] place-items-center bg-gradient-to-b from-[#f7f7f9] to-[#e9e9ee]">
              {l.photos[photo] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photos[photo]} alt="" className="h-full w-full object-contain" /> : <PhoneArt model={l.model} color={l.color} className="h-4/5" />}
            </div>
            {l.photos.length > 1 && (
              <div className="flex gap-2 overflow-auto p-3">
                {l.photos.map((p, i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i} src={p} alt="" onClick={() => setPhoto(i)} className={`h-16 w-16 cursor-pointer rounded-xl object-cover ring-2 ${i === photo ? "ring-brand-600" : "ring-transparent"}`} />)}
              </div>
            )}
            {l.photos.length === 0 && <div className="px-5 pb-4 text-xs text-ink-mute">ფოტო არ არის ატვირთული — ნაჩვენებია ილუსტრაცია.</div>}
          </div>

          {(l.proof?.about || l.proof?.battery || l.proof?.note) && (
            <div className="card p-6">
              <h2 className="text-lg font-bold">{documented ? "✓ დოკუმენტირებული განცხადება" : "დამადასტურებელი ფოტოები"}</h2>
              <p className="mt-1 text-xs text-ink-soft">გამყიდველმა ატვირთა ეკრანის ანაბეჭდები და ფოტო საკუთარ ტელეფონზე. ეს ამცირებს ინტერნეტიდან აღებული ფოტოებით თაღლითობის რისკს.</p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {([["about", "Settings → About"], ["battery", "Battery Health"], ["note", "კოდი ტელეფონთან"]] as const).map(([k, t]) => l.proof[k] ? (
                  <figure key={k}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={l.proof[k]} alt={t} className="aspect-[3/4] w-full rounded-2xl object-cover ring-1 ring-black/10" /><figcaption className="mt-1 text-center text-xs text-ink-soft">{t}</figcaption></figure>
                ) : null)}
              </div>
            </div>
          )}

          <div className="card p-6">
            <h2 className="mb-4 text-lg font-bold">მახასიათებლები</h2>
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {specs.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-black/5 pb-2 text-sm"><dt className="text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
            {l.damage && <div className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800"><b>დაზიანება:</b> {l.damage}</div>}
            {l.description && <p className="mt-4 text-sm text-ink-soft">{l.description}</p>}
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-5">
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-2"><StatusChip s={l.status} />{l.mode === "quick" ? <span className="chip chip-amber">⚡ სწრაფი გაყიდვა</span> : <span className="chip">💎 მაქსიმალური ფასი</span>}</div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{modelName(l.model)}</h1>
            <div className="mt-1 text-sm text-ink-soft">{STORAGE_LABEL(l.storage)} · {l.city} · {timeAgo(l.createdAt)}</div>
            <div className="mt-5 text-4xl font-extrabold">{gel(l.askPrice)}</div>
            <div className="text-sm text-ink-soft">გამყიდველის სასურველი ფასი</div>
            {l.status === "active" && <div className="mt-3 text-xs text-ink-soft">შეთავაზებების შეგროვება: დაახლ. {hoursLeft > 0 ? `${hoursLeft} სთ დარჩა` : "შეთავაზებების ვადა ამოიწურა"}</div>}
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-canvas px-4 py-3 text-sm">
              <span className="text-ink-soft">გამყიდველი</span>
              <span className="font-semibold">User #{seller?.publicId}</span>
            </div>
            {best !== undefined && <div className="mt-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">საუკეთესო შეთავაზება: <b>{gel(best)}</b> ({live.length} შეთავაზება)</div>}
            {est && (
              <div className="mt-3 rounded-2xl border border-dashed border-black/10 px-4 py-3 text-xs text-ink-soft">
                სავარაუდო სატესტო შეფასება: <b className="text-ink">{gel(est.low)} – {gel(est.high)}</b> <span className="chip chip-amber ml-1">დემო</span>
              </div>
            )}
          </div>

          {/* BUYER ACTIONS */}
          {!isOwner && l.status === "active" && expired && <div className="card p-6 text-sm text-ink-soft">შეთავაზებების ვადა ამოიწურა. შეგიძლია გამყიდველს ჩატში მისწერო.<button onClick={contact} className="btn btn-secondary mt-3 w-full">💬 დაწერე ანონიმურად</button></div>}
          {!isOwner && l.status === "active" && !expired && (
            <div className="card space-y-3 p-6">
              <h2 className="font-bold">გააკეთე შეთავაზება</h2>
              {mine && <div className="rounded-2xl bg-brand-50 px-3 py-2 text-sm text-brand-800">შენი მიმდინარე შეთავაზება: <b>{gel(mine.amount)}</b></div>}
              <div className="relative">
                <input className="input pr-10 text-lg font-semibold" inputMode="numeric" placeholder="თანხა" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-semibold text-ink-soft">₾</span>
              </div>
              <textarea className="input min-h-20" placeholder="შეტყობინება გამყიდველს (არასავალდებულო)" value={msg} onChange={(e) => setMsg(e.target.value)} />
              <button disabled={busy || !amount} onClick={submitOffer} className="btn btn-primary w-full">{mine ? "შეთავაზების განახლება" : "შეთავაზების გაგზავნა"}</button>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={contact} className="btn btn-secondary">💬 დაწერე ანონიმურად</button>
                {mine ? <button className="btn btn-danger" onClick={() => run(() => withdrawOffer(mine.id), "შეთავაზება გაუქმდა")}>გაუქმება</button>
                  : <button className="btn btn-ghost" onClick={() => run(() => reportListing(l.id), "მადლობა, საჩივარი მიღებულია")}>⚠️ საეჭვოა</button>}
              </div>
              {!user && <p className="text-center text-xs text-ink-soft">შეთავაზებისთვის <Link href={`/auth?next=/listing/${l.id}`} className="font-medium text-brand-700">შედი ანგარიშში</Link></p>}
            </div>
          )}
          {!isOwner && l.status === "pending" && <div className="card p-6 text-sm text-ink-soft">გამყიდველმა შეთავაზება უკვე მიიღო — გარიგება მიმდინარეობს.</div>}

          {/* OWNER VIEW */}
          {(isOwner || isAdmin) && (
            <div className="card p-6">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold">მიღებული შეთავაზებები ({live.length})</h2>
                {l.status !== "removed" && l.status !== "sold" && <button className="text-sm text-red-600 hover:underline" onClick={async () => { if (confirm("წაიშალოს განცხადება?")) { const r = await deleteListing(l.id); if (r.ok) { toast("განცხადება წაიშალა"); router.push(isAdmin && !isOwner ? "/admin" : "/account"); } } }}>წაშლა</button>}
              </div>
              {offers.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">შეთავაზებები ჯერ არ არის. მყიდველები ხედავენ განცხადებას — დროებით დაბრუნდი.</p>}
              <div className="space-y-3">
                {offers.map((o, i) => {
                  const b = db.users.find((u) => u.id === o.buyerId);
                  const pct = l.askPrice ? Math.round((o.amount / l.askPrice) * 100) : 0;
                  return (
                    <div key={o.id} className={`rounded-2xl border p-4 ${o.status === "accepted" ? "border-brand-500 bg-brand-50" : "border-black/10"} ${o.status !== "pending" && o.status !== "accepted" ? "opacity-50" : ""}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-2xl font-extrabold">{gel(o.amount)} {i === 0 && o.status === "pending" && <span className="chip chip-green align-middle">საუკეთესო</span>}</div>
                          <div className="text-xs text-ink-soft">მოთხოვნილის {pct}% · {timeAgo(o.createdAt)}</div>
                        </div>
                        <span className="chip">{{ pending: "ელოდება", accepted: "მიღებულია", rejected: "უარყოფილია", withdrawn: "გაუქმდა", cancelled: "გაუქმებულია" }[o.status]}</span>
                      </div>
                      {b && <div className="mt-2 space-y-1 text-sm"><BuyerBadge u={b} /><div><Stars rating={b.rating} count={b.ratingCount} /> · {b.deals} დადასტურებული გარიგება</div></div>}
                      {o.message && <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-sm italic text-ink-soft">“{o.message}”</p>}
                      {isOwner && o.status === "pending" && l.status === "active" && (
                        <div className="mt-3 flex gap-2">
                          <button disabled={busy} className="btn btn-primary flex-1 !py-2" onClick={async () => { setBusy(true); const r = await acceptOffer(o.id); setBusy(false); if (r.ok) { toast("შეთავაზება მიღებულია"); router.push(`/messages?t=${r.data}`); } else toast(r.error, "err"); }}>მიღება</button>
                          <button disabled={busy} className="btn btn-secondary !py-2" onClick={() => run(() => rejectOffer(o.id), "უარყოფილია")}>უარი</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {isOwner && l.status === "pending" && <Link href="/account" className="btn btn-primary mt-4 w-full">გარიგების მართვა</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
