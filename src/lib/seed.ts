import type { DB, Listing, Offer, User } from "./types";
import { CITIES, modelById } from "./catalog";

export const emptyDB = (): DB => ({
  users: [], listings: [], offers: [], threads: [], messages: [], deals: [], notices: [],
  sessionUserId: null, nextPublicId: 1100,
});

const H = 3600_000;

/** ⚠️ ყველა მონაცემი — დემონსტრაციული / სატესტო */
export function seedDB(): DB {
  const now = Date.now();
  const u = (id: string, publicId: number, name: string, email: string, extra: Partial<User> = {}): User => ({
    id, publicId, name, email, phone: "5" + String(70000000 + publicId * 13).slice(0, 8), password: "demo1234",
    role: "user", verified: false, phoneVerified: true, blocked: false, rating: 0, ratingCount: 0, deals: 0, watchModels: [],
    createdAt: now - 40 * 24 * H, ...extra,
  });

  const users: User[] = [
    u("u-admin", 1, "ადმინისტრატორი", "admin@demo.ge", { role: "admin", verified: true, password: "admin1234" }),
    u("u-seller", 1048, "ნიკა ბერიძე", "seller@demo.ge", { rating: 4.9, ratingCount: 6, deals: 6 }),
    u("u-s2", 1051, "მარიამ კ.", "mariam@demo.ge"),
    u("u-s3", 1062, "გიორგი ა.", "giorgi@demo.ge"),
    u("u-s4", 1077, "ლევან ჩ.", "levan@demo.ge"),
    u("u-s5", 1083, "ანა თ.", "ana@demo.ge"),
    u("u-bA", 2001, "ირაკლი მ.", "buyer@demo.ge", {
      role: "buyer", buyerType: "private", rating: 4.5, ratingCount: 4, deals: 4, verified: false,
      watchModels: ["16pm", "15p"],
    }),
    u("u-bB", 2002, "ტელეფონების მაღაზია", "shop@demo.ge", {
      role: "buyer", buyerType: "shop", businessName: "MobiCenter Tbilisi", rating: 4.8, ratingCount: 41, deals: 52, verified: true,
      watchModels: ["16pm", "16p", "15pm"],
    }),
    u("u-bC", 2003, "ლომბარდი", "pawn@demo.ge", {
      role: "buyer", buyerType: "pawnshop", businessName: "ლომბარდი „ოქრო-ბანკი“", rating: 4.6, ratingCount: 27, deals: 33, verified: true,
      watchModels: ["16pm", "14pm"],
    }),
    u("u-bD", 2004, "iPhone მოვაჭრე", "dealer@demo.ge", {
      role: "buyer", buyerType: "dealer", businessName: "iDealer Georgia", rating: 4.9, ratingCount: 88, deals: 120, verified: true,
      watchModels: ["16pm", "17p", "15p"],
    }),
    u("u-bE", 2005, "ტექნიკოსი", "tech@demo.ge", {
      role: "buyer", buyerType: "technician", businessName: "FixLab", rating: 4.4, ratingCount: 12, deals: 15, verified: false,
    }),
  ];

  const L = (
    id: string, sellerId: string, model: string, storage: number, color: string, battery: number,
    condition: Listing["condition"], askPrice: number, city: string, hoursAgo: number, extra: Partial<Listing> = {},
  ): Listing => ({
    id, sellerId, model, storage, color, battery, condition,
    faceId: true, screenOriginal: true, batteryOriginal: true, opened: false, damage: "", allWorks: true,
    box: true, charger: false, cable: true, warranty: false, icloudClear: true,
    photos: [], askPrice, mode: "max", city,
    description: "პირადი ტელეფონია, მოვუფრთხილდი. გადაწყვეტილი მაქვს გაყიდვა ახალი მოდელის გამო.",
    status: "active", boosted: false, reports: 0, createdAt: now - hoursAgo * H, proof: {}, offersUntil: 0, ...extra,
  });

  const listings: Listing[] = [
    L("l1", "u-seller", "16pm", 256, "ბუნებრივი ტიტანი", 90, "ideal", 2800, "თბილისი", 5, { mode: "quick", box: true, charger: true, warranty: true, boosted: true, description: "ჩუქების გამო აღარ მჭირდება — ახალი ვიყიდე. ყუთი და დამტენი თან მოყვება." }),
    L("l2", "u-s2", "15p", 256, "ლურჯი ტიტანი", 88, "very_good", 2050, "ბათუმი", 20, { mode: "quick" }),
    L("l3", "u-s3", "14pm", 128, "შავი", 85, "very_good", 1600, "თბილისი", 30),
    L("l4", "u-s4", "13", 128, "ვარდისფერი", 82, "average", 780, "ქუთაისი", 52, { screenOriginal: false, description: "ეკრანი შეცვლილია (მაღალი ხარისხის), დანარჩენი ორიგინალია." }),
    L("l5", "u-s5", "17p", 256, "უდაბნოს ტიტანი", 100, "sealed", 3500, "თბილისი", 3, { box: true, charger: true, warranty: true, opened: false, description: "საჩუქრად მივიღე, გაუხსნელია, გარანტიით." }),
    L("l6", "u-s2", "12", 64, "თეთრი", 79, "average", 520, "რუსთავი", 80, { mode: "quick" }),
    L("l7", "u-s3", "16", 128, "მწვანე", 94, "ideal", 1850, "თბილისი", 9),
    L("l8", "u-s4", "11", 64, "შავი", 74, "damaged", 280, "გორი", 120, { damage: "უკანა მინა გატეხილია", allWorks: true }),
    L("l9", "u-s5", "15pm", 512, "შავი ტიტანი", 91, "ideal", 2650, "ბათუმი", 15),
    L("l10", "u-seller", "13p", 256, "ოქროსფერი", 87, "very_good", 1200, "თბილისი", 200, { status: "sold" }),
    L("l11", "u-s3", "17", 256, "ლურჯი", 100, "sealed", 2550, "ზუგდიდი", 40, { mode: "quick" }),
    L("l12", "u-s2", "14", 256, "წითელი", 88, "very_good", 1250, "თელავი", 66),
  ];

  listings.forEach((l) => { const end = l.createdAt + (l.mode === "quick" ? 48 : 168) * H; l.offersUntil = end > now ? end : now + 6 * H; });

  const O = (id: string, listingId: string, buyerId: string, amount: number, hoursAgo: number, message?: string): Offer => ({
    id, listingId, buyerId, amount, message, status: "pending", createdAt: now - hoursAgo * H,
  });
  const offers: Offer[] = [
    O("o1", "l1", "u-bA", 2500, 4, "მზად ვარ დღესვე შევხვდე."),
    O("o2", "l1", "u-bB", 2650, 3, "გადახდა ნაღდით ან გადარიცხვით, ადგილზე შემოწმების შემდეგ."),
    O("o3", "l1", "u-bD", 2700, 1),
    O("o4", "l2", "u-bC", 1900, 10),
    O("o5", "l2", "u-bB", 1950, 6),
    O("o6", "l3", "u-bD", 1450, 20),
    O("o7", "l5", "u-bB", 3250, 1),
    O("o8", "l9", "u-bC", 2350, 8),
  ];

  const db = emptyDB();
  db.users = users; db.listings = listings; db.offers = offers;
  db.nextPublicId = 1100;
  // sanity: all models exist
  listings.forEach((l) => { if (!modelById(l.model)) throw new Error("bad seed model " + l.model); if (!CITIES.includes(l.city)) throw new Error("bad city"); });
  return db;
}
