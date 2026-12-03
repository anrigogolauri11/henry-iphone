# iPhone Market Georgia (Vite + React + TypeScript + Tailwind)

iPhone-ების ანონიმური ყიდვა-გაყიდვის პლატფორმა. ეს ვერსია Lovable-ის სტეკზეა აწყობილი.

## გაშვება

```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # production build → dist/
```

Supabase-ის გასაღებების გარეშე აპი მუშაობს **დემო რეჟიმში**: მონაცემები ინახება ბრაუზერში (localStorage). სწრაფი შესვლა ყველა როლით: `#/demo` გვერდზე.

| როლი | ელფოსტა | პაროლი |
|---|---|---|
| გამყიდველი (User #1048) | seller@demo.ge | demo1234 |
| მყიდველი — მოვაჭრე | dealer@demo.ge | demo1234 |
| მყიდველი — მაღაზია | shop@demo.ge | demo1234 |
| მყიდველი — კერძო | buyer@demo.ge | demo1234 |
| ადმინი | admin@demo.ge | admin1234 |

## სტრუქტურა

```
src/main.tsx          როუტერი (hash routing: #/sell, #/listing/l1 …)
src/app/*/page.tsx    გვერდები: მთავარი, buy, sell, browse, listing, valuation, auth, account, buyer, messages, admin, demo
src/components/       Header, Footer, ListingCard, Steps, RequireAuth, ui
src/lib/types.ts      მონაცემთა მოდელი
src/lib/catalog.ts    მოდელები, ფერები, ქალაქები
src/lib/valuation.ts  ფასის შეფასება (სატესტო ფორმულა)
src/lib/store.ts      დემო საცავი (localStorage)
src/lib/repo.ts       ყველა ჩაწერის ოპერაცია, აქ ჩაენაცვლება Supabase
src/shims/            Link და navigation (მარტივი hash-როუტერი)
supabase/schema.sql   ცხრილები, RLS, ანონიმური view-ები
```

## Supabase-ზე გადასვლა

1. Supabase-ში გაუშვი `supabase/schema.sql`, შექმენი Storage bucket `listing-photos`.
2. `.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. `src/lib/repo.ts`-ის ფუნქციები ჩაანაცვლე Supabase გამოძახებებით, `useDB()` — Supabase query-ით.
   `acceptOffer` და `completeDeal` გადაიტანე Postgres ფუნქციებში.

## რა არ არის ჯერ გაკეთებული

- Supabase მიერთებული არ არის (სქემა მზადაა).
- SMS დადასტურება დემოა: კოდი ეკრანზე ჩანს.
- ფასები, პაკეტები და „გაყიდული iPhone-ები“ სატესტოა. გადახდა გამორთულია.
- ჰეროს ფოტო (`src/assets/hero-phones.png`) სხვისი დიზაინიდან არის ამოჭრილი და Apple-ის ლოგო აქვს. საჯარო გაშვებამდე ჩაანაცვლე საკუთარი ფოტოთი.
