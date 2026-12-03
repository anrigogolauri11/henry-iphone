"use client";
import Link from "@/shims/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { CONDITIONS, MODELS, modelById, STORAGE_LABEL } from "@/lib/catalog";
import { estimate, gel } from "@/lib/valuation";
import type { Condition } from "@/lib/types";
import heroImg from "@/assets/hero-phones.png";

const heroSrc: string = typeof heroImg === "string" ? heroImg : (heroImg as { src: string }).src;

/** ⚠️ სატესტო მაგალითები — არა რეალური გაყიდვები */
const SOLD_DEMO = [
  ["iPhone 15 Pro Max", "256GB", 2350, 2], ["iPhone 13", "128GB", 980, 1], ["iPhone 14 Pro", "256GB", 1700, 3],
  ["iPhone 16", "128GB", 1800, 1], ["iPhone 12", "64GB", 620, 4], ["iPhone 15", "128GB", 1450, 2],
  ["iPhone 16 Pro Max", "512GB", 2900, 1], ["iPhone 11", "128GB", 480, 3],
] as const;

const FAQ = [
  ["რა ღირს გაყიდვა?", "გამყიდველისთვის განცხადების დამატება და შეთავაზებების მიღება უფასოა. სურვილისამებრ შეგიძლია ჩართო პრიორიტეტი, რომ განცხადება ზემოთ გამოჩნდეს."],
  ["ვინ ხედავს ჩემს ნომერს?", "არავინ. საჯაროდ ჩანხარ როგორც User #. კონტაქტი იხსნება მხოლოდ მაშინ, როცა ჩატში ორივე მხარე დაეთანხმება."],
  ["რამდენ ხანში მივიღებ შეთავაზებას?", "მოვაჭრეები და ლომბარდები ახალ განცხადებებზე შეტყობინებას იღებენ, ამიტომ პირველი შეთავაზებები ჩვეულებრივ რამდენიმე საათში მოდის."],
  ["როგორ ვიცი, რომ მყიდველი სანდოა?", "მყიდველის პროფილზე ჩანს რეიტინგი, დასრულებული გარიგებების რაოდენობა და „დადასტურებული“ ნიშანი, თუ ადმინისტრაციამ გადაამოწმა."],
  ["სად და როგორ ხდება გადახდა?", "შეხვედრისას, ტელეფონის შემოწმების შემდეგ. გირჩევთ საჯარო ადგილს და გადახდას ადგილზე. არასოდეს გადარიცხო ავანსი."],
  ["რა მოხდება, თუ ტელეფონი iCloud-ით დაბლოკილია?", "ასეთი ტელეფონის გაყიდვა აკრძალულია. გამყიდველი ადასტურებს, რომ Find My გამორთულია, ხოლო მყიდველი ამას შეხვედრაზე ამოწმებს."],
];

function Calculator() {
  const { db } = useStore();
  const [model, setModel] = useState("15pm");
  const [storage, setStorage] = useState(256);
  const [cond, setCond] = useState<Condition>("very_good");
  const [batt, setBatt] = useState(88);
  const m = modelById(model)!;
  const st = m.storages.includes(storage) ? storage : m.storages[0];
  const v = estimate(db, model, st, batt, cond);
  return (
    <div className="grid gap-4 rounded-[2rem] bg-[#17171a] p-5 ring-1 ring-white/10 sm:p-8 lg:grid-cols-[1.2fr_1fr]">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-white/60 sm:col-span-2">მოდელი
          <select className="input mt-1.5 !border-white/10 !bg-white/5 !text-white" value={model} onChange={(e) => setModel(e.target.value)}>
            {MODELS.map((x) => <option key={x.id} value={x.id} className="text-ink">{x.name}</option>)}
          </select>
        </label>
        <label className="text-sm text-white/60">მეხსიერება
          <select className="input mt-1.5 !border-white/10 !bg-white/5 !text-white" value={st} onChange={(e) => setStorage(+e.target.value)}>
            {m.storages.map((s) => <option key={s} value={s} className="text-ink">{STORAGE_LABEL(s)}</option>)}
          </select>
        </label>
        <label className="text-sm text-white/60">მდგომარეობა
          <select className="input mt-1.5 !border-white/10 !bg-white/5 !text-white" value={cond} onChange={(e) => setCond(e.target.value as Condition)}>
            {CONDITIONS.map((c) => <option key={c.id} value={c.id} className="text-ink">{c.label}</option>)}
          </select>
        </label>
        <label className="text-sm text-white/60 sm:col-span-2">ბატარეა: <b className="text-white">{cond === "sealed" ? 100 : batt}%</b>
          <input type="range" min={60} max={100} value={cond === "sealed" ? 100 : batt} disabled={cond === "sealed"} onChange={(e) => setBatt(+e.target.value)} className="mt-2 w-full accent-[#4bbb7b]" />
        </label>
      </div>
      {v && (
        <div className="flex flex-col justify-between rounded-[1.5rem] bg-black/40 p-5">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-white/55">სავარაუდო საბაზრო ფასი</span><b>{gel(v.market)}</b></div>
            <div className="flex justify-between"><span className="text-white/55">სწრაფი გაყიდვის ფასი</span><b>{gel(v.quick)}</b></div>
            <div className="flex justify-between"><span className="text-white/55">პლატფორმის საკომისიო</span><b>0 ₾</b></div>
            <div className="border-t border-white/10 pt-3">
              <div className="text-white/55">შენ გრჩება</div>
              <div className="text-4xl font-extrabold tracking-tight text-brand-400">{gel(v.market)}</div>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-amber-300/80">სატესტო ფასები. რეალური ფასი დამოკიდებულია შეთავაზებებზე.</p>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const { db, ready } = useStore();
  const [faq, setFaq] = useState<number | null>(0);
  const active = useMemo(() => db.listings.filter((l) => l.status === "active"), [db]);
  const buyers = db.users.filter((u) => u.role === "buyer" && !u.blocked).length;

  return (
    <div className="-mb-24 bg-[#0f0f10] pb-24 text-white">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[640px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />
        <div className="container-x relative grid items-center gap-8 pb-12 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_.85fr]">
          <div className="animate-fade-up">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-white/[.06] px-3 py-1.5 text-white/70 ring-1 ring-white/10">● გადამოწმებული მყიდველებით</span>
              <span className="rounded-full bg-white/[.06] px-3 py-1.5 text-white/70 ring-1 ring-white/10">საქართველო</span>
            </div>
            <h1 className="mt-6 text-balance text-[2.5rem] font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-6xl">
              გაყიდე შენი iPhone <span className="text-brand-400">მარტივად</span> და საუკეთესო ფასად.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/60">
              ფეისბუქ ჯგუფების, უამრავი ზარისა და ვაჭრობის გარეშე. ატვირთე ერთ წუთში და მყიდველები თავად შემოგთავაზებენ ფასს.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/sell" className="btn btn-green btn-lg">გაყიდე iPhone</Link>
              <Link href="/buy" className="btn btn-lg bg-white/[.08] text-white ring-1 ring-white/15 hover:bg-white/15">მინდა ყიდვა</Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[[ready ? `${buyers}+` : "–", "მყიდველი"], ["1 წთ", "განცხადება"], ["0", "ზედმეტი ზარი"]].map(([v, k]) => (
                <div key={k}><dd className="text-3xl font-extrabold tracking-tight">{v}</dd><dt className="mt-0.5 text-xs text-white/50">{k}</dt></div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute inset-x-8 bottom-6 top-16 rounded-[3rem] bg-gradient-to-b from-white/[.07] to-transparent" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroSrc} alt="ორი iPhone" width={692} height={764} decoding="async" className="animate-fade-up relative w-full [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]" />
            <div className="absolute -left-2 bottom-16 rounded-2xl bg-white px-4 py-3 text-ink shadow-lift sm:-left-8">
              <div className="text-[11px] text-ink-soft">ახალი შეთავაზება · დემო</div>
              <div className="text-lg font-extrabold">2,700 ₾</div>
            </div>
          </div>
        </div>
      </section>

      {/* SOLD MARQUEE */}
      <section className="border-y border-white/10 py-6">
        <div className="container-x mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-bold">უკვე გაყიდული iPhone-ები</h2>
          <span className="text-xs text-amber-300/80">სატესტო მაგალითები</span>
        </div>
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex w-max animate-marquee gap-3 motion-reduce:animate-none">
            {[...SOLD_DEMO, ...SOLD_DEMO].map(([n, s, p, d], i) => (
              <div key={i} className="w-56 shrink-0 rounded-2xl bg-[#17171a] p-4 ring-1 ring-white/10">
                <div className="text-sm font-semibold">{n}</div>
                <div className="text-xs text-white/50">{s}</div>
                <div className="mt-3 flex items-end justify-between"><b className="text-lg">{gel(p)}</b><span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-[11px] text-brand-300">{d} დღეში</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OLD VS NEW */}
      <section id="why" className="container-x scroll-mt-24 pt-20">
        <h2 className="max-w-2xl text-balance text-3xl font-extrabold tracking-[-0.02em] sm:text-5xl">ძველი გზა დამღლელია. <span className="text-white/40">ჩვენთან მარტივია.</span></h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-[2rem] bg-[#17171a] p-7 ring-1 ring-white/10">
            <div className="text-sm font-semibold text-white/50">ფეისბუქ ჯგუფები</div>
            <ul className="mt-5 space-y-3.5 text-white/60">
              {["ათობით ზარი და მესიჯი ერთსა და იმავე კითხვაზე", "უსასრულო ვაჭრობა ფასზე", "შენი სახელი და ნომერი ყველასთვის ჩანს", "საეჭვო მყიდველები და დაკარგული დრო"].map((t) => (
                <li key={t} className="flex gap-3"><span className="text-red-400">✕</span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-white p-7 text-ink">
            <div className="text-sm font-semibold text-brand-700">iPhone Market</div>
            <ul className="mt-5 space-y-3.5">
              {["ატვირთავ ერთხელ, ერთ წუთში", "მყიდველები თავად გიგზავნიან ფასს, შენ ირჩევ", "ჩანხარ მხოლოდ როგორც User #", "რეიტინგი და გადამოწმებული მოვაჭრეები"].map((t) => (
                <li key={t} className="flex gap-3"><span className="text-brand-600">✓</span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="container-x scroll-mt-24 pt-20">
        <h2 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">როგორ მუშაობს</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["აირჩიე მოდელი", "სერია, მოდელი, მეხსიერება და მდგომარეობა. რამდენიმე დაჭერა."], ["მიუთითე ფასი", "გვერდით ჩანს სატესტო შეფასება, რომ ზედმეტად იაფად არ გაყიდო."], ["მიიღე შეთავაზებები", "მოვაჭრეები, ლომბარდები და კერძო მყიდველები გიგზავნიან ფასს."], ["შეხვდი და გაყიდე", "აირჩიე საუკეთესო, დაწერე ჩატში, გადაიხადე ადგილზე."]].map(([t, d], i) => (
            <li key={t} className="rounded-[2rem] bg-[#17171a] p-6 ring-1 ring-white/10">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-500/15 text-sm font-bold text-brand-300">{i + 1}</div>
              <h3 className="mt-6 font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm text-white/55">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* PLANS */}
      <section id="plans" className="container-x scroll-mt-24 pt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">პაკეტები</h2>
          <span className="text-xs text-amber-300/80">სატესტო ფასები · გადახდა ჯერ გამორთულია</span>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { n: "უფასო", p: "0 ₾", d: "გამყიდველისთვის", f: ["განცხადება და ფოტოები", "შეუზღუდავი შეთავაზებები", "ანონიმური ჩატი"], cta: "დაწყება", href: "/sell" },
            { n: "პრიორიტეტი", p: "9 ₾", d: "ერთჯერადად", f: ["განცხადება სიის თავში", "„★ პრიორიტეტი“ ნიშანი", "შეტყობინება ყველა მყიდველს"], cta: "გაყიდე სწრაფად", href: "/sell", hot: true },
            { n: "მოვაჭრე PRO", p: "99 ₾", d: "თვეში", f: ["ახალ განცხადებებზე პირველი შეტყობინება", "„დადასტურებული“ ნიშანი", "შეუზღუდავი შეთავაზებები"], cta: "გახდი მყიდველი", href: "/auth?mode=register&role=buyer" },
          ].map((pl) => (
            <div key={pl.n} className={`flex flex-col rounded-[2rem] p-7 ${pl.hot ? "bg-white text-ink" : "bg-[#17171a] ring-1 ring-white/10"}`}>
              <div className="flex items-center justify-between"><span className="font-semibold">{pl.n}</span>{pl.hot && <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">რეკომენდებული</span>}</div>
              <div className="mt-5 flex items-baseline gap-2"><span className="text-4xl font-extrabold tracking-tight">{pl.p}</span><span className={pl.hot ? "text-ink-soft" : "text-white/50"}>{pl.d}</span></div>
              <ul className={`mt-6 flex-1 space-y-2.5 text-sm ${pl.hot ? "text-ink-soft" : "text-white/60"}`}>{pl.f.map((x) => <li key={x}>✓ {x}</li>)}</ul>
              <Link href={pl.href} className={`btn btn-lg mt-7 ${pl.hot ? "btn-primary" : "bg-white/[.08] text-white ring-1 ring-white/15 hover:bg-white/15"}`}>{pl.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* CALCULATOR */}
      <section id="calc" className="container-x scroll-mt-24 pt-20">
        <h2 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">რამდენად ღირს შენი iPhone?</h2>
        <p className="mt-2 text-white/55">აირჩიე მონაცემები და ნახე, რამდენი დაგრჩება.</p>
        <div className="mt-8"><Calculator /></div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-x max-w-3xl scroll-mt-24 pt-20">
        <h2 className="text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">ხშირად დასმული კითხვები</h2>
        <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button type="button" onClick={() => setFaq(faq === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold" aria-expanded={faq === i}>
                {q}<span className="text-xl text-white/50">{faq === i ? "−" : "+"}</span>
              </button>
              {faq === i && <p className="animate-pop pb-5 text-white/60">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-600 px-7 py-12 sm:px-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative max-w-xl text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl">მზად ხარ? დაიწყე ერთ წუთში.</h2>
          <p className="relative mt-2 text-white/80">{ready ? `${active.length} აქტიური განცხადება · ${buyers} მყიდველი უკვე ელოდება` : " "}</p>
          <div className="relative mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/sell" className="btn btn-lg bg-white text-ink hover:bg-white/90">გაყიდე iPhone</Link>
            <Link href="/browse" className="btn btn-lg bg-black/20 text-white hover:bg-black/30">განცხადებების ნახვა</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
