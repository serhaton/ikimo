-- Satır bazlı yetki. Kartı yalnızca üyeleri okur ve yazar; kullanıcı yalnızca kendi adına damga
-- ekler ve yalnızca kendi satırını siler. Gizli iş başlıkları ve kilitli ödüller burada korunur.

alter table public.profiles enable row level security;
alter table public.cards enable row level security;
alter table public.card_members enable row level security;
alter table public.card_items enable row level security;
alter table public.card_item_secrets enable row level security;
alter table public.punches enable row level security;
alter table public.invites enable row level security;
alter table public.rewards enable row level security;
alter table public.device_tokens enable row level security;
alter table public.entitlements enable row level security;
alter table public.seasons enable row level security;
alter table private.config enable row level security;
alter table private.notification_log enable row level security;
alter table private.prayer_cache enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant usage on schema private to service_role;
grant all on all tables in schema private to service_role;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.cards to authenticated;
grant select, update, delete on public.card_members to authenticated;
grant select, insert, update, delete on public.card_items to authenticated;
grant select, insert, update, delete on public.card_item_secrets to authenticated;
grant select, insert, update, delete on public.punches to authenticated;
grant select, insert, delete on public.invites to authenticated;
grant select, insert, update, delete on public.rewards to authenticated;
grant select, insert, update, delete on public.device_tokens to authenticated;
grant select, insert, update on public.entitlements to authenticated;
grant select on public.seasons to anon, authenticated;

-- profiles: yalnızca kendi satırı.
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- cards: üyeler okur; sahibi oluşturur, değiştirir, siler.
create policy cards_select on public.cards for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_card_member(id));
create policy cards_insert on public.cards for insert to authenticated with check (owner_id = (select auth.uid()));
create policy cards_update on public.cards for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy cards_delete on public.cards for delete to authenticated using (owner_id = (select auth.uid()));

-- card_members: üyeler okur; ekleme yalnızca tetikleyici ve join_card ile; üye ayrılır, sahibi çıkarır.
create policy members_select on public.card_members for select to authenticated using (public.is_card_member(card_id));
create policy members_update on public.card_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy members_delete on public.card_members for delete to authenticated
  using (
    (user_id = (select auth.uid()) and not public.is_card_owner(card_id))
    or (user_id <> (select auth.uid()) and public.is_card_owner(card_id))
  );

-- card_items: üyeler okur ve kendi adına ekler; yazarı ya da kart sahibi değiştirir, siler.
create policy items_select on public.card_items for select to authenticated using (public.is_card_member(card_id));
create policy items_insert on public.card_items for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_card_member(card_id));
create policy items_update on public.card_items for update to authenticated
  using (public.is_card_member(card_id) and (author_id = (select auth.uid()) or public.is_card_owner(card_id)))
  with check (public.is_card_member(card_id));
create policy items_delete on public.card_items for delete to authenticated
  using (public.is_card_member(card_id) and (author_id = (select auth.uid()) or public.is_card_owner(card_id)));

-- card_item_secrets: yazarı her zaman; diğer üye ancak iş yapılınca.
create policy secrets_select on public.card_item_secrets for select to authenticated
  using (author_id = (select auth.uid()) or (public.is_card_member(card_id) and public.secret_revealed(item_id)));
create policy secrets_insert on public.card_item_secrets for insert to authenticated
  with check (
    author_id = (select auth.uid()) and public.is_card_member(card_id)
    and exists (select 1 from public.card_items i
                where i.id = item_id and i.card_id = card_item_secrets.card_id
                  and i.author_id = (select auth.uid()) and i.kind = 'secret')
  );
create policy secrets_update on public.card_item_secrets for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy secrets_delete on public.card_item_secrets for delete to authenticated using (author_id = (select auth.uid()));

-- punches: üyeler okur; herkes yalnızca kendi adına ekler, notunu değiştirir, kendi satırını siler.
create policy punches_select on public.punches for select to authenticated using (public.is_card_member(card_id));
create policy punches_insert on public.punches for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_card_member(card_id));
create policy punches_update on public.punches for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy punches_delete on public.punches for delete to authenticated using (user_id = (select auth.uid()));

-- invites: üyeler okur; kart sahibi üretir ve siler. Katılma join_card ile.
create policy invites_select on public.invites for select to authenticated using (public.is_card_member(card_id));
create policy invites_insert on public.invites for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_card_owner(card_id));
create policy invites_delete on public.invites for delete to authenticated using (public.is_card_owner(card_id));

-- rewards: yazarı her zaman; diğer üye ancak kart dolunca ya da açılış günü gelince.
create policy rewards_select on public.rewards for select to authenticated
  using (author_id = (select auth.uid()) or (public.is_card_member(card_id) and public.card_unlocked(card_id)));
create policy rewards_insert on public.rewards for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_card_member(card_id));
create policy rewards_update on public.rewards for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy rewards_delete on public.rewards for delete to authenticated using (author_id = (select auth.uid()));

-- device_tokens, entitlements: yalnızca kendi satırı.
create policy tokens_all on public.device_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy entitlements_select on public.entitlements for select to authenticated using (user_id = (select auth.uid()));
create policy entitlements_insert on public.entitlements for insert to authenticated with check (user_id = (select auth.uid()));
create policy entitlements_update on public.entitlements for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- seasons: herkes okur, kimse yazamaz (panelden ya da göçle güncellenir).
create policy seasons_select on public.seasons for select to anon, authenticated using (true);
