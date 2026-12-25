-- Taslak ekranlardaki kalan alanlar ve işlemler.

-- ---------- profil ----------
alter table public.profiller drop column musaitlik;
alter table public.profiller
  add column kurulus_yili smallint check (kurulus_yili between 1900 and 2100),
  add column adres text check (char_length(adres) <= 120),
  add column faaliyet text[] not null default '{}' check (cardinality(faaliyet) <= 12),
  add column ilceler text[] not null default '{}' check (cardinality(ilceler) <= 60),
  add column sehir_disi text check (sehir_disi in ('gitmem', 'konaklama', 'her_yer')),
  add column whatsapp boolean not null default true,
  add column bildirim_kapali text[] not null default '{}',
  add column usta_sayisi smallint check (usta_sayisi between 0 and 200),
  add column kalfa_sayisi smallint check (kalfa_sayisi between 0 and 200),
  add column cirak_sayisi smallint check (cirak_sayisi between 0 and 200),
  add column musait text check (musait in ('hemen', 'tarih', 'dolu')),
  add column musait_tarih date;
grant select (kurulus_yili, adres, faaliyet, ilceler, sehir_disi, whatsapp, usta_sayisi, kalfa_sayisi, cirak_sayisi, musait, musait_tarih)
  on public.profiller to authenticated;
grant update (kurulus_yili, adres, faaliyet, ilceler, sehir_disi, whatsapp, bildirim_kapali, usta_sayisi, kalfa_sayisi, cirak_sayisi, musait, musait_tarih)
  on public.profiller to authenticated;

-- ---------- proje, kalem, teklif ----------
alter table public.projeler
  add column fotograflar text[] not null default '{}' check (cardinality(fotograflar) <= 8),
  add column dosya_yollari text[] not null default '{}' check (cardinality(dosya_yollari) <= 8),
  add column dosya_adlari text[] not null default '{}' check (cardinality(dosya_adlari) <= 8);
alter table public.kalemler add column kalinlik text check (char_length(kalinlik) <= 30);
alter table public.teklifler
  add column ek_liste jsonb not null default '[]',
  add column eskidi boolean not null default false;

create table public.taslaklar (
  id uuid primary key default gen_random_uuid(),
  firma_id uuid not null default public.benim_profil_id() references public.profiller (id) on delete cascade,
  veri jsonb not null check (pg_column_size(veri) <= 100000),
  guncelleme timestamptz not null default now()
);
alter table public.taslaklar enable row level security;
revoke all on public.taslaklar from anon, authenticated;
grant select, delete on public.taslaklar to authenticated;
grant insert (veri), update (veri, guncelleme) on public.taslaklar to authenticated;
create policy kendi on public.taslaklar for all to authenticated
  using (firma_id = public.benim_profil_id()) with check (firma_id = public.benim_profil_id());

-- ---------- yapılan işler ----------
alter table public.isler
  add column metraj text check (char_length(metraj) <= 30),
  add column tarih text check (char_length(tarih) <= 30),
  add column once_foto text,
  add column sonra_foto text,
  add column durum text check (durum in ('devam', 'tamam')),
  add column teklif_id uuid references public.teklifler (id) on delete set null,
  add column uygulamadan boolean not null default false;
grant insert (metraj, tarih, once_foto, sonra_foto, durum, teklif_id) on public.isler to authenticated;

-- "Uygulamadan eşleşti" etiketi yalnızca gerçekten seçilmiş teklife verilir.
create function public.is_eslesme() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.uygulamadan := new.teklif_id is not null and exists (
    select 1 from public.teklifler t join public.kalemler k on k.id = t.kalem_id
    where t.id = new.teklif_id and t.veren_id = new.profil_id and t.id in (k.secilen_iscilik, k.secilen_malzeme));
  if not new.uygulamadan then new.teklif_id := null; end if;
  return new;
end $$;
create trigger isler_eslesme before insert on public.isler for each row execute function public.is_eslesme();

-- ---------- bildirim tercihleri ----------
create function public.bildirim_suz() returns trigger
language plpgsql security definer set search_path = '' as $$
declare kategori text := case
  when new.baslik = 'Sana uygun yeni iş' then 'yeni_is'
  when new.baslik = 'Yeni mesaj' then 'mesaj'
  when new.baslik like 'Son teklif%' then 'hatirlatma'
  else 'teklif' end;
begin
  if exists (select 1 from public.profiller where id = new.alici and kategori = any (bildirim_kapali)) then return null; end if;
  return new;
end $$;
create trigger bildirimler_suz before insert on public.bildirimler for each row execute function public.bildirim_suz();

-- Son teklif tarihine 2 gün kala, teklifsiz kalem için firmaya bir kez hatırlatır.
create function public.hatirlatma_gonder() returns void
language sql security definer set search_path = '' as $$
  insert into public.bildirimler (alici, baslik, metin, yol)
  select p.firma_id, 'Son teklif tarihi yaklaşıyor', k.meslek || ' için teklif yok. Usta davet et.', '/kalem/' || k.id
  from public.kalemler k join public.projeler p on p.id = k.proje_id
  where p.durum = 'acik' and k.durum = 'acik' and p.son_teklif between public.bugun() and public.bugun() + 2
    and not exists (select 1 from public.teklifler t where t.kalem_id = k.id and t.durum = 'gonderildi')
    and not exists (select 1 from public.bildirimler b where b.yol = '/kalem/' || k.id and b.baslik = 'Son teklif tarihi yaklaşıyor')
$$;

-- ---------- mesaj ----------
alter table public.mesajlar add column kalem_id uuid references public.kalemler (id) on delete set null;
drop function public.mesaj_gonder(uuid, text);
create function public.mesaj_gonder(p_alici uuid, p_metin text, p_kalem uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil(); v_kalem uuid;
begin
  if p_alici = ben then raise exception 'Kendine mesaj atamazsın.'; end if;
  if public.engelli_mi(ben, p_alici) then raise exception 'Bu kişiye mesaj gönderilemiyor.'; end if;
  if (select count(*) from public.mesajlar where gonderen = ben and zaman > now() - interval '1 minute') >= 30 then
    raise exception 'Çok hızlı yazıyorsun, biraz bekle.';
  end if;
  -- İş bağlantısı yalnızca taraflardan biri o işin sahibiyse kurulur.
  if public.kalem_sahibi(p_kalem) in (ben, p_alici) then v_kalem := p_kalem; end if;
  if not exists (select 1 from public.mesajlar where gonderen = ben and alici = p_alici and not okundu) then
    insert into public.bildirimler (alici, baslik, metin, yol)
    select p_alici, 'Yeni mesaj', ad, '/sohbet/' || ben from public.profiller where id = ben;
  end if;
  insert into public.mesajlar (gonderen, alici, metin, kalem_id) values (ben, p_alici, btrim(p_metin), v_kalem);
end $$;

create function public.sorun_bildir(p_metin text) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil();
begin
  if char_length(btrim(p_metin)) < 5 then raise exception 'Sorunu kısaca anlat.'; end if;
  if (select count(*) from public.sikayetler where sikayet_eden = ben and zaman > now() - interval '1 day') >= 20 then
    raise exception 'Bugün çok fazla bildirim gönderdin.';
  end if;
  insert into public.sikayetler (sikayet_eden, sebep, aciklama) values (ben, 'Sorun bildirimi', left(btrim(p_metin), 500));
end $$;

-- ---------- kalem düzenleme ----------
create function public.kalem_guncelle(p_kalem uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare k public.kalemler; s jsonb; j int := 0;
begin
  if public.kalem_sahibi(p_kalem) is distinct from public.gerekli_profil('firma') then raise exception 'Bu iş senin değil.'; end if;
  select * into k from public.kalemler where id = p_kalem for update;
  if k.durum <> 'acik' then raise exception 'Kalem kapalı.'; end if;
  update public.kalemler set miktar = (p->>'miktar')::numeric, birim = p->>'birim', mod = p->>'mod',
    aciklama = nullif(btrim(p->>'aciklama'), ''), kalinlik = nullif(btrim(p->>'kalinlik'), ''),
    secilen_iscilik = null, secilen_malzeme = null
  where id = p_kalem;
  delete from public.malzeme_satirlari where kalem_id = p_kalem;
  if p->>'mod' <> 'iscilik' then
    if jsonb_array_length(coalesce(p->'satirlar', '[]')) not between 1 and 100 then raise exception 'En az bir malzeme satırı ekle.'; end if;
    for s in select * from jsonb_array_elements(p->'satirlar') loop
      insert into public.malzeme_satirlari (kalem_id, ad, miktar, birim, sira)
      values (p_kalem, btrim(s->>'ad'), (s->>'miktar')::numeric, s->>'birim', j);
      j := j + 1;
    end loop;
  end if;
  -- Kapsam değişti: eski teklifler güncellenmeden seçilemez.
  update public.teklifler set eskidi = true where kalem_id = p_kalem and durum = 'gonderildi';
  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct veren_id, 'Teklifini güncelle', k.meslek || ' işinde değişiklik oldu.', '/is/' || p_kalem
  from public.teklifler where kalem_id = p_kalem and durum = 'gonderildi';
end $$;

create or replace function public.is_ac(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := public.gerekli_profil('firma');
  yeni uuid; k jsonb; s jsonb; kid uuid; i int := 0; j int;
begin
  if (p->>'son_teklif')::date < public.bugun() then raise exception 'Son teklif tarihi geçmiş olamaz.'; end if;
  if jsonb_array_length(coalesce(p->'kalemler', '[]')) not between 1 and 40 then raise exception 'En az bir iş kalemi ekle.'; end if;
  -- Firma yalnızca kendi yüklediği dosyaları projeye bağlayabilir.
  if exists (select 1 from jsonb_array_elements_text(coalesce(p->'fotograflar', '[]') || coalesce(p->'dosya_yollari', '[]')) y
             where split_part(y, '/', 1) <> auth.uid()::text) then
    raise exception 'Dosya sana ait değil.';
  end if;
  insert into public.projeler (firma_id, ad, il, ilce, mahalle, bina_tipi, daire, kat, metrekare, baslangic, son_teklif, odeme, santiye, istenen, arayabilsin)
  values (ben, btrim(p->>'ad'), (p->>'il')::smallint, p->>'ilce', nullif(btrim(p->>'mahalle'), ''), p->>'bina_tipi',
    (p->>'daire')::int, (p->>'kat')::int, (p->>'metrekare')::numeric, nullif(btrim(p->>'baslangic'), ''), (p->>'son_teklif')::date,
    array(select jsonb_array_elements_text(coalesce(p->'odeme', '[]'))),
    array(select jsonb_array_elements_text(coalesce(p->'santiye', '[]'))),
    array(select jsonb_array_elements_text(coalesce(p->'istenen', '[]'))),
    coalesce((p->>'arayabilsin')::boolean, false))
  returning id into yeni;
  update public.projeler set
    fotograflar = array(select jsonb_array_elements_text(coalesce(p->'fotograflar', '[]'))),
    dosya_yollari = array(select jsonb_array_elements_text(coalesce(p->'dosya_yollari', '[]'))),
    dosya_adlari = array(select jsonb_array_elements_text(coalesce(p->'dosya_adlari', '[]')))
  where id = yeni;

  for k in select * from jsonb_array_elements(p->'kalemler') loop
    insert into public.kalemler (proje_id, meslek, malzeme_turu, miktar, birim, mod, aciklama, sira, kalinlik)
    values (yeni, k->>'meslek', k->>'malzeme_turu', (k->>'miktar')::numeric, k->>'birim', k->>'mod', nullif(btrim(k->>'aciklama'), ''), i, nullif(btrim(k->>'kalinlik'), ''))
    returning id into kid;
    i := i + 1;
    if k->>'mod' <> 'iscilik' then
      -- Malzeme listesi dosya olarak yüklendiyse satır zorunlu değil.
      if jsonb_array_length(coalesce(k->'satirlar', '[]')) > 100
         or (jsonb_array_length(coalesce(k->'satirlar', '[]')) = 0 and jsonb_array_length(coalesce(p->'dosya_yollari', '[]')) = 0) then
        raise exception '% için en az bir malzeme satırı ekle.', k->>'meslek';
      end if;
      j := 0;
      for s in select * from jsonb_array_elements(coalesce(k->'satirlar', '[]')) loop
        insert into public.malzeme_satirlari (kalem_id, ad, miktar, birim, sira)
        values (kid, btrim(s->>'ad'), (s->>'miktar')::numeric, s->>'birim', j);
        j := j + 1;
      end loop;
    end if;
  end loop;

  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct on (pr.id) pr.id, 'Sana uygun yeni iş', k2.meslek || ' · ' || (p->>'ilce'), '/is/' || k2.id
  from public.kalemler k2 join public.profiller pr on ((p->>'il')::smallint = pr.il or (p->>'il')::smallint = any (pr.ek_iller)) and (
       (pr.tur = 'usta' and k2.mod <> 'malzeme' and k2.meslek = any (pr.meslekler))
    or (pr.tur = 'malzemeci' and k2.mod <> 'iscilik' and k2.malzeme_turu = any (pr.meslekler)))
    and (pr.il <> (p->>'il')::smallint or cardinality(pr.ilceler) = 0 or (p->>'ilce') = any (pr.ilceler))
  where k2.proje_id = yeni and not public.engelli_mi(ben, pr.id);
  return yeni;
end $$;

create or replace function public.teklif_ver(p_kalem uuid, p jsonb) returns uuid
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
    -- Satır yoksa (liste dosya olarak yüklendiyse) toplam fiyat yazılır.
    if not exists (select 1 from public.malzeme_satirlari where kalem_id = k.id) then v_toplam := coalesce((p->>'toplam')::numeric, 0); end if;
    if v_toplam <= 0 then raise exception 'En az bir malzemeye fiyat yaz.'; end if;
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
  if jsonb_array_length(coalesce(p->'ek_liste', '[]')) > 100 or pg_column_size(coalesce(p->'ek_liste', '[]')) > 20000 then
    raise exception 'Malzeme listesi çok uzun.';
  end if;
  update public.teklifler set ek_liste = coalesce(p->'ek_liste', '[]'), eskidi = false where id = yeni;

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

create or replace function public.teklif_sec(p_teklif uuid, p_sec boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.teklifler; k public.kalemler;
begin
  select * into t from public.teklifler where id = p_teklif;
  if t.id is null or public.kalem_sahibi(t.kalem_id) is distinct from public.gerekli_profil('firma') then
    raise exception 'Bu teklifi seçemezsin.';
  end if;
  select * into k from public.kalemler where id = t.kalem_id for update;
  if k.durum <> 'acik' then raise exception 'Kalem kapalı.'; end if;
  if p_sec and (t.eskidi or t.durum <> 'gonderildi' or t.gecerlilik < public.bugun()) then raise exception 'Teklifin süresi dolmuş ya da geri çekilmiş.'; end if;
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

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.hatirlatma_gonder() from authenticated;
