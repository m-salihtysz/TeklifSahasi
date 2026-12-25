-- İlk adım: giriş yapan kişinin profili.
create type public.profil_turu as enum ('firma', 'usta', 'malzemeci');

create table public.profiller (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  tur public.profil_turu not null,
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  yetkili text check (char_length(yetkili) <= 80),
  il smallint not null check (il between 1 and 81),
  meslekler text[] not null default '{}' check (cardinality(meslekler) <= 40),
  sartlar_onay_at timestamptz not null default now(),
  olusturma timestamptz not null default now(),
  guncelleme timestamptz not null default now(),
  -- Usta mesleğini, malzemeci ne sattığını belirtmek zorunda.
  constraint meslek_gerekli check (tur = 'firma' or cardinality(meslekler) >= 1)
);

create function public.guncelleme_zamani() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.guncelleme := now();
  return new;
end;
$$;

create trigger profiller_guncelleme before update on public.profiller
  for each row execute function public.guncelleme_zamani();

-- Herkes yalnızca kendi profilini görür ve değiştirir.
-- Başkalarının profil sayfaları sonraki adımda, telefon sızdırmayan ayrı bir görünümle açılacak.
alter table public.profiller enable row level security;

create policy "kendi profilini gor" on public.profiller
  for select to authenticated using (kullanici_id = (select auth.uid()));
create policy "kendi profilini ac" on public.profiller
  for insert to authenticated with check (kullanici_id = (select auth.uid()));
create policy "kendi profilini duzenle" on public.profiller
  for update to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (kullanici_id = (select auth.uid()));

-- Sütun bazında yetki: sahibi, türü ve onay zamanı istemciden değiştirilemez.
revoke all on public.profiller from anon, authenticated;
grant select on public.profiller to authenticated;
grant insert (tur, ad, yetkili, il, meslekler) on public.profiller to authenticated;
grant update (ad, yetkili, il, meslekler) on public.profiller to authenticated;
