import type { BuyerType, Condition } from "./types";

export interface Model {
  id: string;
  name: string;
  series: number;
  storages: number[];
  /** ⚠️ დემო საბაზო ფასი (₾) უმცირესი მეხსიერებისთვის, "ძალიან კარგი" მდგომარეობა. სატესტო მონაცემია, არა რეალური საბაზრო ფასი. */
  demoBase: number;
  pro: boolean;
}

const m = (id: string, name: string, series: number, storages: number[], demoBase: number, pro = false): Model => ({
  id, name, series, storages, demoBase, pro,
});

export const MODELS: Model[] = [
  m("11", "iPhone 11", 11, [64, 128, 256], 520),
  m("11p", "iPhone 11 Pro", 11, [64, 256, 512], 720, true),
  m("11pm", "iPhone 11 Pro Max", 11, [64, 256, 512], 820, true),
  m("12m", "iPhone 12 mini", 12, [64, 128, 256], 580),
  m("12", "iPhone 12", 12, [64, 128, 256], 720),
  m("12p", "iPhone 12 Pro", 12, [128, 256, 512], 950, true),
  m("12pm", "iPhone 12 Pro Max", 12, [128, 256, 512], 1100, true),
  m("13m", "iPhone 13 mini", 13, [128, 256, 512], 760),
  m("13", "iPhone 13", 13, [128, 256, 512], 950),
  m("13p", "iPhone 13 Pro", 13, [128, 256, 512, 1024], 1300, true),
  m("13pm", "iPhone 13 Pro Max", 13, [128, 256, 512, 1024], 1450, true),
  m("14", "iPhone 14", 14, [128, 256, 512], 1180),
  m("14pl", "iPhone 14 Plus", 14, [128, 256, 512], 1320),
  m("14p", "iPhone 14 Pro", 14, [128, 256, 512, 1024], 1650, true),
  m("14pm", "iPhone 14 Pro Max", 14, [128, 256, 512, 1024], 1850, true),
  m("15", "iPhone 15", 15, [128, 256, 512], 1500),
  m("15pl", "iPhone 15 Plus", 15, [128, 256, 512], 1650, false),
  m("15p", "iPhone 15 Pro", 15, [128, 256, 512, 1024], 1950, true),
  m("15pm", "iPhone 15 Pro Max", 15, [256, 512, 1024], 2200, true),
  m("16e", "iPhone 16e", 16, [128, 256, 512], 1450),
  m("16", "iPhone 16", 16, [128, 256, 512], 1850),
  m("16pl", "iPhone 16 Plus", 16, [128, 256, 512], 2050),
  m("16p", "iPhone 16 Pro", 16, [128, 256, 512, 1024], 2350, true),
  m("16pm", "iPhone 16 Pro Max", 16, [256, 512, 1024], 2500, true),
  m("17", "iPhone 17", 17, [256, 512], 2500),
  m("17a", "iPhone Air", 17, [256, 512, 1024], 2800),
  m("17p", "iPhone 17 Pro", 17, [256, 512, 1024, 2048], 3300, true),
  m("17pm", "iPhone 17 Pro Max", 17, [256, 512, 1024, 2048], 3600, true),
];

export const modelById = (id: string) => MODELS.find((x) => x.id === id);
export const modelName = (id: string) => modelById(id)?.name ?? id;

export const STORAGE_LABEL = (gb: number) => (gb >= 1024 ? `${gb / 1024}TB` : `${gb}GB`);

export const COLORS_STANDARD = [
  { name: "შავი", hex: "#1d1d1f" },
  { name: "თეთრი", hex: "#f2f2f4" },
  { name: "ლურჯი", hex: "#8aa5c9" },
  { name: "მწვანე", hex: "#b4cfae" },
  { name: "ვარდისფერი", hex: "#f0c8d0" },
  { name: "წითელი", hex: "#c0282d" },
];
export const COLORS_PRO = [
  { name: "შავი ტიტანი", hex: "#2c2c2e" },
  { name: "თეთრი ტიტანი", hex: "#e8e8ea" },
  { name: "ბუნებრივი ტიტანი", hex: "#b8ada0" },
  { name: "უდაბნოს ტიტანი", hex: "#c9a98a" },
  { name: "ლურჯი ტიტანი", hex: "#4f5d73" },
  { name: "ოქროსფერი", hex: "#e3cfa8" },
];
export const colorsFor = (modelId: string) => (modelById(modelId)?.pro ? COLORS_PRO : COLORS_STANDARD);
export const colorHex = (modelId: string, name: string) =>
  [...COLORS_PRO, ...COLORS_STANDARD].find((c) => c.name === name)?.hex ?? "#8e8e93";

export const CONDITIONS: { id: Condition; label: string; hint: string; factor: number }[] = [
  { id: "sealed", label: "ახალი, გაუხსნელი", hint: "ორიგინალ შეფუთვაში, ჩართვის გარეშე", factor: 1.12 },
  { id: "ideal", label: "იდეალური", hint: "ნაკაწრების გარეშე, როგორც ახალი", factor: 1.0 },
  { id: "very_good", label: "ძალიან კარგი", hint: "მცირე, თითქმის უხილავი ნაკაწრები", factor: 0.93 },
  { id: "average", label: "საშუალო", hint: "შესამჩნევი ნაკაწრები და ნაკლი", factor: 0.82 },
  { id: "damaged", label: "დაზიანებული", hint: "ბზარი, ჩაღრმავება ან ფუნქციური პრობლემა", factor: 0.6 },
];
export const conditionLabel = (c: Condition) => CONDITIONS.find((x) => x.id === c)?.label ?? c;

export const CITIES = ["თბილისი", "ბათუმი", "ქუთაისი", "რუსთავი", "გორი", "ზუგდიდი", "ფოთი", "თელავი", "ახალციხე", "ოზურგეთი"];

export const BUYER_TYPES: { id: BuyerType; label: string }[] = [
  { id: "dealer", label: "iPhone-ის მოვაჭრე" },
  { id: "pawnshop", label: "ლომბარდი" },
  { id: "shop", label: "ტელეფონების მაღაზია" },
  { id: "private", label: "კერძო მყიდველი" },
  { id: "technician", label: "ტექნიკოსი / ხელოსანი" },
];
export const buyerTypeLabel = (t?: BuyerType) => BUYER_TYPES.find((x) => x.id === t)?.label ?? "";

/** პლატფორმის საკომისიო წარმატებული გარიგებიდან (დემო; რეალური გადახდა არ არსებობს) */
export const COMMISSION_RATE = 0.03;
