"use client";
import { COMMISSION_RATE, modelName } from "./catalog";
import { getDB, mutate } from "./store";
import type { BuyerType, DB, Listing, Role } from "./types";

/**
 * ყველა ჩაწერის ოპერაცია ერთ ადგილას (async ინტერფეისი — Supabase-ზე გადასვლისას
 * ამ ფუნქციების შიგთავსი იცვლება RPC/insert/update გამოძახებებით, UI არ იცვლება).
 * ავტორიზაცია/უფლებები აქ მოწმდება; რეალურ რეჟიმში ამას ასრულებს RLS (იხ. supabase/schema.sql).
 */
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
const fail = (error: string): Result<never> => ({ ok: false, error });

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
const me = (db: DB) => db.users.find((u) => u.id === db.sessionUserId && !u.blocked) ?? null;

function notify(db: DB, userId: string, text: string, href: string) {
  db.notices.unshift({ id: uid("n"), userId, text, href, read: false, createdAt: Date.now() });
}

// ───────────── Auth ─────────────
export interface RegisterInput {
  name: string; email: string; phone: string; password: string; role: Role;
  buyerType?: BuyerType; businessName?: string;
}

export async function register(i: RegisterInput): Promise<Result<string>> {
  const email = i.email.trim().toLowerCase();
  if (!i.name.trim()) return fail("მიუთითე სახელი");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("ელფოსტა არასწორია");
  if (!/^\+?[0-9\s-]{9,15}$/.test(i.phone.trim())) return fail("ტელეფონის ნომერი არასწორია");
  if (i.password.length < 8) return fail("პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს");
  if (getDB().users.some((u) => u.email === email)) return fail("ამ ელფოსტით ანგარიში უკვე არსებობს");
  return mutate((db) => {
    const id = uid("u");
    db.users.push({
      id, publicId: db.nextPublicId++, name: i.name.trim(), email, phone: i.phone.trim(), password: i.password,
      role: i.role === "admin" ? "user" : i.role, buyerType: i.buyerType, businessName: i.businessName?.trim() || undefined,
      verified: false, phoneVerified: true, blocked: false, rating: 0, ratingCount: 0, deals: 0, watchModels: [], createdAt: Date.now(),
    });
    db.sessionUserId = id;
    return ok(id);
  });
}

export async function login(email: string, password: string): Promise<Result<string>> {
  const u = getDB().users.find((x) => x.email === email.trim().toLowerCase());
  if (!u || u.password !== password) return fail("ელფოსტა ან პაროლი არასწორია");
  if (u.blocked) return fail("ანგარიში დაბლოკილია ადმინისტრატორის მიერ");
  mutate((db) => { db.sessionUserId = u.id; });
  return ok(u.id);
}

export async function logout() { mutate((db) => { db.sessionUserId = null; }); }

// ───────────── Listings ─────────────
export type ListingInput = Omit<Listing, "id" | "sellerId" | "status" | "boosted" | "reports" | "createdAt" | "acceptedOfferId" | "offersUntil">;

export async function createListing(input: ListingInput): Promise<Result<string>> {
  return mutate((db) => {
    const user = me(db);
    if (!user) return fail("ჯერ შედი ანგარიშში");
    if (!input.icloudClear) return fail("დაადასტურე, რომ iCloud/Find My გამორთულია");
    if (!(input.askPrice > 0)) return fail("მიუთითე სასურველი ფასი");
    const id = uid("l");
    const nowTs = Date.now();
    db.listings.unshift({ ...input, id, sellerId: user.id, status: "active", boosted: false, reports: 0, createdAt: nowTs, offersUntil: nowTs + (input.mode === "quick" ? 48 : 168) * 3600_000 });
    // მყიდველებს, რომლებიც ამ მოდელს აკვირდებიან, ვუგზავნით შეტყობინებას
    db.users.filter((b) => b.role === "buyer" && !b.blocked && b.watchModels.includes(input.model)).forEach((b) =>
      notify(db, b.id, `ახალი განცხადება: ${modelName(input.model)} ${input.storage}GB`, `/listing/${id}`));
    return ok(id);
  });
}

export async function deleteListing(listingId: string): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const l = db.listings.find((x) => x.id === listingId);
    if (!user || !l) return fail("ვერ მოიძებნა");
    if (l.sellerId !== user.id && user.role !== "admin") return fail("არ გაქვს უფლება");
    l.status = "removed";
    db.offers.filter((o) => o.listingId === l.id && o.status === "pending").forEach((o) => {
      o.status = "cancelled"; notify(db, o.buyerId, `განცხადება ამოღებულია: ${modelName(l.model)}`, `/buyer`);
    });
    return ok(undefined);
  });
}

export async function reportListing(listingId: string): Promise<Result> {
  return mutate((db) => {
    const l = db.listings.find((x) => x.id === listingId); if (!l) return fail("ვერ მოიძებნა");
    l.reports += 1;
    db.users.filter((u) => u.role === "admin").forEach((a) => notify(db, a.id, `საეჭვო განცხადება (${l.reports} საჩივარი): ${modelName(l.model)}`, `/admin`));
    return ok(undefined);
  });
}

export async function extendListing(listingId: string): Promise<Result> {
  return mutate((db) => {
    const l = db.listings.find((x) => x.id === listingId); const user = me(db);
    if (!l || !user || l.sellerId !== user.id || l.status !== "active") return fail("არ გაქვს უფლება");
    l.offersUntil = Math.max(Date.now(), l.offersUntil) + 168 * 3600_000; return ok(undefined);
  });
}

export async function setBoost(listingId: string, boosted: boolean): Promise<Result> {
  return mutate((db) => {
    const l = db.listings.find((x) => x.id === listingId); const user = me(db);
    if (!l || !user || (l.sellerId !== user.id && user.role !== "admin")) return fail("არ გაქვს უფლება");
    l.boosted = boosted; return ok(undefined); // მომავალში: ფასიანი პრიორიტეტული განცხადება
  });
}

// ───────────── Offers ─────────────
export async function makeOffer(listingId: string, amount: number, message?: string): Promise<Result<string>> {
  return mutate((db) => {
    const user = me(db); const l = db.listings.find((x) => x.id === listingId);
    if (!user) return fail("შეთავაზებისთვის შედი ანგარიშში");
    if (!l || l.status !== "active") return fail("განცხადება აღარ არის აქტიური");
    if (l.sellerId === user.id) return fail("საკუთარ განცხადებაზე შეთავაზებას ვერ გააკეთებ");
    if (Date.now() > l.offersUntil) return fail("შეთავაზებების ვადა ამოიწურა. გამყიდველს შეუძლია გააგრძელოს");
    if (!(amount > 0) || amount > 100000) return fail("მიუთითე სწორი თანხა");
    const existing = db.offers.find((o) => o.listingId === listingId && o.buyerId === user.id && o.status === "pending");
    if (existing) { existing.amount = amount; existing.message = message || existing.message; existing.createdAt = Date.now(); }
    else db.offers.unshift({ id: uid("o"), listingId, buyerId: user.id, amount, message: message?.trim() || undefined, status: "pending", createdAt: Date.now() });
    notify(db, l.sellerId, `ახალი შეთავაზება: ${amount} ₾ — ${modelName(l.model)}`, `/account`);
    return ok(existing?.id ?? db.offers[0].id);
  });
}

export async function withdrawOffer(offerId: string): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const o = db.offers.find((x) => x.id === offerId);
    if (!o || !user || o.buyerId !== user.id) return fail("არ გაქვს უფლება");
    if (o.status !== "pending") return fail("შეთავაზება აღარ არის აქტიური");
    o.status = "withdrawn"; return ok(undefined);
  });
}

export async function acceptOffer(offerId: string): Promise<Result<string>> {
  return mutate((db) => {
    const user = me(db); const o = db.offers.find((x) => x.id === offerId);
    const l = o && db.listings.find((x) => x.id === o.listingId);
    if (!user || !o || !l || l.sellerId !== user.id) return fail("არ გაქვს უფლება");
    if (o.status !== "pending" || l.status !== "active") return fail("შეთავაზება აღარ არის აქტიური");
    o.status = "accepted"; l.status = "pending"; l.acceptedOfferId = o.id;
    db.offers.filter((x) => x.listingId === l.id && x.id !== o.id && x.status === "pending").forEach((x) => {
      x.status = "rejected"; notify(db, x.buyerId, `შეთავაზება ვერ მოიგო: ${modelName(l.model)}`, `/buyer`);
    });
    let t = db.threads.find((x) => x.listingId === l.id && x.buyerId === o.buyerId);
    if (!t) {
      t = { id: uid("t"), listingId: l.id, sellerId: l.sellerId, buyerId: o.buyerId, consentSeller: false, consentBuyer: false, createdAt: Date.now() };
      db.threads.push(t);
    }
    db.messages.push({ id: uid("m"), threadId: t.id, senderId: "system", createdAt: Date.now(),
      text: `შეთავაზება ${o.amount} ₾ მიღებულია. შეხვედრამდე ყოველთვის შეამოწმეთ IMEI და Find My/iCloud სტატუსი.` });
    notify(db, o.buyerId, `შენი შეთავაზება მიღებულია: ${o.amount} ₾ — ${modelName(l.model)}`, `/messages?t=${t.id}`);
    return ok(t.id);
  });
}

export async function rejectOffer(offerId: string): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const o = db.offers.find((x) => x.id === offerId);
    const l = o && db.listings.find((x) => x.id === o.listingId);
    if (!user || !o || !l || l.sellerId !== user.id) return fail("არ გაქვს უფლება");
    if (o.status !== "pending") return fail("შეთავაზება აღარ არის აქტიური");
    o.status = "rejected";
    notify(db, o.buyerId, `შეთავაზება უარყოფილია: ${modelName(l.model)}`, `/buyer`);
    return ok(undefined);
  });
}

/** გარიგების გაუქმება მიღების შემდეგ: განცხადება ისევ აქტიური ხდება */
export async function cancelAccepted(listingId: string): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const l = db.listings.find((x) => x.id === listingId);
    if (!user || !l || l.sellerId !== user.id || l.status !== "pending") return fail("არ გაქვს უფლება");
    const o = db.offers.find((x) => x.id === l.acceptedOfferId);
    if (o) { o.status = "cancelled"; notify(db, o.buyerId, `გარიგება გაუქმდა: ${modelName(l.model)}`, `/buyer`); }
    l.status = "active"; l.acceptedOfferId = undefined; return ok(undefined);
  });
}

export async function completeDeal(listingId: string, ratingForBuyer: number): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const l = db.listings.find((x) => x.id === listingId);
    const o = l && db.offers.find((x) => x.id === l.acceptedOfferId);
    if (!user || !l || !o || l.sellerId !== user.id || l.status !== "pending") return fail("არ გაქვს უფლება");
    const buyer = db.users.find((u) => u.id === o.buyerId);
    const seller = db.users.find((u) => u.id === l.sellerId);
    l.status = "sold";
    db.deals.unshift({ id: uid("d"), listingId: l.id, sellerId: l.sellerId, buyerId: o.buyerId, amount: o.amount,
      commission: Math.round(o.amount * COMMISSION_RATE), createdAt: Date.now() });
    if (buyer) {
      buyer.rating = (buyer.rating * buyer.ratingCount + ratingForBuyer) / (buyer.ratingCount + 1);
      buyer.ratingCount += 1; buyer.deals += 1;
    }
    if (seller) seller.deals += 1;
    notify(db, o.buyerId, `გარიგება დასრულდა: ${modelName(l.model)}`, `/buyer`);
    return ok(undefined);
  });
}

// ───────────── Chat ─────────────
export async function openThread(listingId: string): Promise<Result<string>> {
  return mutate((db) => {
    const user = me(db); const l = db.listings.find((x) => x.id === listingId);
    if (!user) return fail("ჩატისთვის შედი ანგარიშში");
    if (!l) return fail("ვერ მოიძებნა");
    if (l.sellerId === user.id) return fail("საკუთარ თავს ვერ მისწერ");
    let t = db.threads.find((x) => x.listingId === listingId && x.buyerId === user.id);
    if (!t) {
      t = { id: uid("t"), listingId, sellerId: l.sellerId, buyerId: user.id, consentSeller: false, consentBuyer: false, createdAt: Date.now() };
      db.threads.push(t);
      db.messages.push({ id: uid("m"), threadId: t.id, senderId: "system", createdAt: Date.now(),
        text: "ჩატი ანონიმურია. პირადი ნომერი/ელფოსტა გამოჩნდება მხოლოდ ორივე მხარის თანხმობით. არასოდეს გადარიცხოთ ავანსი შეხვედრამდე." });
    }
    return ok(t.id);
  });
}

export async function sendMessage(threadId: string, text: string): Promise<Result> {
  const clean = text.trim();
  if (!clean) return fail("შეტყობინება ცარიელია");
  return mutate((db) => {
    const user = me(db); const t = db.threads.find((x) => x.id === threadId);
    if (!user || !t || (t.sellerId !== user.id && t.buyerId !== user.id)) return fail("არ გაქვს უფლება");
    db.messages.push({ id: uid("m"), threadId, senderId: user.id, text: clean.slice(0, 1000), createdAt: Date.now() });
    const other = t.sellerId === user.id ? t.buyerId : t.sellerId;
    notify(db, other, "ახალი შეტყობინება ჩატში", `/messages?t=${t.id}`);
    return ok(undefined);
  });
}

export async function setContactConsent(threadId: string, value: boolean): Promise<Result> {
  return mutate((db) => {
    const user = me(db); const t = db.threads.find((x) => x.id === threadId);
    if (!user || !t || (t.sellerId !== user.id && t.buyerId !== user.id)) return fail("არ გაქვს უფლება");
    if (t.sellerId === user.id) t.consentSeller = value; else t.consentBuyer = value;
    const both = t.consentSeller && t.consentBuyer;
    db.messages.push({ id: uid("m"), threadId, senderId: "system", createdAt: Date.now(),
      text: both ? "ორივე მხარე დათანხმდა — საკონტაქტო ინფორმაცია გახსნილია." : value ? "ერთი მხარე თანახმაა საკონტაქტო ინფორმაციის გაზიარებაზე. ველოდებით მეორეს." : "საკონტაქტო ინფორმაციის გაზიარება გაუქმდა." });
    return ok(undefined);
  });
}

// ───────────── Buyer ─────────────
export async function toggleWatch(modelId: string): Promise<Result<boolean>> {
  return mutate((db) => {
    const user = me(db); if (!user) return fail("შედი ანგარიშში");
    const has = user.watchModels.includes(modelId);
    user.watchModels = has ? user.watchModels.filter((x) => x !== modelId) : [...user.watchModels, modelId];
    return ok(!has);
  });
}

export async function markNoticesRead() {
  mutate((db) => { const u = me(db); if (u) db.notices.filter((n) => n.userId === u.id).forEach((n) => (n.read = true)); });
}

// ───────────── Admin ─────────────
function adminOnly(db: DB) { const u = me(db); return u?.role === "admin" ? u : null; }

export async function adminSetBlocked(userId: string, blocked: boolean): Promise<Result> {
  return mutate((db) => {
    if (!adminOnly(db)) return fail("მხოლოდ ადმინისტრატორისთვის");
    const t = db.users.find((u) => u.id === userId); if (!t || t.role === "admin") return fail("ვერ მოიძებნა");
    t.blocked = blocked;
    if (blocked) db.listings.filter((l) => l.sellerId === userId && l.status === "active").forEach((l) => (l.status = "removed"));
    return ok(undefined);
  });
}

export async function adminSetVerified(userId: string, verified: boolean): Promise<Result> {
  return mutate((db) => {
    if (!adminOnly(db)) return fail("მხოლოდ ადმინისტრატორისთვის");
    const t = db.users.find((u) => u.id === userId); if (!t) return fail("ვერ მოიძებნა");
    t.verified = verified; return ok(undefined);
  });
}

export async function adminCancelOffer(offerId: string): Promise<Result> {
  return mutate((db) => {
    if (!adminOnly(db)) return fail("მხოლოდ ადმინისტრატორისთვის");
    const o = db.offers.find((x) => x.id === offerId); if (!o) return fail("ვერ მოიძებნა");
    o.status = "cancelled"; return ok(undefined);
  });
}
