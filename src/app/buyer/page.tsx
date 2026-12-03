"use client";
import Link from "@/shims/link";
import { useState } from "react";
import { useDB } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { buyerTypeLabel, MODELS, modelName } from "@/lib/catalog";
import { toggleWatch, withdrawOffer } from "@/lib/repo";
import { gel } from "@/lib/valuation";
import { Empty, Stars, timeAgo, VerifiedBadge } from "@/components/ui";
import { ListingCard } from "@/components/ListingCard";
import { useToast } from "@/components/Providers";
import type { User } from "@/lib/types";

const STATUS = { pending: ["ელოდება", "chip-amber"], accepted: ["მიღებულია ✓", "chip-green"], rejected: ["უარყოფილია", "chip-red"], withdrawn: ["გაუქმდა", ""], cancelled: ["გაუქმებულია", ""] } as const;

function Panel({ user }: { user: User }) {
  const db = useDB();
  const toast = useToast();
  const [tab, setTab] = useState<"offers" | "watch" | "feed">("offers");
  const [q, setQ] = useState("");
  const me = db.users.find((u) => u.id === user.id)!;
  const offers = db.offers.filter((o) => o.buyerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const feed = db.listings.filter((l) => l.status === "active" && me.watchModels.includes(l.model)).sort((a, b) => b.createdAt - a.createdAt);
  const threads = db.threads.filter((t) => t.buyerId === me.id);
  const models = MODELS.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="container-x py-10">
      <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{me.businessName ?? me.name}</h1>
            <span className="chip">{buyerTypeLabel(me.buyerType) || "მყიდველი"}</span>
            {me.verified ? <VerifiedBadge /> : <span className="chip chip-amber">დადასტურების მოლოდინში</span>}
          </div>
          <div className="mt-1 text-sm text-ink-soft"><Stars rating={me.rating} count={me.ratingCount} /> · დასრულებული გარიგებები: <b className="text-ink">{me.deals}</b></div>
          {!me.verified && <p className="mt-2 text-xs text-ink-soft">ადმინისტრატორი გადაამოწმებს შენს ანგარიშს. დადასტურებული მყიდველები უფრო მეტ ნდობას იღებენ.</p>}
        </div>
        <div className="flex gap-2"><Link href="/browse" className="btn btn-primary">განცხადებების ძიება</Link>{threads.length > 0 && <Link href="/messages" className="btn btn-secondary">💬 ჩატები</Link>}</div>
      </div>

      <div className="mt-8 flex gap-1 rounded-full bg-black/5 p-1 text-sm font-semibold sm:w-fit">
        {([["offers", `ჩემი შეთავაზებები (${offers.length})`], ["watch", `სასურველი მოდელები (${me.watchModels.length})`], ["feed", `ახალი ჩემთვის (${feed.length})`]] as const).map(([k, t]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full px-4 py-2 transition sm:flex-none ${tab === k ? "bg-white shadow-soft" : "text-ink-soft"}`}>{t}</button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "offers" && (offers.length === 0 ? <Empty title="შეთავაზებები ჯერ არ გაგიკეთებია" hint="დაათვალიერე განცხადებები და გაუგზავნე ფასი გამყიდველს."><Link href="/browse" className="btn btn-primary">დათვალიერება</Link></Empty> : (
          <div className="space-y-3">{offers.map((o) => {
            const l = db.listings.find((x) => x.id === o.listingId)!;
            const t = db.threads.find((x) => x.listingId === o.listingId && x.buyerId === me.id);
            return (
              <div key={o.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link href={`/listing/${l.id}`} className="font-semibold hover:underline">{modelName(l.model)} · {l.storage}GB</Link>
                  <div className="text-sm text-ink-soft">{l.city} · მოთხოვნილი {gel(l.askPrice)} · {timeAgo(o.createdAt)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-xl font-extrabold">{gel(o.amount)}</div>
                  <span className={`chip ${STATUS[o.status][1]}`}>{STATUS[o.status][0]}</span>
                  {o.status === "pending" && <button className="btn btn-ghost !py-1.5 text-red-600" onClick={async () => { const r = await withdrawOffer(o.id); if (r.ok) toast("შეთავაზება გაუქმდა"); else toast(r.error, "err"); }}>გაუქმება</button>}
                  {o.status === "accepted" && t && <Link href={`/messages?t=${t.id}`} className="btn btn-primary !py-1.5">💬 ჩატი</Link>}
                </div>
              </div>
            );
          })}</div>
        ))}

        {tab === "watch" && (
          <div className="card p-6">
            <p className="text-sm text-ink-soft">მონიშნე მოდელები და ახალი განცხადების გამოჩენისას მიიღებ შეტყობინებას 🔔-ზე.</p>
            <input className="input mt-4 sm:max-w-xs" placeholder="🔍 მოდელი…" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="mt-4 flex flex-wrap gap-2">
              {models.map((m) => { const on = me.watchModels.includes(m.id); return (
                <button key={m.id} onClick={() => toggleWatch(m.id)} className={`rounded-full border px-3.5 py-1.5 text-sm transition ${on ? "border-brand-600 bg-brand-50 font-semibold text-brand-800" : "border-black/10 hover:border-black/30"}`}>{on ? "★ " : ""}{m.name}</button>
              ); })}
            </div>
          </div>
        )}

        {tab === "feed" && (feed.length === 0 ? <Empty title="მონიშნულ მოდელებზე განცხადებები არ არის" hint="დაამატე მეტი მოდელი „სასურველი მოდელები“-ში." /> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{feed.map((l) => <ListingCard key={l.id} l={l} db={db} />)}</div>
        ))}
      </div>
    </div>
  );
}

export default function BuyerPage() { return <RequireAuth roles={["buyer"]}>{(u) => <Panel user={u} />}</RequireAuth>; }
