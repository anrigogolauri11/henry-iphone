-- iPhone Market Georgia — Supabase სქემა (Postgres + RLS)
-- გაშვება: Supabase SQL Editor-ში. შემდეგ: Storage → bucket "listing-photos" (public read).
-- ეს სქემა ასახავს lib/types.ts-ს; lib/repo.ts-ის ფუნქციები შეესაბამება ქვემოთ მოცემულ ცხრილებს/RPC-ებს.

create extension if not exists "pgcrypto";

create type user_role      as enum ('user','buyer','admin');
create type buyer_type     as enum ('dealer','pawnshop','shop','private','technician');
create type condition_t    as enum ('sealed','ideal','very_good','average','damaged');
create type sale_mode      as enum ('quick','max');
create type listing_status as enum ('active','pending','sold','removed');
create type offer_status   as enum ('pending','accepted','rejected','withdrawn','cancelled');

-- პროფილები (auth.users-ის გაგრძელება). პირადი მონაცემები არასოდეს გამოიტანება public view-ში.
create sequence if not exists public_id_seq start 1100;
create table profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  public_id     int  not null unique default nextval('public_id_seq'),
  full_name     text not null,
  phone         text not null,
  role          user_role not null default 'user',
  buyer_type    buyer_type,
  business_name text,
  verified      boolean not null default false,
  blocked       boolean not null default false,
  rating        numeric(3,2) not null default 0,
  rating_count  int not null default 0,
  deals_count   int not null default 0,
  watch_models  text[] not null default '{}',
  created_at    timestamptz not null default now()
);

create table listings (
  id               uuid primary key default gen_random_uuid(),
  seller_id        uuid not null references profiles(id),
  model            text not null,
  storage_gb       int  not null,
  color            text not null,
  battery          int  not null check (battery between 50 and 100),
  condition        condition_t not null,
  face_id          boolean not null default true,
  screen_original  boolean not null default true,
  battery_original boolean not null default true,
  opened           boolean not null default false,
  damage           text not null default '',
  all_works        boolean not null default true,
  has_box boolean not null default false, has_charger boolean not null default false,
  has_cable boolean not null default false, has_warranty boolean not null default false,
  icloud_clear     boolean not null check (icloud_clear),
  imei             text check (imei ~ '^[0-9]{15}$'),     -- არ გამოჩნდება საჯაროდ
  photos           text[] not null default '{}',
  ask_price        int  not null check (ask_price > 0),
  mode             sale_mode not null default 'quick',
  city             text not null,
  description      text not null default '',
  status           listing_status not null default 'active',
  boosted          boolean not null default false,          -- ფასიანი პრიორიტეტი (მომავალში)
  reports          int not null default 0,
  accepted_offer_id uuid,
  created_at       timestamptz not null default now()
);
create index on listings (status, created_at desc);
create index on listings (model, storage_gb);

create table offers (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  buyer_id   uuid not null references profiles(id),
  amount     int  not null check (amount > 0),
  message    text,
  status     offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id) deferrable initially deferred
);

create table threads (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  seller_id uuid not null references profiles(id),
  buyer_id  uuid not null references profiles(id),
  consent_seller boolean not null default false,
  consent_buyer  boolean not null default false,
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references threads(id) on delete cascade,
  sender_id uuid references profiles(id),                    -- null = სისტემური
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table deals (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id),
  seller_id uuid not null references profiles(id),
  buyer_id  uuid not null references profiles(id),
  amount int not null,
  commission int not null,                                   -- 3% (იხ. COMMISSION_RATE)
  created_at timestamptz not null default now()
);

create table notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  body text not null, href text not null, read boolean not null default false,
  created_at timestamptz not null default now()
);

-- მომავალი ბიზნესმოდელი (არქიტექტურაში გათვალისწინებულია, დემოში არ გამოიყენება)
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references profiles(id),
  plan text not null, status text not null default 'inactive',
  current_period_end timestamptz
);

-- სამომავლო ფასების განახლება რეალური გარიგებებიდან
create view price_observations as
  select l.model, l.storage_gb, l.battery, l.condition, d.amount, d.created_at
  from deals d join listings l on l.id = d.listing_id;

-- ───────── ანონიმური საჯარო view: User #publicId, არანაირი სახელი/ტელეფონი/ელფოსტა ─────────
create view public_listings as
  select l.id, p.public_id as seller_public_id, l.model, l.storage_gb, l.color, l.battery, l.condition,
         l.face_id, l.screen_original, l.battery_original, l.opened, l.damage, l.all_works,
         l.has_box, l.has_charger, l.has_cable, l.has_warranty, l.photos, l.ask_price, l.mode,
         l.city, l.description, l.status, l.boosted, l.created_at
  from listings l join profiles p on p.id = l.seller_id
  where l.status in ('active','pending') and not p.blocked;

create view public_buyers as
  select id, public_id, coalesce(business_name, 'User #' || public_id) as display_name,
         buyer_type, verified, rating, rating_count, deals_count
  from profiles where role = 'buyer' and not blocked;

-- ───────── Helper ─────────
create or replace function is_admin() returns boolean language sql stable security definer as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- ───────── RLS ─────────
alter table profiles enable row level security;
alter table listings enable row level security;
alter table offers   enable row level security;
alter table threads  enable row level security;
alter table messages enable row level security;
alter table deals    enable row level security;
alter table notices  enable row level security;

-- პროფილი: მხოლოდ საკუთარი (ან ადმინი). საჯარო ინფორმაცია მხოლოდ public_* view-ებით.
create policy profiles_self  on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_ins   on profiles for insert with check (id = auth.uid() and role in ('user','buyer'));
create policy profiles_upd   on profiles for update using (id = auth.uid() and not blocked)
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()) and verified = (select verified from profiles where id = auth.uid()));
create policy profiles_admin on profiles for update using (is_admin());

-- განცხადებები: ავტორი ხედავს/ცვლის თავისას; დანარჩენები — public_listings view-ით; ადმინი ყველაფერს
create policy listings_owner  on listings for select using (seller_id = auth.uid() or is_admin());
create policy listings_insert on listings for insert with check (seller_id = auth.uid() and not exists (select 1 from profiles where id = auth.uid() and blocked));
create policy listings_update on listings for update using (seller_id = auth.uid() or is_admin());

-- შეთავაზებები: მყიდველი ხედავს თავისას; გამყიდველი — თავისი განცხადების შეთავაზებებს
create policy offers_read   on offers for select using (buyer_id = auth.uid() or is_admin()
  or exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()));
create policy offers_insert on offers for insert with check (buyer_id = auth.uid()
  and exists (select 1 from listings l where l.id = listing_id and l.status = 'active' and l.seller_id <> auth.uid()));
create policy offers_update on offers for update using (buyer_id = auth.uid() or is_admin()
  or exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()));

-- ჩატი: მხოლოდ მონაწილეები
create policy threads_rw  on threads  for all using (seller_id = auth.uid() or buyer_id = auth.uid() or is_admin());
create policy messages_r  on messages for select using (exists (select 1 from threads t where t.id = thread_id and (t.seller_id = auth.uid() or t.buyer_id = auth.uid())) or is_admin());
create policy messages_w  on messages for insert with check (sender_id = auth.uid() and exists (select 1 from threads t where t.id = thread_id and (t.seller_id = auth.uid() or t.buyer_id = auth.uid())));

create policy deals_read   on deals   for select using (seller_id = auth.uid() or buyer_id = auth.uid() or is_admin());
create policy notices_own  on notices for all using (user_id = auth.uid());

-- ───────── კონტაქტის გახსნა მხოლოდ ორმხრივი თანხმობით ─────────
create or replace function thread_contact(p_thread uuid)
returns table (full_name text, phone text, email text)
language sql security definer stable as $$
  select p.full_name, p.phone, u.email
  from threads t
  join profiles p on p.id = case when auth.uid() = t.seller_id then t.buyer_id else t.seller_id end
  join auth.users u on u.id = p.id
  where t.id = p_thread and t.consent_seller and t.consent_buyer
    and auth.uid() in (t.seller_id, t.buyer_id);
$$;

-- TODO (რეალურ რეჟიმში): accept_offer(), complete_deal() RPC-ები ტრანზაქციით (იგივე ლოგიკა, რაც lib/repo.ts-ში),
-- რადგან სტატუსის ცვლილებები სერვერზე უნდა მოწმდებოდეს, არა კლიენტზე.

-- Storage: bucket "listing-photos"; ატვირთვის წესი — path უნდა იწყებოდეს auth.uid()/
-- create policy "own uploads" on storage.objects for insert to authenticated
--   with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
