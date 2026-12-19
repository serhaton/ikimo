-- Kartın başlangıç günü: o güne kadar işaretleme yapılmaz (uygulama uygular), gün gelince
-- üyelere bildirim gider. Yeni yıl bingosunda 1 Ocak; Ramazan ve Paskalya kartlarında
-- `seasons.first_day` (kart oluşturulurken karta kopyalanır, tablo değişince kartlar da kayar).

alter table public.cards add column if not exists starts_on date;

-- Var olan yıl bingoları ("2027 Bingo": ortasında yıl yazan ve adı o yılı taşıyan bingo).
update public.cards
set starts_on = make_date(center_label::int, 1, 1)
where starts_on is null and kind = 'bingo' and center_label ~ '^20[0-9]{2}$' and position(center_label in title) > 0;

-- Paskalya 2027 (28 Mart): "14 yumurta" kartı 14 gün önce başlar.
update public.seasons set first_day = '2027-03-15', days = 14
where pack = 'easter' and feature_from = '2027-03-01' and first_day is null;

-- Sezonun ilk günü değişirse (ör. Ramazan hilale göre bir gün oynarsa) o güne bağlı kartlar da kayar.
-- Paketi almamış kullanıcının sezon kartı klasik görünümdedir; o da kapsanır.
create or replace function private.season_moved()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.first_day is not null and new.first_day is not null and new.first_day <> old.first_day then
    update public.cards set starts_on = new.first_day
    where starts_on = old.first_day and theme in (new.pack, 'classic') and kind <> 'bingo';
  end if;
  return new;
end;
$$;
drop trigger if exists on_season_moved on public.seasons;
create trigger on_season_moved after update on public.seasons
  for each row execute function private.season_moved();

-- Hatırlatmalara "bugün başlıyor" eklenir: kullanıcının saatiyle 9'da, kart ve üye başına bir kez.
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

  -- Bugün başlayan kartlar (tek kişilik kartlar dahil).
  for r in
    select m.user_id, c.id as card_id, c.title, c.starts_on
    from public.cards c
    join public.card_members m on m.card_id = c.id
    join public.profiles pr on pr.id = m.user_id
    where not c.archived and c.starts_on is not null
      and c.starts_on = (now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC'))::date
      and extract(hour from now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')) = 9
  loop
    insert into private.notification_log (key)
    values ('starts:' || r.card_id || ':' || r.user_id || ':' || r.starts_on)
    on conflict do nothing;
    if found then
      user_id := r.user_id; kind := 'starts'; card_id := r.card_id; title := r.title;
      return next;
    end if;
  end loop;
end;
$$;

revoke all on function public.due_reminders() from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;
