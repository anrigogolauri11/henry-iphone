"use client";
import Link from "@/shims/link";
import { useState } from "react";
import { useDB } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { conditionLabel, modelName, STORAGE_LABEL } from "@/lib/catalog";
import { acceptOffer, cancelAccepted, completeDeal, deleteListing, extendListing, rejectOffer, setBoost } from "@/lib/repo";
import { gel } from "@/lib/valuation";
import { BuyerBadge, Empty, Stars, StatusChip, timeAgo } from "@/components/ui";
import { PhoneArt } from "@/components/PhoneArt";
import { useToast } from "@/components/Providers";
import type { User } from "@/lib/types";

function Dashboard({ user }: { user: User }) {
  const db = useDB();
  const toast = useToast();
  const [rating, setRating] = useState<Record<string, number>>({});
  const mine = db.listings.filter((l) => l.sellerId === user.id && l.status !== "removed").sort((a, b) => b.createdAt - a.createdAt);
  const myIds = new Set(mine.map((l) => l.id));
  const inbox = db.offers.filter((o) => myIds.has(o.listingId) && o.status === "pending");
  const threads = db.threads.filter((t) => t.sellerId === user.id || t.buyerId === user.id);
  const sold = db.deals.filter((d) => d.sellerId === user.id);
  const earned = sold.reduce((a, d) => a + d.amount, 0);

  const act = async (p: Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const r = await p;
    if (r.ok) toast(msg); else toast((r as { error: string }).error, "err");
  };

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">ჩემი კაბინეტი</h1>
          <p className="mt-1 text-ink-soft">საჯაროდ გამოჩნდები როგორც <b className="text-ink">User #{user.publicId}</b> · {user.email}</p>
        </div>
        <Link href="/sell" className="btn btn-primary">＋ ახალი განცხადება</Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["აქტიური განცხადება", mine.filter((l) => l.status === "active").length], ["ახალი შეთავაზება", inbox.length], ["ჩატები", threads.length], ["გაყიდულია", `${sold.length} · ${gel(earned)}`]].map(([k, v]) => (
          <div key={k as string} className="card p-5"><div className="text-sm text-ink-soft">{k}</div><div className="mt-1 text-2xl font-bold">{v}</div></div>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-bold">ჩემი განცხადებები</h2>
      <div className="mt-4 space-y-4">
        {mine.length === 0 && <Empty title="განცხადებები ჯერ არ გაქვს" hint="განათავსე პირველი iPhone 2–3 წუთში."><Link href="/sell" className="btn btn-primary">გაყიდე iPhone</Link></Empty>}
        {mine.map((l) => {
          const offers = db.offers.filter((o) => o.listingId === l.id && o.status === "pending").sort((a, b) => b.amount - a.amount);
          const accepted = db.offers.find((o) => o.id === l.acceptedOfferId);
          const buyer = accepted && db.users.find((u) => u.id === accepted.buyerId);
          const thread = accepted && db.threads.find((t) => t.listingId === l.id && t.buyerId === accepted.buyerId);
          return (
            <div key={l.id} className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="grid h-28 w-full place-items-center overflow-hidden rounded-2xl bg-canvas sm:w-36">
                  {l.photos[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={l.photos[0]} alt="" className="h-full w-full object-cover" /> : <PhoneArt model={l.model} color={l.color} className="h-24" />}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2"><Link href={`/listing/${l.id}`} className="text-lg font-semibold hover:underline">{modelName(l.model)}</Link><StatusChip s={l.status} />{l.mode === "quick" && <span className="chip chip-amber">⚡ სწრაფი</span>}{l.boosted && <span className="chip chip-green">★ პრიორიტეტი</span>}</div>
                  <div className="mt-1 text-sm text-ink-soft">{STORAGE_LABEL(l.storage)} · 🔋{l.battery}% · {conditionLabel(l.condition)} · {l.city} · {timeAgo(l.createdAt)}</div>
                  <div className="mt-1 font-bold">{gel(l.askPrice)} <span className="font-normal text-ink-soft">· შეთავაზებები: {offers.length}{offers[0] ? ` (საუკეთესო ${gel(offers[0].amount)})` : ""}</span></div>
                </div>
                {l.status === "active" && (
                  <div className="flex gap-2 sm:flex-col">
                    <Link href={`/listing/${l.id}`} className="btn btn-secondary !py-2">გახსნა</Link>
                    <button className="btn btn-ghost !py-2" onClick={() => act(extendListing(l.id), "ვადა გაგრძელდა +7 დღით")}>⏱ +7 დღე</button>
                    <button className="btn btn-ghost !py-2" onClick={() => act(setBoost(l.id, !l.boosted), l.boosted ? "პრიორიტეტი გამოირთო" : "პრიორიტეტი ჩაირთო (დემო, უფასოდ)")}>{l.boosted ? "★ გამორთვა" : "☆ პრიორიტეტი"}</button>
                    <button className="btn btn-ghost !py-2 !text-red-600" onClick={() => confirm("წაიშალოს განცხადება?") && act(deleteListing(l.id), "წაიშალა")}>წაშლა</button>
                  </div>
                )}
              </div>

              {l.status === "active" && offers.length > 0 && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-black/10">
                  <div className="bg-canvas px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">შეთავაზებების შედარება</div>
                  {offers.map((o, i) => {
                    const b = db.users.find((u) => u.id === o.buyerId)!;
                    return (
                      <div key={o.id} className="flex flex-col gap-2 border-t border-black/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2"><span className="text-xl font-extrabold">{gel(o.amount)}</span>{i === 0 && <span className="chip chip-green">საუკეთესო</span>}</div>
                          <div className="text-sm"><BuyerBadge u={b} /> · <Stars rating={b.rating} count={b.ratingCount} /> · {b.deals} გარიგება</div>
                          {o.message && <div className="text-xs italic text-ink-soft">“{o.message}”</div>}
                        </div>
                        <div className="flex gap-2">
                          <button className="btn btn-primary !py-2" onClick={() => act(acceptOffer(o.id), "შეთავაზება მიღებულია")}>მიღება</button>
                          <button className="btn btn-secondary !py-2" onClick={() => act(rejectOffer(o.id), "უარყოფილია")}>უარი</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {l.status === "pending" && accepted && buyer && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <div className="font-semibold">გარიგება მიმდინარეობს: {gel(accepted.amount)} · <BuyerBadge u={buyer} /></div>
                  <p className="mt-1 text-sm text-amber-900">შეხვდით უსაფრთხო ადგილას, შეამოწმეთ IMEI და Find My, გადაიხადეთ ადგილზე. დასრულების შემდეგ დააფიქსირე გარიგება.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {thread && <Link href={`/messages?t=${thread.id}`} className="btn btn-secondary !py-2">💬 ჩატი</Link>}
                    <select className="input !w-auto !py-2" value={rating[l.id] ?? 5} onChange={(e) => setRating({ ...rating, [l.id]: +e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>მყიდველის შეფასება: {"★".repeat(n)}</option>)}</select>
                    <button className="btn btn-primary !py-2" onClick={() => act(completeDeal(l.id, rating[l.id] ?? 5), "გარიგება დასრულდა 🎉")}>✓ გარიგება დასრულდა</button>
                    <button className="btn btn-danger !py-2" onClick={() => confirm("გარიგება გაუქმდეს და განცხადება ისევ გააქტიურდეს?") && act(cancelAccepted(l.id), "გარიგება გაუქმდა")}>გაუქმება</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {threads.length > 0 && <div className="mt-10 text-center"><Link href="/messages" className="btn btn-secondary">💬 ყველა ჩატი ({threads.length})</Link></div>}
    </div>
  );
}

export default function AccountPage() { return <RequireAuth roles={["user", "buyer"]}>{(u) => <Dashboard user={u} />}</RequireAuth>; }
