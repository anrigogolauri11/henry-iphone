import { CONDITIONS, modelById } from "./catalog";
import type { Condition, DB } from "./types";

export interface Valuation {
  market: number;
  quick: number;
  low: number;
  high: number;
  /** რეალური შეთავაზებები პლატფორმაზე იგივე მოდელისთვის/მეხსიერებისთვის */
  realOffers: { count: number; avg: number | null; max: number | null };
  isDemo: true;
}

const round10 = (n: number) => Math.round(n / 10) * 10;

/**
 * ⚠️ დემონსტრაციული ფორმულა — სატესტო ფასები.
 * ადაპტერი მზადაა რეალურ გარიგებებზე გადასასვლელად: `calibrate()` იღებს დასრულებულ გარიგებებს
 * და შეუძლია მოდელზე კოეფიციენტის ავტომატური გადაანგარიშება.
 */
export function estimate(db: DB | null, modelId: string, storage: number, battery: number, condition: Condition): Valuation | null {
  const model = modelById(modelId);
  if (!model) return null;
  const idx = Math.max(0, model.storages.indexOf(storage));
  const storageFactor = 1 + idx * 0.12;
  const condFactor = CONDITIONS.find((c) => c.id === condition)?.factor ?? 1;
  const b = condition === "sealed" ? 100 : battery;
  const batteryFactor = 1 + (b - 90) * 0.004;
  const market = round10(model.demoBase * storageFactor * condFactor * batteryFactor);

  const offers = (db?.offers ?? []).filter((o) => {
    if (o.status === "withdrawn" || o.status === "cancelled") return false;
    const l = db!.listings.find((x) => x.id === o.listingId);
    return l && l.model === modelId && l.storage === storage;
  });
  const amounts = offers.map((o) => o.amount);

  return {
    market,
    quick: round10(market * 0.9),
    low: round10(market * 0.93),
    high: round10(market * 1.07),
    realOffers: {
      count: amounts.length,
      avg: amounts.length ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length) : null,
      max: amounts.length ? Math.max(...amounts) : null,
    },
    isDemo: true,
  };
}

export const gel = (n: number) => `${Math.round(n).toLocaleString("en-US")} ₾`;
