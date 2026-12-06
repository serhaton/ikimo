-- Yardımcı fonksiyonlar, tetikleyiciler ve karta katılma.

create or replace function public.is_card_member(p_card uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.card_members m where m.card_id = p_card and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_card_owner(p_card uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cards c where c.id = p_card and c.owner_id = (select auth.uid())
  );
$$;

-- Kart doldu mu? Satırlardan türetilir (uygulamadaki completion.ts ile aynı kural).
create or replace function public.card_complete(p_card uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  with c as (
    select id, kind, completion_rule, slots from public.cards where id = p_card
  ), need as (
    select case c.completion_rule
        when 'pair' then 2
        when 'approver' then 2
        when 'rows' then greatest((select count(*) from public.card_members m where m.card_id = c.id), 1)
        else 1 end as per_slot,
      case
        when c.kind = 'bingo' then 24
        when c.kind = 'list' then greatest((select count(*) from public.card_items i where i.card_id = c.id), 1)
        else c.slots end as total,
      c.kind
    from c
  ), filled as (
    select p.slot from public.punches p, c
    where p.card_id = c.id and p.period = '' and not (c.kind = 'bingo' and p.slot = 12)
    group by p.slot
    having count(distinct p.user_id) >= (select per_slot from need)
  )
  select coalesce((select n.kind <> 'weekly' and (select count(*) from filled) >= n.total from need n), false);
$$;

-- Ödüller açıldı mı? Kart dolduysa ya da açılış günü (sahibinin saat diliminde) geldiyse.
create or replace function public.card_unlocked(p_card uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (c.opens_on is not null
            and (now() at time zone coalesce(nullif(p.timezone, ''), 'UTC'))::date >= c.opens_on)
        or public.card_complete(c.id)
    from public.cards c left join public.profiles p on p.id = c.owner_id
    where c.id = p_card
  ), false);
$$;

-- Gizli işin başlığı: yazarı her zaman, diğer üye ancak yazar kendi damgasını vurunca görür.
create or replace function public.secret_revealed(p_item uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.card_items i
    join public.punches p on p.card_id = i.card_id and p.slot = i.position and p.user_id = i.author_id
    where i.id = p_item
  );
$$;

-- Yeni hesap: profil satırı.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 40))
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- Yeni kart: sahibi birinci üyedir (taraf 0).
create or replace function private.handle_new_card()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_color text;
begin
  select display_name, color into v_name, v_color from public.profiles where id = new.owner_id;
  insert into public.card_members (card_id, user_id, seat, role, display_name, color)
  values (
    new.id, new.owner_id, 0,
    case when new.completion_rule = 'approver' and new.owner_role = 'approver' then 'approver' else 'owner' end,
    coalesce(v_name, ''), coalesce(v_color, '#F6D55C')
  )
  on conflict do nothing;
  return new;
end;
$$;
create trigger on_card_created after insert on public.cards
  for each row execute function private.handle_new_card();

-- Sahibi ve türü sonradan değişmez.
create or replace function private.guard_card_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.owner_id <> old.owner_id or new.kind <> old.kind
     or new.completion_rule <> old.completion_rule or new.owner_role <> old.owner_role then
    raise exception 'card identity is immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger on_card_updated before update on public.cards
  for each row execute function private.guard_card_update();

-- Üye yalnızca adını ve rengini değiştirir.
create or replace function private.guard_member_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.card_id <> old.card_id or new.user_id <> old.user_id or new.seat <> old.seat or new.role <> old.role then
    raise exception 'membership is immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger on_member_updated before update on public.card_members
  for each row execute function private.guard_member_update();

-- Damgada yalnızca not değişir.
create or replace function private.guard_punch_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.card_id <> old.card_id or new.slot <> old.slot or new.user_id <> old.user_id
     or new.period <> old.period or new.created_at <> old.created_at then
    raise exception 'punch identity is immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger on_punch_updated before update on public.punches
  for each row execute function private.guard_punch_update();

-- Davet önizlemesi: giriş yapmadan da okunur; yalnızca kartın görünen yüzünü verir.
create or replace function public.invite_preview(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_invite public.invites%rowtype;
  v_card public.cards%rowtype;
  v_members int;
begin
  select * into v_invite from public.invites where code = v_code;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  select * into v_card from public.cards where id = v_invite.card_id;
  select count(*) into v_members from public.card_members where card_id = v_card.id;
  return jsonb_build_object(
    'status', case
      when v_invite.expires_at < now() then 'expired'
      when v_card.archived then 'expired'
      when exists (select 1 from public.card_members m where m.card_id = v_card.id and m.user_id = (select auth.uid())) then 'member'
      when v_invite.uses_left <= 0 or v_members >= v_card.max_members then 'full'
      else 'ok' end,
    'card', jsonb_build_object(
      'id', v_card.id, 'kind', v_card.kind, 'completion_rule', v_card.completion_rule, 'title', v_card.title,
      'theme', v_card.theme, 'stamp', v_card.stamp, 'color', v_card.color, 'slots', v_card.slots,
      'center_label', v_card.center_label, 'opens_on', v_card.opens_on, 'max_members', v_card.max_members,
      'owner_id', v_card.owner_id),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'seat', m.seat, 'role', m.role,
                                          'display_name', m.display_name, 'color', m.color) order by m.seat)
      from public.card_members m where m.card_id = v_card.id), '[]'::jsonb),
    'item_count', (select count(*) from public.card_items i where i.card_id = v_card.id),
    'punches', coalesce((
      select jsonb_agg(jsonb_build_object('slot', p.slot, 'user_id', p.user_id, 'period', p.period))
      from public.punches p where p.card_id = v_card.id), '[]'::jsonb)
  );
end;
$$;

-- Karta katılma: kodu, süreyi ve üye sınırını burası denetler. Yinelenebilir.
create or replace function public.join_card(p_code text, p_name text default null, p_color text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_invite public.invites%rowtype;
  v_card public.cards%rowtype;
  v_count int;
  v_seat int;
  v_role text := 'member';
  v_name text;
  v_color text;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  select * into v_invite from public.invites where code = v_code for update;
  if not found then
    raise exception 'invite_not_found' using errcode = 'P0002';
  end if;
  select * into v_card from public.cards where id = v_invite.card_id for update;
  if exists (select 1 from public.card_members where card_id = v_card.id and user_id = v_user) then
    return v_card.id;
  end if;
  if v_invite.expires_at < now() or v_card.archived then
    raise exception 'invite_expired' using errcode = 'P0001';
  end if;
  select count(*) into v_count from public.card_members where card_id = v_card.id;
  if v_invite.uses_left <= 0 or v_count >= v_card.max_members then
    raise exception 'card_full' using errcode = 'P0001';
  end if;

  select s into v_seat from generate_series(0, 7) s
    where not exists (select 1 from public.card_members m where m.card_id = v_card.id and m.seat = s)
    order by s limit 1;
  if v_card.completion_rule = 'approver'
     and not exists (select 1 from public.card_members where card_id = v_card.id and role = 'approver') then
    v_role := 'approver';
  end if;

  select display_name, color into v_name, v_color from public.profiles where id = v_user;
  v_name := left(coalesce(nullif(btrim(p_name), ''), nullif(v_name, ''), ''), 40);
  v_color := case when p_color ~ '^#[0-9A-Fa-f]{6}$' then p_color else coalesce(v_color, '#9CCBF5') end;

  insert into public.card_members (card_id, user_id, seat, role, display_name, color)
  values (v_card.id, v_user, v_seat, v_role, v_name, v_color);
  update public.invites set uses_left = uses_left - 1 where code = v_code;
  update public.profiles set display_name = v_name where id = v_user and display_name = '' and v_name <> '';
  return v_card.id;
end;
$$;

revoke all on function public.is_card_member(uuid), public.is_card_owner(uuid), public.card_complete(uuid),
  public.card_unlocked(uuid), public.secret_revealed(uuid), public.join_card(text, text, text),
  public.invite_preview(text) from public;
grant execute on function public.is_card_member(uuid), public.is_card_owner(uuid), public.card_unlocked(uuid),
  public.secret_revealed(uuid), public.join_card(text, text, text) to authenticated;
grant execute on function public.invite_preview(text) to anon, authenticated;
grant execute on function public.card_complete(uuid) to service_role;
