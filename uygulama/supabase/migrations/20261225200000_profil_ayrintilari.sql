-- Rollere özel profil bilgileri ve proje silme.
alter table public.profiller
  add column musaitlik text check (char_length(musaitlik) <= 60),
  add column sartlar text[] not null default '{}' check (cardinality(sartlar) <= 12),
  add column odeme text[] not null default '{}' check (cardinality(odeme) <= 12),
  add column teslimat text[] not null default '{}' check (cardinality(teslimat) <= 12),
  add column markalar text check (char_length(markalar) <= 200),
  add column ek_iller smallint[] not null default '{}' check (cardinality(ek_iller) <= 10);
grant select (musaitlik, sartlar, odeme, teslimat, markalar, ek_iller) on public.profiller to authenticated;
grant update (musaitlik, sartlar, odeme, teslimat, markalar, ek_iller) on public.profiller to authenticated;

create or replace function public.is_ac(p jsonb) returns uuid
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
  from public.kalemler k2 join public.profiller pr on ((p->>'il')::smallint = pr.il or (p->>'il')::smallint = any (pr.ek_iller)) and (
       (pr.tur = 'usta' and k2.mod <> 'malzeme' and k2.meslek = any (pr.meslekler))
    or (pr.tur = 'malzemeci' and k2.mod <> 'iscilik' and k2.malzeme_turu = any (pr.meslekler)))
  where k2.proje_id = yeni and not public.engelli_mi(ben, pr.id);
  return yeni;
end $$;

create function public.proje_sil(p_proje uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil('firma');
begin
  delete from public.projeler where id = p_proje and firma_id = ben;
  if not found then raise exception 'Bu proje senin değil.'; end if;
end $$;
revoke execute on function public.proje_sil(uuid) from public, anon;
grant execute on function public.proje_sil(uuid) to authenticated;
