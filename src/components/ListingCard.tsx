"use client";
import Link from "@/shims/link";
import type { DB, Listing } from "@/lib/types";
import { conditionLabel, modelName, STORAGE_LABEL } from "@/lib/catalog";
import { gel } from "@/lib/valuation";
import { PhoneArt } from "./PhoneArt";
import { StatusChip, timeAgo } from "./ui";

export function offersOf(db: DB, listingId: string) {
  return db.offers.filter((o) => o.listingId === listingId && (o.status === "pending" || o.status === "accepted"));
}

export function ListingCard({ l, db }: { l: Listing; db: DB }) {
  const offers = offersOf(db, l.id);
  const best = offers.length ? Math.max(...offers.map((o) => o.amount)) : null;
  const seller = db.users.find((u) => u.id === l.sellerId);
  return (
    <Link href={`/listing/${l.id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-gradient-to-b from-[#f7f7f9] to-[#ececf0]">
        {l.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.photos[0]} alt={modelName(l.model)} className="h-full w-full object-cover" />
        ) : (
          <PhoneArt model={l.model} color={l.color} className="h-4/5 transition duration-500 group-hover:scale-105" />
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {l.mode === "quick" && <span className="chip chip-amber">⚡ სწრაფი</span>}
          {l.boosted && <span className="chip chip-green">★ პრიორიტეტი</span>}
          {l.proof?.about && l.proof?.battery && <span className="chip chip-green">✓ დოკუმენტირებული</span>}
          {l.status !== "active" && <StatusChip s={l.status} />}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{modelName(l.model)}</h3>
          <div className="whitespace-nowrap text-right text-lg font-bold">{gel(l.askPrice)}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="chip">{STORAGE_LABEL(l.storage)}</span>
          <span className="chip">🔋 {l.battery}%</span>
          <span className="chip">{conditionLabel(l.condition)}</span>
        </div>
        <div className="mt-auto flex items-center justify-between pt-2 text-xs text-ink-soft">
          <span>{l.city} · {timeAgo(l.createdAt)}</span>
          <span>User #{seller?.publicId}</span>
        </div>
        {best !== null && (
          <div className="rounded-2xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
            საუკეთესო შეთავაზება: <b>{gel(best)}</b> · {offers.length} შეთ.
          </div>
        )}
      </div>
    </Link>
  );
}
