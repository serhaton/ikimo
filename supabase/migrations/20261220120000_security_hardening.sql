-- Güvenlik sıkılaştırması (20 Aralık 2026 incelemesi).
--
-- 1. Davet kodları 8 karakter (≈1,1 trilyon olasılık; uygulama kodu kriptografik rastgele
--    üretir). Kod tahminiyle başkasının kartına ulaşmak pratikte imkânsız olur.
-- 2. Davet önizlemesi yalnızca geçerli (ya da zaten üye olunan) kodda kartı gösterir; süresi
--    dolmuş, dolmuş ya da kullanılmış kod hiçbir şey açmaz. Önizlemede gerçek kullanıcı
--    kimlikleri yer almaz (koltuk numarasından türeyen takma kimlikler).
-- 3. Gizli işin yazarı, kartı ve konumu sonradan değişmez: kart sahibi yazar alanını kendine
--    çevirip ortağının gizli işini önceden göremez.
-- 4. Yardımcı fonksiyonlar girişsiz (anon) çağrılamaz.
-- 5. Ölü davetler her gün silinir.

-- 1. Kod biçimi. Yayın öncesi: eski 6 karakterli deneme davetleri silinir.
delete from public.invites where code !~ '^[2-9A-HJ-NP-Z]{8}$';
alter table public.invites drop constraint if exists invites_code_check;
alter table public.invites add constraint invites_code_check check (code ~ '^[2-9A-HJ-NP-Z]{8}$');

-- 2. Önizleme.
create or replace function public.invite_preview(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));
  v_invite public.invites%rowtype;
  v_card public.cards%rowtype;
  v_members int;
  v_status text;
  v_owner_seat int;
begin
  select * into v_invite from public.invites where code = v_code;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;
  select * into v_card from public.cards where id = v_invite.card_id;
  select count(*) into v_members from public.card_members where card_id = v_card.id;
  v_status := case
    when exists (select 1 from public.card_members m where m.card_id = v_card.id and m.user_id = (select auth.uid())) then 'member'
    when v_invite.expires_at < now() or v_card.archived then 'expired'
    when v_invite.uses_left <= 0 or v_members >= v_card.max_members then 'full'
    else 'ok' end;
  -- Geçersiz kod kartın hiçbir bilgisini açmaz.
  if v_status not in ('ok', 'member') then
    return jsonb_build_object('status', v_status);
  end if;
  select seat into v_owner_seat from public.card_members where card_id = v_card.id and user_id = v_card.owner_id;
  return jsonb_build_object(
    'status', v_status,
    'card', jsonb_build_object(
      'id', v_card.id, 'kind', v_card.kind, 'completion_rule', v_card.completion_rule, 'title', v_card.title,
      'theme', v_card.theme, 'stamp', v_card.stamp, 'color', v_card.color, 'slots', v_card.slots,
      'center_label', v_card.center_label, 'opens_on', v_card.opens_on, 'max_members', v_card.max_members,
      'owner_id', 'seat-' || coalesce(v_owner_seat, 0)),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', 'seat-' || m.seat, 'seat', m.seat, 'role', m.role,
                                          'display_name', m.display_name, 'color', m.color) order by m.seat)
      from public.card_members m where m.card_id = v_card.id), '[]'::jsonb),
    'item_count', (select count(*) from public.card_items i where i.card_id = v_card.id),
    'punches', coalesce((
      select jsonb_agg(jsonb_build_object('slot', p.slot, 'user_id', 'seat-' || m.seat, 'period', p.period))
      from public.punches p join public.card_members m on m.card_id = p.card_id and m.user_id = p.user_id
      where p.card_id = v_card.id), '[]'::jsonb)
  );
end;
$$;

-- 3. İşin kimliği sabit; gizli işin türü de.
create or replace function private.guard_item_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.card_id <> old.card_id or new.author_id <> old.author_id or new.position <> old.position
     or ((old.kind = 'secret' or new.kind = 'secret') and new.kind <> old.kind) then
    raise exception 'item identity is immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists on_item_updated on public.card_items;
create trigger on_item_updated before update on public.card_items
  for each row execute function private.guard_item_update();

-- Gizli iş yalnızca gizli başlığın yazarı damgasını vurunca açılır (yazar iki tablodan da okunur).
create or replace function public.secret_revealed(p_item uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.card_items i
    join public.card_item_secrets s on s.item_id = i.id and s.author_id = i.author_id
    join public.punches p on p.card_id = i.card_id and p.slot = i.position and p.user_id = s.author_id
    where i.id = p_item
  );
$$;

-- 4. Yardımcılar yalnızca giriş yapmış kullanıcıya (Supabase varsayılan yetkisi anon'a da veriyordu).
revoke execute on function public.is_card_member(uuid), public.is_card_owner(uuid), public.card_complete(uuid),
  public.card_unlocked(uuid), public.secret_revealed(uuid), public.join_card(text, text, text) from anon;
revoke execute on function public.card_complete(uuid) from authenticated;

-- 5. Ölü davetler: süresi bir günden fazla geçmiş ya da hakkı bitmiş olanlar her gece silinir.
select cron.unschedule('ikimo-invite-cleanup') where exists (select 1 from cron.job where jobname = 'ikimo-invite-cleanup');
select cron.schedule('ikimo-invite-cleanup', '17 3 * * *', $cron$
  delete from public.invites where expires_at < now() - interval '1 day' or uses_left <= 0;
$cron$);
