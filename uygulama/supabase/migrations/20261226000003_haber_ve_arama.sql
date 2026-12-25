-- İkinci incelemede bulunanlar: haber gitmeyen durumlar, engellenenin teklifi, Türkçe arama.

-- ---------- Türkçe harf farkına takılmayan arama ----------
alter table public.profiller add column ad_arama text
  generated always as (lower(translate(ad, 'İIıŞşĞğÜüÖöÇç', 'iiissgguuoocc'))) stored;
grant select (ad_arama) on public.profiller to authenticated;

-- ---------- seçim bozulunca karşı tarafa haber ----------
create function public.secim_haberi() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := public.benim_profil_id();
  firma uuid := public.kalem_sahibi(new.id);
  r record;
begin
  for r in
    select t.veren_id from public.teklifler t
    where (t.id = old.secilen_iscilik and old.secilen_iscilik is distinct from new.secilen_iscilik)
       or (t.id = old.secilen_malzeme and old.secilen_malzeme is distinct from new.secilen_malzeme)
  loop
    if r.veren_id = ben then
      -- Seçilen kişi teklifini değiştirdi ya da geri çekti: firma bilsin.
      insert into public.bildirimler (alici, baslik, metin, yol)
      values (firma, 'Seçtiğin teklif değişti', new.meslek || ' · seçim kaldırıldı, tekrar bak.', '/kalem/' || new.id);
    else
      insert into public.bildirimler (alici, baslik, metin, yol)
      values (r.veren_id, 'Seçim kaldırıldı', new.meslek, '/is/' || new.id);
    end if;
  end loop;
  return null;
end $$;
create trigger kalemler_secim_haberi after update of secilen_iscilik, secilen_malzeme on public.kalemler
  for each row execute function public.secim_haberi();

create function public.kapanma_haberi() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct t.veren_id, 'İş kapandı', new.meslek || ' için yeni teklif alınmıyor.', '/is/' || new.id
  from public.teklifler t
  where t.kalem_id = new.id and t.durum = 'gonderildi'
    and t.id is distinct from new.secilen_iscilik and t.id is distinct from new.secilen_malzeme;
  return null;
end $$;
create trigger kalemler_kapanma_haberi after update of durum on public.kalemler
  for each row when (old.durum = 'acik' and new.durum = 'kapali') execute function public.kapanma_haberi();

create or replace function public.proje_sil(p_proje uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil('firma'); v_ad text;
begin
  select ad into v_ad from public.projeler where id = p_proje and firma_id = ben;
  if v_ad is null then raise exception 'Bu proje senin değil.'; end if;
  insert into public.bildirimler (alici, baslik, metin, yol)
  select distinct t.veren_id, 'İş kaldırıldı', v_ad || ' projesi silindi.', '/tekliflerim'
  from public.teklifler t join public.kalemler k on k.id = t.kalem_id
  where k.proje_id = p_proje and t.durum = 'gonderildi';
  delete from public.projeler where id = p_proje;
end $$;

-- ---------- engellenen kişi ----------
drop policy okuma on public.teklifler;
create policy okuma on public.teklifler for select to authenticated using (
  veren_id = public.benim_profil_id()
  or (public.kalem_sahibi(kalem_id) = public.benim_profil_id() and not public.engelli_mi(veren_id, public.benim_profil_id())));

create function public.engel_secimi_kaldir() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.kalemler k set
    secilen_iscilik = case when exists (select 1 from public.teklifler t where t.id = k.secilen_iscilik and t.veren_id in (new.engelleyen, new.engellenen)) then null else k.secilen_iscilik end,
    secilen_malzeme = case when exists (select 1 from public.teklifler t where t.id = k.secilen_malzeme and t.veren_id in (new.engelleyen, new.engellenen)) then null else k.secilen_malzeme end
  where public.kalem_sahibi(k.id) in (new.engelleyen, new.engellenen)
    and (k.secilen_iscilik is not null or k.secilen_malzeme is not null);
  return null;
end $$;
create trigger engeller_secim after insert on public.engeller for each row execute function public.engel_secimi_kaldir();

revoke execute on function public.secim_haberi(), public.kapanma_haberi(), public.engel_secimi_kaldir() from public, anon, authenticated;
