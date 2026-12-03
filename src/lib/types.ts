export type Role = "user" | "buyer" | "admin";
export type BuyerType = "dealer" | "pawnshop" | "shop" | "private" | "technician";
export type Condition = "sealed" | "ideal" | "very_good" | "average" | "damaged";
export type SaleMode = "quick" | "max";
export type ListingStatus = "active" | "pending" | "sold" | "removed";
export type OfferStatus = "pending" | "accepted" | "rejected" | "withdrawn" | "cancelled";

export interface User {
  id: string;
  /** საჯარო ანონიმური ნომერი: "User #1048" */
  publicId: number;
  name: string;
  email: string;
  phone: string;
  /** DEMO ONLY: რეალურ რეჟიმში პაროლს მართავს Supabase Auth */
  password: string;
  role: Role;
  buyerType?: BuyerType;
  businessName?: string;
  verified: boolean;
  phoneVerified: boolean;
  blocked: boolean;
  rating: number;
  ratingCount: number;
  deals: number;
  watchModels: string[];
  createdAt: number;
}

export interface Listing {
  id: string;
  sellerId: string;
  model: string; // catalog model id
  storage: number; // GB
  color: string;
  battery: number; // %
  condition: Condition;
  faceId: boolean;
  screenOriginal: boolean;
  batteryOriginal: boolean;
  opened: boolean;
  damage: string;
  allWorks: boolean;
  box: boolean;
  charger: boolean;
  cable: boolean;
  warranty: boolean;
  icloudClear: boolean;
  imei?: string;
  photos: string[]; // data URLs (demo) / storage URLs (supabase)
  askPrice: number;
  mode: SaleMode;
  city: string;
  description: string;
  status: ListingStatus;
  boosted: boolean;
  reports: number;
  acceptedOfferId?: string;
  /** შეთავაზებების მიღების ვადა; გამყიდველს შეუძლია გააგრძელოს */
  offersUntil: number;
  /** დამადასტურებელი ფოტოები: Settings → About, Battery Health, ფურცელზე კოდი ტელეფონთან ერთად */
  proof: { about?: string; battery?: string; note?: string };
  createdAt: number;
}

export interface Offer {
  id: string;
  listingId: string;
  buyerId: string;
  amount: number;
  message?: string;
  status: OfferStatus;
  createdAt: number;
}

export interface Thread {
  id: string;
  listingId: string;
  sellerId: string;
  buyerId: string;
  consentSeller: boolean;
  consentBuyer: boolean;
  createdAt: number;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string; // user id or "system"
  text: string;
  createdAt: number;
}

export interface Deal {
  id: string;
  listingId: string;
  sellerId: string;
  buyerId: string;
  amount: number;
  commission: number;
  createdAt: number;
}

export interface Notice {
  id: string;
  userId: string;
  text: string;
  href: string;
  read: boolean;
  createdAt: number;
}

export interface DB {
  users: User[];
  listings: Listing[];
  offers: Offer[];
  threads: Thread[];
  messages: Message[];
  deals: Deal[];
  notices: Notice[];
  sessionUserId: string | null;
  nextPublicId: number;
}
