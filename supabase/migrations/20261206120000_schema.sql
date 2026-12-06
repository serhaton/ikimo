-- Ikimo şeması: kartlar, üyeler, işler, damgalar.
-- Temel kural: "dolu" bilgisi hiçbir yere yazılmaz; her (yarım) damga `punches` satırıdır.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  color text not null default '#F6D55C' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  locale text not null default 'en' check (locale in ('tr', 'en')),
  timezone text not null default 'UTC',
  notify_partner boolean not null default true,
  notify_turn boolean not null default true,
  quiet_hours boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('punch', 'bingo', 'list', 'weekly', 'coupon')),
  completion_rule text not null check (completion_rule in ('solo', 'pair', 'rows', 'approver', 'pool')),
  title text not null check (char_length(title) between 1 and 80),
  theme text not null default 'classic' check (theme in ('classic', 'goals', 'newyear', 'valentine', 'ramadan', 'easter')),
  stamp text not null default 'hole' check (stamp in ('hole', 'bolt', 'star', 'heart', 'crescent', 'egg')),
  color text not null default '#F6D55C' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  slots int not null check (slots between 3 and 30),
  reward text not null default '' check (char_length(reward) <= 120),
  center_label text not null default '' check (char_length(center_label) <= 12),
  opens_on date,
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- `approver` kartta sahibin rolü: onaylayan mı, yapan mı.
  owner_role text not null default 'owner' check (owner_role in ('owner', 'approver')),
  max_members int not null default 1 check (max_members between 1 and 8),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint cards_member_limit check (
    (completion_rule = 'solo' and max_members = 1)
    or (completion_rule in ('pair', 'approver') and max_members = 2)
    or (completion_rule in ('rows', 'pool') and max_members between 2 and 8)
  ),
  constraint cards_bingo_slots check (kind <> 'bingo' or slots = 25)
);
create index cards_owner_idx on public.cards (owner_id);

create table public.card_members (
  card_id uuid not null references public.cards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  seat int not null check (seat between 0 and 7),
  role text not null default 'member' check (role in ('owner', 'member', 'approver')),
  display_name text not null default '' check (char_length(display_name) <= 40),
  color text not null default '#F6D55C' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  joined_at timestamptz not null default now(),
  primary key (card_id, user_id),
  unique (card_id, seat)
);
create index card_members_user_idx on public.card_members (user_id);

create table public.card_items (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards (id) on delete cascade,
  position int not null check (position between 0 and 29),
  -- Gizli işin başlığı burada durmaz (bkz. card_item_secrets).
  title text check (title is null or char_length(title) <= 120),
  kind text not null default 'together' check (kind in ('together', 'mutual', 'secret')),
  author_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (card_id, position),
  constraint card_items_secret_has_no_title check ((kind = 'secret') = (title is null))
);

create table public.card_item_secrets (
  item_id uuid primary key references public.card_items (id) on delete cascade,
  card_id uuid not null references public.cards (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120)
);
create index card_item_secrets_card_idx on public.card_item_secrets (card_id);

create table public.punches (
  card_id uuid not null references public.cards (id) on delete cascade,
  slot int not null check (slot between 0 and 29),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Haftalık kartta haftanın Pazartesi günü (YYYY-AA-GG); diğerlerinde ''.
  period text not null default '' check (period = '' or period ~ '^\d{4}-\d{2}-\d{2}$'),
  note text not null default '' check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  primary key (card_id, slot, user_id, period)
);
create index punches_user_idx on public.punches (user_id);

create table public.invites (
  code text primary key check (code ~ '^[2-9A-HJ-NP-Z]{6}$'),
  card_id uuid not null references public.cards (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  uses_left int not null default 1 check (uses_left between 0 and 7),
  created_at timestamptz not null default now()
);
create index invites_card_idx on public.invites (card_id);

create table public.rewards (
  card_id uuid not null references public.cards (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 120),
  updated_at timestamptz not null default now(),
  primary key (card_id, author_id)
);

create table public.device_tokens (
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null check (char_length(device_id) between 1 and 80),
  token text not null check (char_length(token) between 1 and 4096),
  platform text not null check (platform in ('ios', 'android')),
  sandbox boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, device_id)
);

-- Hak durumu cihazda mağazadan okunur ve buraya yansıtılır (sunucuda makbuz doğrulaması yok).
create table public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  packs text[] not null default '{}',
  plus boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.seasons (
  id int generated always as identity primary key,
  pack text not null check (pack in ('classic', 'goals', 'newyear', 'valentine', 'ramadan', 'easter')),
  regions text[] not null default '{*}',
  feature_from date not null,
  feature_to date not null,
  -- İftar sayacının uzaktan kapatıldığı ülkeler (ISO 3166-1 alfa-2; '*' her yer).
  iftar_disabled_countries text[] not null default '{}',
  -- Ramazan satırında: ilk oruç günü ve gün sayısı (hilale göre güncellenir).
  first_day date,
  days int,
  check (feature_from <= feature_to)
);

-- Sunucunun iç tabloları: uygulama erişemez.
create table private.config (
  key text primary key,
  value text not null
);

create table private.notification_log (
  key text primary key,
  created_at timestamptz not null default now()
);

create table private.prayer_cache (
  key text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);
