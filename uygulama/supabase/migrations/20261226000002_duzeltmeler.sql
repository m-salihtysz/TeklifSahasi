-- Baştan sona incelemede bulunan sorunların düzeltmeleri.

-- Kimin kimi engellediğini yalnızca taraflar öğrenebilir.
create or replace function public.engelli_mi(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.benim_profil_id() in (a, b) and exists (select 1 from public.engeller
    where (engelleyen = a and engellenen = b) or (engelleyen = b and engellenen = a))
$$;

-- Yapılan işe başkasının fotoğrafı bağlanamaz.
create or replace function public.is_eslesme() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.fotograflar || array[new.once_foto, new.sonra_foto]) y
             where y is not null and split_part(y, '/', 1) <> auth.uid()::text) then
    raise exception 'Fotoğraf sana ait değil.';
  end if;
  new.uygulamadan := new.teklif_id is not null and exists (
    select 1 from public.teklifler t join public.kalemler k on k.id = t.kalem_id
    where t.id = new.teklif_id and t.veren_id = new.profil_id and t.id in (k.secilen_iscilik, k.secilen_malzeme));
  if not new.uygulamadan then new.teklif_id := null; end if;
  return new;
end $$;

-- Bozuk bir malzeme listesi firmanın ekranını çökertmesin.
alter table public.teklifler add constraint ek_liste_duzgun
  check (jsonb_typeof(ek_liste) = 'array' and not jsonb_path_exists(ek_liste, 'strict $[*] ? (@.type() != "object")'));

create or replace function public.kalem_guncelle(p_kalem uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  k public.kalemler; s jsonb; j int := 0;
  v_miktar numeric := (p->>'miktar')::numeric;
  v_aciklama text := nullif(btrim(p->>'aciklama'), '');
  v_kalinlik text := nullif(btrim(p->>'kalinlik'), '');
  eski_liste jsonb; yeni_liste jsonb; dosya_var boolean;
begin
  if public.kalem_sahibi(p_kalem) is distinct from public.gerekli_profil('firma') then raise exception 'Bu iş senin değil.'; end if;
  select * into k from public.kalemler where id = p_kalem for update;
  if k.durum <> 'acik' then raise exception 'Kalem kapalı.'; end if;

  select coalesce(jsonb_agg(jsonb_build_array(ad, miktar, birim) order by sira), '[]') into eski_liste
    from public.malzeme_satirlari where kalem_id = p_kalem;
  select coalesce(jsonb_agg(jsonb_build_array(btrim(x.v->>'ad'), (x.v->>'miktar')::numeric(12,2), x.v->>'birim') order by x.n), '[]') into yeni_liste
    from jsonb_array_elements(case when p->>'mod' = 'iscilik' then '[]' else coalesce(p->'satirlar', '[]') end) with ordinality x(v, n);
  -- Hiçbir şey değişmediyse teklifler olduğu gibi kalır.
  if k.miktar = v_miktar and k.birim = p->>'birim' and k.mod = p->>'mod'
     and k.aciklama is not distinct from v_aciklama and k.kalinlik is not distinct from v_kalinlik and eski_liste = yeni_liste then
    return;
  end if;

  if p->>'mod' <> 'iscilik' then
    select cardinality(pr.dosya_yollari) > 0 into dosya_var from public.projeler pr where pr.id = k.proje_id;
    if jsonb_array_length(yeni_liste) > 100 or (jsonb_array_length(yeni_liste) = 0 and not dosya_var) then
      raise exception 'En az bir malzeme satırı ekle.';
    end if;
  end if;

  update public.kalemler set miktar = v_miktar, birim = p->>'birim', mod = p->>'mod',
    aciklama = v_aciklama, kalinlik = v_kalinlik, secilen_iscilik = null, secilen_malzeme = null
  where id = p_kalem;
  delete from public.malzeme_satirlari where kalem_id = p_kalem;
  for s in select * from jsonb_array_elements(case when p->>'mod' = 'iscilik' then '[]' else coalesce(p->'satirlar', '[]') end) loop
    insert into public.malzeme_satirlari (kalem_id, ad, miktar, birim, sira)
    values (p_kalem, btrim(s->>'ad'), (s->>'miktar')::numeric, s->>'birim', j);
    j := j + 1;
  end loop;

  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct veren_id, 'Teklifini güncelle', k.meslek || ' işinde değişiklik oldu.', '/is/' || p_kalem
  from public.teklifler where kalem_id = p_kalem and durum = 'gonderildi';
  -- Artık istenmeyen türdeki teklifler güncellenemeyeceği için geri çekilir.
  update public.teklifler set durum = 'geri_cekildi'
    where kalem_id = p_kalem and ((p->>'mod' = 'iscilik' and tur = 'malzeme') or (p->>'mod' = 'malzeme' and tur = 'iscilik'));
  update public.teklifler set eskidi = true where kalem_id = p_kalem and durum = 'gonderildi';
end $$;

-- Sohbet açılınca o kişiden gelen mesaj bildirimi de okunmuş olur.
create or replace function public.okundu_yap(p_kisi uuid) returns void
language sql security definer set search_path = '' as $$
  update public.mesajlar set okundu = true where alici = public.benim_profil_id() and gonderen = p_kisi and not okundu;
  update public.bildirimler set okundu = true where alici = public.benim_profil_id() and yol = '/sohbet/' || p_kisi and not okundu;
$$;

-- Son teklif tarihi geçen projeye yeni süre.
create function public.sure_uzat(p_proje uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.projeler set son_teklif = public.bugun() + 14
    where id = p_proje and firma_id = public.gerekli_profil('firma') and durum = 'acik' and son_teklif < public.bugun() + 14;
  if not found then raise exception 'Süre uzatılamadı.'; end if;
end $$;
revoke execute on function public.sure_uzat(uuid) from public, anon;
grant execute on function public.sure_uzat(uuid) to authenticated;
