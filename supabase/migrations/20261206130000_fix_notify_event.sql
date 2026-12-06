-- Düzeltme: tetikleyici üç tabloda da çalışır; alanlara satırın JSON hâlinden bakılır
-- (plpgsql, satırda olmayan `new.seat` / `new.kind` alanında hata verir).
create or replace function private.notify_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := to_jsonb(new);
begin
  if tg_table_name = 'card_members' and (v_row ->> 'seat')::int = 0 then
    return new;
  end if;
  if tg_table_name = 'card_items' and v_row ->> 'kind' <> 'secret' then
    return new;
  end if;
  perform private.call_function('notify', jsonb_build_object('table', tg_table_name, 'record', v_row));
  return new;
end;
$$;
