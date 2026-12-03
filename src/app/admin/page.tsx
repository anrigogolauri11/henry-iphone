"use client";
import Link from "@/shims/link";
import { useState } from "react";
import { useDB } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { buyerTypeLabel, modelName } from "@/lib/catalog";
import { adminCancelOffer, adminSetBlocked, adminSetVerified, deleteListing } from "@/lib/repo";
import { gel } from "@/lib/valuation";
import { StatusChip, timeAgo } from "@/components/ui";
import { useToast } from "@/components/Providers";

type Tab = "stats" | "users" | "listings" | "offers" | "deals";
const TABS: [Tab, string][] = [["stats", "სტატისტიკა"], ["users", "მომხმარებლები"], ["listings", "განცხადებები"], ["offers", "შეთავაზებები"], ["deals", "გარიგებები"]];

function Admin() {
  const db = useDB();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("stats");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const run = async (p: Promise<{ ok: boolean; error?: string }>, msg: string) => { const r = await p; if (r.ok) toast(msg); else toast((r as { error: string }).error, "err"); };

  const dayAgo = Date.now() - 24 * 3600_000;
  const stats: [string, string | number][] = [
    ["რეგისტრირებული მომხმარებლები", db.users.filter((u) => u.role !== "admin").length],
    ["აქტიური განცხადებები", db.listings.filter((l) => l.status === "active").length],
    ["დღიური ახალი განცხადებები", db.listings.filter((l) => l.createdAt > dayAgo).length],
    ["გაკეთებული შეთავაზებები", db.offers.length],
    ["დასრულებული გაყიდვები", db.deals.length],
    ["პლატფორმის შემოსავალი (დემო)", gel(db.deals.reduce((a, d) => a + d.commission, 0))],
    ["საეჭვო განცხადებები", db.listings.filter((l) => l.reports > 0 && l.status !== "removed").length],
    ["დაუდასტურებელი მყიდველები", db.users.filter((u) => u.role === "buyer" && !u.verified).length],
  ];
  const label = (id: string) => { const u = db.users.find((x) => x.id === id); return u ? `${u.businessName ?? "User"} #${u.publicId}` : id; };
  const listings = db.listings.filter((l) => !onlyFlagged || l.reports > 0).sort((a, b) => b.reports - a.reports || b.createdAt - a.createdAt);

  return (
    <div className="container-x py-10">
      <div className="flex items-end justify-between"><h1 className="text-3xl font-bold tracking-tight">ადმინისტრატორის პანელი</h1><Link href="/demo" className="text-sm text-ink-soft hover:underline">დემო ანგარიშები</Link></div>
      <div className="mt-6 flex gap-1 overflow-auto rounded-full bg-black/5 p-1 text-sm font-semibold">
        {TABS.map(([k, t]) => <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-full px-4 py-2 transition ${tab === k ? "bg-white shadow-soft" : "text-ink-soft"}`}>{t}</button>)}
      </div>

      <div className="mt-6">
        {tab === "stats" && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map(([k, v]) => <div key={k} className="card p-5"><div className="text-sm text-ink-soft">{k}</div><div className="mt-1 text-2xl font-bold">{v}</div></div>)}
            <p className="col-span-full text-xs text-ink-mute">შემოსავალი = 3% საკომისიო დასრულებულ გარიგებებზე. რეალური გადახდები ჯერ არ არის ჩართული.</p>
          </div>
        )}

        {tab === "users" && (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-xs uppercase text-ink-soft"><tr><th className="p-4">მომხმარებელი</th><th>როლი</th><th>რეიტინგი</th><th>გარიგებები</th><th>სტატუსი</th><th className="pr-4 text-right">მოქმედება</th></tr></thead>
              <tbody>{db.users.map((u) => (
                <tr key={u.id} className="border-t border-black/5">
                  <td className="p-4"><div className="font-semibold">{u.businessName ?? u.name} <span className="font-normal text-ink-mute">#{u.publicId}</span></div><div className="text-xs text-ink-soft">{u.email} · {u.phone}</div></td>
                  <td>{u.role === "admin" ? "ადმინი" : u.role === "buyer" ? buyerTypeLabel(u.buyerType) : "გამყიდველი"}</td>
                  <td>{u.ratingCount ? `${u.rating.toFixed(1)} (${u.ratingCount})` : "—"}</td>
                  <td>{u.deals}</td>
                  <td className="space-x-1">{u.blocked && <span className="chip chip-red">დაბლოკილი</span>}{u.role === "buyer" && (u.verified ? <span className="chip chip-green">დადასტურებული</span> : <span className="chip chip-amber">მოლოდინში</span>)}</td>
                  <td className="space-x-2 pr-4 text-right">
                    {u.role === "buyer" && <button className="btn btn-secondary !px-3 !py-1.5 !text-xs" onClick={() => run(adminSetVerified(u.id, !u.verified), u.verified ? "დადასტურება მოიხსნა" : "მყიდველი დადასტურებულია")}>{u.verified ? "მოხსნა ✓" : "გადამოწმება ✓"}</button>}
                    {u.role !== "admin" && <button className={`btn !px-3 !py-1.5 !text-xs ${u.blocked ? "btn-secondary" : "btn-danger"}`} onClick={() => run(adminSetBlocked(u.id, !u.blocked), u.blocked ? "განბლოკილია" : "დაბლოკილია")}>{u.blocked ? "განბლოკვა" : "დაბლოკვა"}</button>}
                  </td>
                </tr>))}</tbody>
            </table>
          </div>
        )}

        {tab === "listings" && (
          <>
            <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} /> მხოლოდ საეჭვო (საჩივრებით)</label>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-left text-xs uppercase text-ink-soft"><tr><th className="p-4">განცხადება</th><th>ავტორი</th><th>ფასი</th><th>სტატუსი</th><th>საჩივარი</th><th className="pr-4 text-right">მოქმედება</th></tr></thead>
                <tbody>{listings.map((l) => (
                  <tr key={l.id} className="border-t border-black/5">
                    <td className="p-4"><Link href={`/listing/${l.id}`} className="font-semibold hover:underline">{modelName(l.model)} · {l.storage}GB</Link><div className="text-xs text-ink-soft">{l.city} · {timeAgo(l.createdAt)}{l.imei ? ` · IMEI ${l.imei}` : ""}</div></td>
                    <td>{label(l.sellerId)}</td><td>{gel(l.askPrice)}</td><td><StatusChip s={l.status} /></td>
                    <td>{l.reports > 0 ? <span className="chip chip-red">⚠️ {l.reports}</span> : "—"}</td>
                    <td className="pr-4 text-right">{l.status !== "removed" && <button className="btn btn-danger !px-3 !py-1.5 !text-xs" onClick={() => confirm("წაიშალოს განცხადება?") && run(deleteListing(l.id), "განცხადება წაიშალა")}>წაშლა</button>}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          </>
        )}

        {tab === "offers" && (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead className="text-left text-xs uppercase text-ink-soft"><tr><th className="p-4">შეთავაზება</th><th>მყიდველი</th><th>თანხა</th><th>სტატუსი</th><th className="pr-4 text-right">მოქმედება</th></tr></thead>
              <tbody>{db.offers.map((o) => { const l = db.listings.find((x) => x.id === o.listingId); return (
                <tr key={o.id} className="border-t border-black/5">
                  <td className="p-4">{l ? modelName(l.model) : "—"} <span className="text-xs text-ink-soft">· {timeAgo(o.createdAt)}</span></td>
                  <td>{label(o.buyerId)}</td><td className="font-semibold">{gel(o.amount)}</td><td><span className="chip">{o.status}</span></td>
                  <td className="pr-4 text-right">{o.status === "pending" && <button className="btn btn-danger !px-3 !py-1.5 !text-xs" onClick={() => run(adminCancelOffer(o.id), "შეთავაზება გაუქმდა")}>გაუქმება</button>}</td>
                </tr>); })}</tbody>
            </table>
          </div>
        )}

        {tab === "deals" && (db.deals.length === 0 ? <div className="card p-10 text-center text-ink-soft">დასრულებული გარიგებები ჯერ არ არის. დემო: შედი გამყიდველით, მიიღე შეთავაზება და დააფიქსირე გარიგება.</div> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase text-ink-soft"><tr><th className="p-4">მოდელი</th><th>გამყიდველი</th><th>მყიდველი</th><th>თანხა</th><th>საკომისიო</th><th>თარიღი</th></tr></thead>
              <tbody>{db.deals.map((d) => { const l = db.listings.find((x) => x.id === d.listingId); return (
                <tr key={d.id} className="border-t border-black/5"><td className="p-4">{l ? modelName(l.model) : "—"}</td><td>{label(d.sellerId)}</td><td>{label(d.buyerId)}</td><td className="font-semibold">{gel(d.amount)}</td><td>{gel(d.commission)}</td><td>{timeAgo(d.createdAt)}</td></tr>); })}</tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminPage() { return <RequireAuth roles={["admin"]}>{() => <Admin />}</RequireAuth>; }
