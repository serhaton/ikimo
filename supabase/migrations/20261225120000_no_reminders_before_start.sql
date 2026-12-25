-- Başlamamış kart için "sıra sende" ve "açılışa 7 gün kaldı" hatırlatması gitmez: o güne kadar delik
-- açılamaz. Yalnızca "bugün başlıyor" bildirimi kalır. Gerisi değişmedi.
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
            and (c.kind <> 'weekly' or (
              p.period >= to_char(date_trunc('week', now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')), 'YYYY-MM-DD')
              and p.period <= to_char(date_trunc('week', now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC')) + interval '6 days', 'YYYY-MM-DD')))) as n
      from public.cards c
      join public.card_members m on m.card_id = c.id
      join public.profiles pr on pr.id = m.user_id
      where not c.archived and c.completion_rule in ('pair', 'rows', 'pool')
        and (c.starts_on is null or c.starts_on <= (now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC'))::date)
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
      and (c.starts_on is null or c.starts_on <= (now() at time zone coalesce(nullif(pr.timezone, ''), 'UTC'))::date)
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
