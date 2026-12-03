"use client";
import type { Listing, User } from "@/lib/types";
import { buyerTypeLabel } from "@/lib/catalog";

export const timeAgo = (ts: number) => {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return "ახლახან";
  const m = Math.floor(s / 60); if (m < 60) return `${m} წთ წინ`;
  const h = Math.floor(m / 60); if (h < 24) return `${h} სთ წინ`;
  const d = Math.floor(h / 24); return `${d} დღის წინ`;
};

/** საჯარო სახელი: გამყიდველი ყოველთვის ანონიმურია; მყიდველი — ბიზნესის სახელი ან User # */
export const publicName = (u?: User) => {
  if (!u) return "—";
  if (u.role === "buyer" && u.businessName) return u.businessName;
  return `User #${u.publicId}`;
};

export const Stars = ({ rating, count }: { rating: number; count: number }) => (
  <span className="inline-flex items-center gap-1 text-sm">
    <span className="text-amber-500">★</span>
    <b>{count ? rating.toFixed(1) : "—"}</b>
    <span className="text-ink-soft">({count})</span>
  </span>
);

export const VerifiedBadge = () => <span className="chip chip-green">✓ დადასტურებული</span>;

export const BuyerBadge = ({ u }: { u: User }) => (
  <span className="inline-flex flex-wrap items-center gap-2">
    <b>{publicName(u)}</b>
    {u.buyerType && <span className="chip">{buyerTypeLabel(u.buyerType)}</span>}
    {u.verified && <VerifiedBadge />}
  </span>
);

export const StatusChip = ({ s }: { s: Listing["status"] }) => {
  const map = { active: ["აქტიური", "chip-green"], pending: ["გარიგება მიმდინარეობს", "chip-amber"], sold: ["გაყიდულია", ""], removed: ["ამოღებულია", "chip-red"] } as const;
  return <span className={`chip ${map[s][1]}`}>{map[s][0]}</span>;
};

export const Empty = ({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) => (
  <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
    <div className="text-4xl">📭</div>
    <h3 className="text-lg font-semibold">{title}</h3>
    {hint && <p className="max-w-sm text-sm text-ink-soft">{hint}</p>}
    {children && <div className="mt-3">{children}</div>}
  </div>
);

export const Skeleton = () => (
  <div className="container-x py-16"><div className="h-8 w-56 animate-pulse rounded-xl bg-black/5" /><div className="mt-6 grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-56 animate-pulse rounded-3xl bg-black/5" />)}</div></div>
);
