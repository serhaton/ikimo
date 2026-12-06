-- Canlı güncelleme, bildirim tetikleyicileri ve zamanlanmış "sıra sende" hatırlatması.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Canlı güncelleme gereken tablolar.
alter publication supabase_realtime add table public.punches;
alter publication supabase_realtime add table public.card_members;
alter publication supabase_realtime add table public.card_items;

-- Veritabanı ile sunucu fonksiyonları arasındaki ortak sır veritabanında üretilir; depoya hiç girmez.
insert into private.config (key, value)
values ('hook_secret', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;
-- Sunucu fonksiyonlarının adresi (gizli değildir; uygulamanın içinde de yazar).
insert into private.config (key, value)
values ('functions_url', 'https://uegammcxoqngfvvtyhos.supabase.co/functions/v1')
on conflict (key) do nothing;

create or replace function private.call_function(p_name text, p_body jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
begin
  select value into v_url from private.config where key = 'functions_url';
  select value into v_secret from private.config where key = 'hook_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url || '/' || p_name,
    body := p_body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-ikimo-hook', v_secret),
    timeout_milliseconds := 8000
  );
exception when others then
  -- Bildirim gönderilememesi damgayı asla engellemez.
  raise warning 'call_function(%) failed: %', p_name, sqlerrm;
end;
$$;

create or replace function private.notify_event()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'card_members' and new.seat = 0 then
    return new;
  end if;
  if tg_table_name = 'card_items' and new.kind <> 'secret' then
    return new;
  end if;
  perform private.call_function('notify', jsonb_build_object('table', tg_table_name, 'record', to_jsonb(new)));
  return new;
end;
$$;

create trigger punches_notify after insert on public.punches
  for each row execute function private.notify_event();
create trigger members_notify after insert on public.card_members
  for each row execute function private.notify_event();
create trigger items_notify after insert on public.card_items
  for each row execute function private.notify_event();

-- Üye ayrılınca o karttaki damgaları, ödülü ve gizli işleri de gider.
create or replace function private.handle_member_left()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.punches where card_id = old.card_id and user_id = old.user_id;
  delete from public.rewards where card_id = old.card_id and author_id = old.user_id;
  delete from public.card_items where card_id = old.card_id and author_id = old.user_id and kind = 'secret';
  return old;
end;
$$;
create trigger on_member_left after delete on public.card_members
  for each row execute function private.handle_member_left();

-- Yalnızca sunucu fonksiyonlarının (service role) çağırdığı yardımcılar.
create or replace function public.hook_secret()
returns text language sql stable security definer set search_path = '' as $$
  select value from private.config where key = 'hook_secret';
$$;

-- Aynı olay için ikinci kez bildirim gitmesin.
create or replace function public.claim_notification(p_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into private.notification_log (key) values (p_key) on conflict do nothing;
  return found;
end;
$$;

create or replace function public.prayer_cache_get(p_key text, p_max_age interval default interval '20 days')
returns jsonb language sql stable security definer set search_path = '' as $$
  select payload from private.prayer_cache where key = p_key and fetched_at > now() - p_max_age;
$$;

create or replace function public.prayer_cache_put(p_key text, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into private.prayer_cache (key, payload) values (p_key, p_payload)
  on conflict (key) do update set payload = excluded.payload, fetched_at = now();
$$;

-- Şu an gönderilmesi gereken hatırlatmalar. "Sıra sende" kullanıcının saatiyle 18'de, günde en çok
-- bir kez; "açılışa 7 gün kaldı" saat 10'da, kart başına bir kez. Her satır dönerken kayda geçer.
create or replace function public.due_reminders()
returns table (user_id uuid, kind text, card_id uuid, title text)
language plpgsql security definer set search_path = '' as $$
declare
  r record;
begin
  delete from private.notification_log where created_at < now() - interval '45 days';

  for r in
    with counts as (
      select c.id as card_id, c.title, m.user_id, pr.notify_turn,
        (now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')) as local_now,
        (select count(*) from public.punches p
          where p.card_id = c.id and p.user_id = m.user_id
            and (c.kind <> 'weekly' or p.period = to_char(
              date_trunc('week', now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')), 'YYYY-MM-DD'))) as n
      from public.cards c
      join public.card_members m on m.card_id = c.id
      join public.profiles pr on pr.id = m.user_id
      where not c.archived and c.completion_rule in ('pair', 'rows', 'pool')
    )
    select distinct on (a.user_id) a.user_id, a.card_id, a.title, a.local_now
    from counts a
    where a.notify_turn
      and extract(hour from a.local_now) = 18
      and a.n < (select max(o.n) from counts o where o.card_id = a.card_id and o.user_id <> a.user_id)
      and not public.card_complete(a.card_id)
    order by a.user_id, a.card_id
  loop
    insert into private.notification_log (key)
    values ('turn:' || r.user_id || ':' || to_char(r.local_now, 'YYYY-MM-DD'))
    on conflict do nothing;
    if found then
      user_id := r.user_id; kind := 'turn'; card_id := r.card_id; title := r.title;
      return next;
    end if;
  end loop;

  for r in
    select m.user_id, c.id as card_id, c.title
    from public.cards c
    join public.card_members m on m.card_id = c.id
    join public.profiles pr on pr.id = m.user_id
    where not c.archived and c.opens_on is not null and c.completion_rule <> 'solo' and pr.notify_partner
      and c.opens_on = (now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC'))::date + 7
      and extract(hour from now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')) = 10
  loop
    insert into private.notification_log (key)
    values ('opens:' || r.card_id || ':' || r.user_id)
    on conflict do nothing;
    if found then
      user_id := r.user_id; kind := 'opens'; card_id := r.card_id; title := r.title;
      return next;
    end if;
  end loop;
end;
$$;

revoke all on function public.hook_secret(), public.claim_notification(text), public.due_reminders(),
  public.prayer_cache_get(text, interval), public.prayer_cache_put(text, jsonb) from public, anon, authenticated;
grant execute on function public.hook_secret(), public.claim_notification(text), public.due_reminders(),
  public.prayer_cache_get(text, interval), public.prayer_cache_put(text, jsonb) to service_role;

-- Her saat başını 5 geçe: hatırlatma fonksiyonunu çağır.
select cron.schedule('ikimo-remind', '5 * * * *', $cron$ select private.call_function('remind'); $cron$);
