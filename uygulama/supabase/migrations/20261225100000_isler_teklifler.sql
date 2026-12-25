-- İş açma, teklif, mesaj, bildirim, şikayet. Yazma işlemleri yalnızca aşağıdaki fonksiyonlardan yapılır.

-- ---------- profil ----------
alter table public.profiller
  add column ilce text check (char_length(ilce) <= 40),
  add column aciklama text check (char_length(aciklama) <= 500),
  add column deneyim_yili smallint check (deneyim_yili between 0 and 70),
  add column ekip_sayisi smallint check (ekip_sayisi between 1 and 500),
  add column gizlilik text not null default 'kural' check (gizlilik in ('kural', 'herkes', 'mesaj'));

create function public.benim_profil_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiller where kullanici_id = auth.uid()
$$;

create function public.benim_profilim() returns setof public.profiller
language sql stable security definer set search_path = '' as $$
  select * from public.profiller where kullanici_id = auth.uid()
$$;

create function public.bugun() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Istanbul')::date
$$;

-- Profil sayfaları girişli herkese açık; telefon burada tutulmaz.
drop policy "kendi profilini gor" on public.profiller;
create policy "profiller gorulur" on public.profiller for select to authenticated using (true);
revoke select on public.profiller from authenticated;
grant select (id, tur, ad, yetkili, il, ilce, meslekler, aciklama, deneyim_yili, ekip_sayisi) on public.profiller to authenticated;
grant update (ilce, aciklama, deneyim_yili, ekip_sayisi, gizlilik) on public.profiller to authenticated;

-- ---------- engel ve şikayet ----------
create table public.engeller (
  engelleyen uuid not null references public.profiller (id) on delete cascade,
  engellenen uuid not null references public.profiller (id) on delete cascade,
  primary key (engelleyen, engellenen)
);
create table public.sikayetler (
  id uuid primary key default gen_random_uuid(),
  sikayet_eden uuid references public.profiller (id) on delete set null,
  hedef uuid references public.profiller (id) on delete set null,
  sebep text not null check (char_length(sebep) between 1 and 60),
  aciklama text check (char_length(aciklama) <= 500),
  zaman timestamptz not null default now()
);

create function public.engelli_mi(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.engeller
    where (engelleyen = a and engellenen = b) or (engelleyen = b and engellenen = a))
$$;

-- ---------- proje, iş kalemi ----------
create table public.projeler (
  id uuid primary key default gen_random_uuid(),
  firma_id uuid not null references public.profiller (id) on delete cascade,
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  il smallint not null check (il between 1 and 81),
  ilce text not null check (char_length(ilce) between 1 and 40),
  mahalle text check (char_length(mahalle) <= 60),
  bina_tipi text not null check (char_length(bina_tipi) <= 20),
  daire integer check (daire between 0 and 10000),
  kat integer check (kat between 0 and 200),
  metrekare numeric(12,2) check (metrekare > 0),
  baslangic text check (char_length(baslangic) <= 40),
  son_teklif date not null,
  odeme text[] not null default '{}',
  santiye text[] not null default '{}',
  istenen text[] not null default '{}',
  arayabilsin boolean not null default false,
  durum text not null default 'acik' check (durum in ('acik', 'kapali')),
  olusturma timestamptz not null default now()
);
create index projeler_firma on public.projeler (firma_id);
create index projeler_il on public.projeler (il) where durum = 'acik';

create table public.kalemler (
  id uuid primary key default gen_random_uuid(),
  proje_id uuid not null references public.projeler (id) on delete cascade,
  meslek text not null check (char_length(meslek) between 1 and 40),
  malzeme_turu text check (char_length(malzeme_turu) <= 40),
  miktar numeric(12,2) not null check (miktar > 0),
  birim text not null check (birim in ('m²', 'nokta', 'daire', 'mt', 'm³', 'ton', 'adet', 'götürü')),
  mod text not null check (mod in ('iscilik', 'malzeme', 'ikisi')),
  aciklama text check (char_length(aciklama) <= 500),
  durum text not null default 'acik' check (durum in ('acik', 'kapali')),
  secilen_iscilik uuid,
  secilen_malzeme uuid,
  sira smallint not null default 0
);
create index kalemler_proje on public.kalemler (proje_id);

create table public.malzeme_satirlari (
  id uuid primary key default gen_random_uuid(),
  kalem_id uuid not null references public.kalemler (id) on delete cascade,
  ad text not null check (char_length(btrim(ad)) between 1 and 80),
  miktar numeric(12,2) not null check (miktar > 0),
  birim text not null check (char_length(birim) between 1 and 12),
  sira smallint not null default 0
);
create index malzeme_satirlari_kalem on public.malzeme_satirlari (kalem_id);

-- ---------- teklif ----------
create table public.teklifler (
  id uuid primary key default gen_random_uuid(),
  kalem_id uuid not null references public.kalemler (id) on delete cascade,
  veren_id uuid not null references public.profiller (id) on delete cascade,
  tur text not null check (tur in ('iscilik', 'malzeme')),
  birim_fiyat numeric(14,2) check (birim_fiyat > 0),
  toplam numeric(14,2) not null check (toplam > 0),
  eksik_satir smallint not null default 0,
  kdv_dahil boolean not null default false,
  nakliye numeric(14,2) not null default 0 check (nakliye >= 0),
  sure_gun integer check (sure_gun between 0 and 3650),
  dahil text[] not null default '{}',
  marka text check (char_length(marka) <= 80),
  baslama text check (char_length(baslama) <= 40),
  gecerlilik date not null,
  garanti text check (char_length(garanti) <= 60),
  aciklama text check (char_length(aciklama) <= 500),
  durum text not null default 'gonderildi' check (durum in ('gonderildi', 'geri_cekildi')),
  guncelleme timestamptz not null default now(),
  unique (kalem_id, veren_id, tur)
);
create index teklifler_veren on public.teklifler (veren_id);

alter table public.kalemler
  add constraint kalemler_secilen_iscilik_fkey foreign key (secilen_iscilik) references public.teklifler (id) on delete set null,
  add constraint kalemler_secilen_malzeme_fkey foreign key (secilen_malzeme) references public.teklifler (id) on delete set null;

create table public.teklif_satirlari (
  teklif_id uuid not null references public.teklifler (id) on delete cascade,
  satir_id uuid not null references public.malzeme_satirlari (id) on delete cascade,
  birim_fiyat numeric(14,2) not null check (birim_fiyat > 0),
  primary key (teklif_id, satir_id)
);

-- ---------- mesaj, numara paylaşımı, bildirim, yapılan işler ----------
create table public.mesajlar (
  id uuid primary key default gen_random_uuid(),
  gonderen uuid not null references public.profiller (id) on delete cascade,
  alici uuid not null references public.profiller (id) on delete cascade,
  metin text not null check (char_length(btrim(metin)) between 1 and 1000),
  okundu boolean not null default false,
  zaman timestamptz not null default clock_timestamp()
);
create index mesajlar_gonderen on public.mesajlar (gonderen, zaman);
create index mesajlar_alici on public.mesajlar (alici, zaman);

create table public.numara_paylasimlari (
  veren uuid not null references public.profiller (id) on delete cascade,
  alan uuid not null references public.profiller (id) on delete cascade,
  primary key (veren, alan)
);

create table public.bildirimler (
  id uuid primary key default gen_random_uuid(),
  alici uuid not null references public.profiller (id) on delete cascade,
  baslik text not null,
  metin text not null,
  yol text not null,
  okundu boolean not null default false,
  zaman timestamptz not null default clock_timestamp()
);
create index bildirimler_alici on public.bildirimler (alici, zaman);

create table public.isler (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default public.benim_profil_id() references public.profiller (id) on delete cascade,
  ad text not null check (char_length(btrim(ad)) between 2 and 80),
  aciklama text check (char_length(aciklama) <= 500),
  yer text check (char_length(yer) <= 60),
  fotograflar text[] not null default '{}' check (cardinality(fotograflar) <= 8),
  olusturma timestamptz not null default now()
);
create index isler_profil on public.isler (profil_id);

-- ---------- okuma yetkileri ----------
create function public.teklif_verdim(p_proje uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teklifler t join public.kalemler k on k.id = t.kalem_id
    where k.proje_id = p_proje and t.veren_id = public.benim_profil_id())
$$;

create function public.kalem_sahibi(p_kalem uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select p.firma_id from public.kalemler k join public.projeler p on p.id = k.proje_id where k.id = p_kalem
$$;

do $$
declare t text;
begin
  foreach t in array array['engeller','sikayetler','projeler','kalemler','malzeme_satirlari','teklifler',
                           'teklif_satirlari','mesajlar','numara_paylasimlari','bildirimler','isler']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.projeler, public.kalemler, public.malzeme_satirlari, public.teklifler,
  public.teklif_satirlari, public.mesajlar, public.bildirimler, public.isler, public.engeller to authenticated;
grant insert (ad, aciklama, yer, fotograflar), delete on public.isler to authenticated;
grant update (okundu) on public.bildirimler to authenticated;

create policy okuma on public.projeler for select to authenticated using (
  firma_id = public.benim_profil_id()
  or (durum = 'acik' and not public.engelli_mi(firma_id, public.benim_profil_id()))
  or public.teklif_verdim(id));
create policy okuma on public.kalemler for select to authenticated
  using (exists (select 1 from public.projeler p where p.id = proje_id));
create policy okuma on public.malzeme_satirlari for select to authenticated
  using (exists (select 1 from public.kalemler k where k.id = kalem_id));
-- Kapalı teklif: yalnızca veren ve işin sahibi görür.
create policy okuma on public.teklifler for select to authenticated
  using (veren_id = public.benim_profil_id() or public.kalem_sahibi(kalem_id) = public.benim_profil_id());
create policy okuma on public.teklif_satirlari for select to authenticated
  using (exists (select 1 from public.teklifler t where t.id = teklif_id));
create policy okuma on public.mesajlar for select to authenticated
  using (gonderen = public.benim_profil_id() or alici = public.benim_profil_id());
create policy okuma on public.bildirimler for select to authenticated using (alici = public.benim_profil_id());
create policy isaretle on public.bildirimler for update to authenticated
  using (alici = public.benim_profil_id()) with check (alici = public.benim_profil_id());
create policy okuma on public.isler for select to authenticated using (true);
create policy ekleme on public.isler for insert to authenticated with check (profil_id = public.benim_profil_id());
create policy silme on public.isler for delete to authenticated using (profil_id = public.benim_profil_id());
create policy okuma on public.engeller for select to authenticated using (engelleyen = public.benim_profil_id());

-- ---------- işlemler ----------
create function public.gerekli_profil(p_tur public.profil_turu default null) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare r public.profiller;
begin
  select * into r from public.profiller where kullanici_id = auth.uid();
  if r.id is null then raise exception 'Önce kayıt ol.'; end if;
  if p_tur is not null and r.tur <> p_tur then raise exception 'Bu işlem senin hesap türüne açık değil.'; end if;
  return r.id;
end $$;

create function public.is_ac(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := public.gerekli_profil('firma');
  yeni uuid; k jsonb; s jsonb; kid uuid; i int := 0; j int;
begin
  if (p->>'son_teklif')::date < public.bugun() then raise exception 'Son teklif tarihi geçmiş olamaz.'; end if;
  if jsonb_array_length(coalesce(p->'kalemler', '[]')) not between 1 and 40 then raise exception 'En az bir iş kalemi ekle.'; end if;
  insert into public.projeler (firma_id, ad, il, ilce, mahalle, bina_tipi, daire, kat, metrekare, baslangic, son_teklif, odeme, santiye, istenen, arayabilsin)
  values (ben, btrim(p->>'ad'), (p->>'il')::smallint, p->>'ilce', nullif(btrim(p->>'mahalle'), ''), p->>'bina_tipi',
    (p->>'daire')::int, (p->>'kat')::int, (p->>'metrekare')::numeric, nullif(btrim(p->>'baslangic'), ''), (p->>'son_teklif')::date,
    array(select jsonb_array_elements_text(coalesce(p->'odeme', '[]'))),
    array(select jsonb_array_elements_text(coalesce(p->'santiye', '[]'))),
    array(select jsonb_array_elements_text(coalesce(p->'istenen', '[]'))),
    coalesce((p->>'arayabilsin')::boolean, false))
  returning id into yeni;

  for k in select * from jsonb_array_elements(p->'kalemler') loop
    insert into public.kalemler (proje_id, meslek, malzeme_turu, miktar, birim, mod, aciklama, sira)
    values (yeni, k->>'meslek', k->>'malzeme_turu', (k->>'miktar')::numeric, k->>'birim', k->>'mod', nullif(btrim(k->>'aciklama'), ''), i)
    returning id into kid;
    i := i + 1;
    if k->>'mod' <> 'iscilik' then
      if jsonb_array_length(coalesce(k->'satirlar', '[]')) not between 1 and 100 then
        raise exception '% için en az bir malzeme satırı ekle.', k->>'meslek';
      end if;
      j := 0;
      for s in select * from jsonb_array_elements(k->'satirlar') loop
        insert into public.malzeme_satirlari (kalem_id, ad, miktar, birim, sira)
        values (kid, btrim(s->>'ad'), (s->>'miktar')::numeric, s->>'birim', j);
        j := j + 1;
      end loop;
    end if;
  end loop;

  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct on (pr.id) pr.id, 'Sana uygun yeni iş', k2.meslek || ' · ' || (p->>'ilce'), '/is/' || k2.id
  from public.kalemler k2 join public.profiller pr on pr.il = (p->>'il')::smallint and (
       (pr.tur = 'usta' and k2.mod <> 'malzeme' and k2.meslek = any (pr.meslekler))
    or (pr.tur = 'malzemeci' and k2.mod <> 'iscilik' and k2.malzeme_turu = any (pr.meslekler)))
  where k2.proje_id = yeni and not public.engelli_mi(ben, pr.id);
  return yeni;
end $$;

create function public.kalem_kapat(p_kalem uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.kalem_sahibi(p_kalem) is distinct from public.gerekli_profil('firma') then raise exception 'Bu iş senin değil.'; end if;
  update public.kalemler set durum = 'kapali' where id = p_kalem;
  update public.projeler p set durum = 'kapali'
    where p.id = (select proje_id from public.kalemler where id = p_kalem)
      and not exists (select 1 from public.kalemler k where k.proje_id = p.id and k.durum = 'acik');
end $$;

create function public.teklif_ver(p_kalem uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := public.gerekli_profil();
  benim_turum public.profil_turu;
  k public.kalemler; pr public.projeler;
  v_tur text; v_birim numeric; v_toplam numeric := 0; v_eksik int := 0; v_nakliye numeric := 0;
  v_gecerlilik date := (p->>'gecerlilik')::date;
  yeni uuid; s record; fiyat numeric;
begin
  select tur into benim_turum from public.profiller where id = ben;
  if benim_turum = 'firma' then raise exception 'Firma hesabı teklif veremez.'; end if;
  v_tur := case when benim_turum = 'usta' then 'iscilik' else 'malzeme' end;

  select * into k from public.kalemler where id = p_kalem for update;
  select * into pr from public.projeler where id = k.proje_id;
  if k.id is null or k.durum <> 'acik' or pr.durum <> 'acik' then raise exception 'Bu iş teklife kapalı.'; end if;
  if pr.son_teklif < public.bugun() then raise exception 'Son teklif tarihi geçti.'; end if;
  if public.engelli_mi(pr.firma_id, ben) then raise exception 'Bu işe teklif veremezsin.'; end if;
  if (v_tur = 'iscilik' and k.mod = 'malzeme') or (v_tur = 'malzeme' and k.mod = 'iscilik') then
    raise exception 'Bu kalem için bu tür teklif istenmiyor.';
  end if;
  if v_gecerlilik is null or v_gecerlilik < public.bugun() then raise exception 'Geçerlilik tarihi bugün ya da sonrası olmalı.'; end if;

  if v_tur = 'iscilik' then
    v_birim := (p->>'birim_fiyat')::numeric;
    if v_birim is null or v_birim <= 0 then raise exception 'Fiyat yaz.'; end if;
    v_toplam := round(v_birim * case when k.birim = 'götürü' then 1 else k.miktar end, 2);
  else
    v_nakliye := coalesce((p->>'nakliye')::numeric, 0);
    for s in select id, miktar from public.malzeme_satirlari where kalem_id = k.id loop
      fiyat := (p->'satirlar'->>s.id::text)::numeric;
      if fiyat is null or fiyat <= 0 then v_eksik := v_eksik + 1;
      else v_toplam := v_toplam + round(fiyat * s.miktar, 2); end if;
    end loop;
    if v_toplam = 0 then raise exception 'En az bir malzemeye fiyat yaz.'; end if;
    v_toplam := v_toplam + v_nakliye;
  end if;

  -- Fiyatı değişen teklif artık "seçildi" sayılmaz.
  update public.kalemler set
    secilen_iscilik = case when v_tur = 'iscilik' and secilen_iscilik in (select id from public.teklifler where veren_id = ben) then null else secilen_iscilik end,
    secilen_malzeme = case when v_tur = 'malzeme' and secilen_malzeme in (select id from public.teklifler where veren_id = ben) then null else secilen_malzeme end
  where id = k.id;

  insert into public.teklifler as t (kalem_id, veren_id, tur, birim_fiyat, toplam, eksik_satir, kdv_dahil, nakliye, sure_gun, dahil, marka, baslama, gecerlilik, garanti, aciklama)
  values (k.id, ben, v_tur, v_birim, v_toplam, v_eksik, coalesce((p->>'kdv_dahil')::boolean, false), v_nakliye, (p->>'sure_gun')::int,
    array(select jsonb_array_elements_text(coalesce(p->'dahil', '[]'))), nullif(btrim(p->>'marka'), ''), nullif(btrim(p->>'baslama'), ''),
    v_gecerlilik, nullif(btrim(p->>'garanti'), ''), nullif(btrim(p->>'aciklama'), ''))
  on conflict (kalem_id, veren_id, tur) do update set
    birim_fiyat = excluded.birim_fiyat, toplam = excluded.toplam, eksik_satir = excluded.eksik_satir, kdv_dahil = excluded.kdv_dahil,
    nakliye = excluded.nakliye, sure_gun = excluded.sure_gun, dahil = excluded.dahil, marka = excluded.marka, baslama = excluded.baslama,
    gecerlilik = excluded.gecerlilik, garanti = excluded.garanti, aciklama = excluded.aciklama, durum = 'gonderildi', guncelleme = now()
  returning t.id into yeni;

  delete from public.teklif_satirlari where teklif_id = yeni;
  if v_tur = 'malzeme' then
    insert into public.teklif_satirlari (teklif_id, satir_id, birim_fiyat)
    select yeni, m.id, (p->'satirlar'->>m.id::text)::numeric from public.malzeme_satirlari m
    where m.kalem_id = k.id and (p->'satirlar'->>m.id::text)::numeric > 0;
  end if;

  insert into public.bildirimler (alici, baslik, metin, yol)
  values (pr.firma_id, case when v_tur = 'iscilik' then 'Yeni işçilik teklifi' else 'Yeni malzeme teklifi' end,
    k.meslek || ' · ' || pr.ad, '/kalem/' || k.id);
  return yeni;
end $$;

create function public.teklif_geri_cek(p_teklif uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil();
begin
  update public.teklifler set durum = 'geri_cekildi', guncelleme = now() where id = p_teklif and veren_id = ben;
  if not found then raise exception 'Bu teklif senin değil.'; end if;
  update public.kalemler set secilen_iscilik = null where secilen_iscilik = p_teklif;
  update public.kalemler set secilen_malzeme = null where secilen_malzeme = p_teklif;
end $$;

create function public.teklif_sec(p_teklif uuid, p_sec boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.teklifler; k public.kalemler;
begin
  select * into t from public.teklifler where id = p_teklif;
  if t.id is null or public.kalem_sahibi(t.kalem_id) is distinct from public.gerekli_profil('firma') then
    raise exception 'Bu teklifi seçemezsin.';
  end if;
  select * into k from public.kalemler where id = t.kalem_id for update;
  if k.durum <> 'acik' then raise exception 'Kalem kapalı.'; end if;
  if p_sec and (t.durum <> 'gonderildi' or t.gecerlilik < public.bugun()) then raise exception 'Teklifin süresi dolmuş ya da geri çekilmiş.'; end if;
  if t.tur = 'iscilik' then
    update public.kalemler set secilen_iscilik = case when p_sec then t.id end where id = k.id;
  else
    update public.kalemler set secilen_malzeme = case when p_sec then t.id end where id = k.id;
  end if;
  if p_sec then
    insert into public.bildirimler (alici, baslik, metin, yol)
    values (t.veren_id, 'Teklifin seçildi', k.meslek, '/is/' || k.id);
  end if;
end $$;

-- Telefon numarası yalnızca görünme kuralı sağlanınca sunucudan çıkar.
create function public.telefon_getir(p_profil uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  ben uuid := public.gerekli_profil();
  h public.profiller; izin boolean;
begin
  select * into h from public.profiller where id = p_profil;
  if h.id is null or h.id = ben or public.engelli_mi(ben, h.id) then return null; end if;
  izin :=
    h.gizlilik = 'herkes'
    or exists (select 1 from public.numara_paylasimlari where veren = h.id and alan = ben)
    or (h.gizlilik = 'kural' and (
      -- Teklif verenin numarasını iş sahibi firma görür.
      exists (select 1 from public.teklifler t where t.veren_id = h.id and t.durum = 'gonderildi' and public.kalem_sahibi(t.kalem_id) = ben)
      -- Firmanın numarasını teklifi seçilen görür; firma izin verdiyse her teklif veren.
      or exists (select 1 from public.teklifler t join public.kalemler k on k.id = t.kalem_id join public.projeler p on p.id = k.proje_id
                 where t.veren_id = ben and t.durum = 'gonderildi' and p.firma_id = h.id
                   and (p.arayabilsin or t.id in (k.secilen_iscilik, k.secilen_malzeme)))));
  if not izin then return null; end if;
  return (select '+' || ltrim(phone, '+') from auth.users where id = h.kullanici_id);
end $$;

create function public.numarami_paylas(p_alan uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil();
begin
  if p_alan = ben or public.engelli_mi(ben, p_alan) then raise exception 'Paylaşılamadı.'; end if;
  insert into public.numara_paylasimlari values (ben, p_alan) on conflict do nothing;
end $$;

create function public.mesaj_gonder(p_alici uuid, p_metin text) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil(); v_ad text;
begin
  if p_alici = ben then raise exception 'Kendine mesaj atamazsın.'; end if;
  if public.engelli_mi(ben, p_alici) then raise exception 'Bu kişiye mesaj gönderilemiyor.'; end if;
  if (select count(*) from public.mesajlar where gonderen = ben and zaman > now() - interval '1 minute') >= 30 then
    raise exception 'Çok hızlı yazıyorsun, biraz bekle.';
  end if;
  insert into public.mesajlar (gonderen, alici, metin) values (ben, p_alici, btrim(p_metin));
end $$;

create function public.okundu_yap(p_kisi uuid) returns void
language sql security definer set search_path = '' as $$
  update public.mesajlar set okundu = true where alici = public.benim_profil_id() and gonderen = p_kisi and not okundu
$$;

create function public.sohbetlerim() returns table (kisi_id uuid, ad text, son_metin text, zaman timestamptz, okunmamis bigint)
language sql stable security definer set search_path = '' as $$
  with m as (
    select case when gonderen = public.benim_profil_id() then alici else gonderen end as kisi, *
    from public.mesajlar where public.benim_profil_id() in (gonderen, alici)
  )
  select s.kisi, p.ad, s.metin, s.zaman,
    (select count(*) from m x where x.kisi = s.kisi and x.alici = public.benim_profil_id() and not x.okundu)
  from (select distinct on (kisi) kisi, metin, zaman from m order by kisi, zaman desc) s
  join public.profiller p on p.id = s.kisi
  where not public.engelli_mi(public.benim_profil_id(), s.kisi)
  order by s.zaman desc
$$;

create function public.sikayet_et(p_hedef uuid, p_sebep text, p_aciklama text, p_engelle boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil();
begin
  if p_hedef = ben then raise exception 'Kendini şikayet edemezsin.'; end if;
  insert into public.sikayetler (sikayet_eden, hedef, sebep, aciklama) values (ben, p_hedef, p_sebep, nullif(btrim(p_aciklama), ''));
  if p_engelle then insert into public.engeller values (ben, p_hedef) on conflict do nothing; end if;
end $$;

create function public.engel_kaldir(p_hedef uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.engeller where engelleyen = public.benim_profil_id() and engellenen = p_hedef
$$;

create function public.hesabimi_sil() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Giriş yapılmamış.'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Fonksiyonlar yalnızca girişli kullanıcıya açık.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
