"use client";
import Link from "@/shims/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "@/shims/navigation";
import { useDB } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { modelName } from "@/lib/catalog";
import { sendMessage, setContactConsent } from "@/lib/repo";
import { Empty, publicName, timeAgo } from "@/components/ui";
import { useToast } from "@/components/Providers";
import type { User } from "@/lib/types";

function Inbox({ user }: { user: User }) {
  const db = useDB();
  const sp = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const threads = db.threads
    .filter((t) => t.sellerId === user.id || t.buyerId === user.id)
    .map((t) => ({ t, last: [...db.messages.filter((m) => m.threadId === t.id)].pop() }))
    .sort((a, b) => (b.last?.createdAt ?? 0) - (a.last?.createdAt ?? 0));
  const activeId = sp.get("t") ?? threads[0]?.t.id;
  const th = threads.find((x) => x.t.id === activeId)?.t;
  const msgs = th ? db.messages.filter((m) => m.threadId === th.id) : [];
  const listing = th && db.listings.find((l) => l.id === th.listingId);
  const otherId = th && (th.sellerId === user.id ? th.buyerId : th.sellerId);
  const other = db.users.find((u) => u.id === otherId);
  const iAmSeller = th?.sellerId === user.id;
  const myConsent = th ? (iAmSeller ? th.consentSeller : th.consentBuyer) : false;
  const both = !!th && th.consentSeller && th.consentBuyer;
  const offer = th && db.offers.find((o) => o.listingId === th.listingId && o.buyerId === th.buyerId && o.status === "accepted");

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length, activeId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!th) return;
    const r = await sendMessage(th.id, text);
    if (r.ok) setText(""); else toast(r.error, "err");
  };

  if (threads.length === 0) return <div className="container-x py-12"><Empty title="ჩატები ჯერ არ გაქვს" hint="ჩატი იწყება, როცა მყიდველი გამყიდველს მიწერს ან შეთავაზება მიიღება."><Link href="/browse" className="btn btn-primary">განცხადებების ნახვა</Link></Empty></div>;

  return (
    <div className="container-x py-8">
      <h1 className="mb-5 text-3xl font-bold tracking-tight">შეტყობინებები</h1>
      <div className="card grid h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden md:grid-cols-[320px_1fr]">
        <aside className={`overflow-auto border-black/5 md:border-r ${th ? "hidden md:block" : ""}`}>
          {threads.map(({ t, last }) => {
            const l = db.listings.find((x) => x.id === t.listingId);
            const o = db.users.find((u) => u.id === (t.sellerId === user.id ? t.buyerId : t.sellerId));
            return (
              <button key={t.id} onClick={() => router.push(`/messages?t=${t.id}`)} className={`block w-full border-b border-black/5 px-4 py-3.5 text-left transition hover:bg-black/[.03] ${t.id === activeId ? "bg-brand-50" : ""}`}>
                <div className="flex items-center justify-between"><b className="text-sm">{publicName(o)}</b><span className="text-xs text-ink-mute">{last && timeAgo(last.createdAt)}</span></div>
                <div className="text-xs text-ink-soft">{l && modelName(l.model)} · {l?.storage}GB</div>
                <div className="mt-0.5 truncate text-sm text-ink-soft">{last?.senderId === "system" ? "🛈 " : ""}{last?.text}</div>
              </button>
            );
          })}
        </aside>

        {th && listing && (
          <section className="flex min-h-0 flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-black/5 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <button className="md:hidden" onClick={() => router.push("/messages?t=")}>←</button>
                <div>
                  <div className="font-semibold">{publicName(other)} {other?.verified && <span className="chip chip-green ml-1">✓</span>}</div>
                  <Link href={`/listing/${listing.id}`} className="text-xs text-ink-soft hover:underline">{modelName(listing.model)} · {listing.storage}GB{offer ? ` · შეთავაზება ${offer.amount} ₾` : ""}</Link>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-auto bg-canvas/60 px-5 py-4">
              {msgs.map((m) => m.senderId === "system" ? (
                <div key={m.id} className="mx-auto max-w-md rounded-2xl bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900">🛈 {m.text}</div>
              ) : (
                <div key={m.id} className={`flex ${m.senderId === user.id ? "justify-end" : ""}`}>
                  <div className={`max-w-[78%] rounded-3xl px-4 py-2.5 text-[15px] ${m.senderId === user.id ? "rounded-br-lg bg-brand-600 text-white" : "rounded-bl-lg bg-white shadow-soft"}`}>
                    {m.text}<div className={`mt-0.5 text-[10px] ${m.senderId === user.id ? "text-white/70" : "text-ink-mute"}`}>{timeAgo(m.createdAt)}</div>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <div className="border-t border-black/5 bg-white px-5 py-3">
              {both && other ? (
                <div className="mb-3 rounded-2xl bg-brand-50 p-3 text-sm text-brand-900">
                  🔓 <b>კონტაქტი გახსნილია:</b> {other.name} · <a className="font-semibold underline" href={`tel:${other.phone}`}>{other.phone}</a> · {other.email}
                </div>
              ) : (
                <div className="mb-3 flex flex-col gap-2 rounded-2xl bg-canvas p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-ink-soft">🔒 პირადი კონტაქტი დაფარულია. გაიხსნება მხოლოდ ორივე მხარის თანხმობით.{th.consentSeller !== th.consentBuyer && <b className="text-ink"> {myConsent ? "ველოდებით მეორე მხარეს…" : "მეორე მხარე თანახმაა."}</b>}</span>
                  <button className={`btn !py-2 ${myConsent ? "btn-secondary" : "btn-primary"}`} onClick={() => setContactConsent(th.id, !myConsent)}>{myConsent ? "თანხმობის გაუქმება" : "კონტაქტის გაზიარება"}</button>
                </div>
              )}
              <form onSubmit={send} className="flex gap-2">
                <input className="input" placeholder="დაწერე შეტყობინება…" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
                <button className="btn btn-primary" disabled={!text.trim()}>გაგზავნა</button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() { return <RequireAuth>{(u) => <Suspense><Inbox user={u} /></Suspense>}</RequireAuth>; }
