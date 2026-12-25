-- Planda yazılı olup henüz olmayanlar: yönetim, askıya alma, içerik filtresi, favoriler,
-- sohbette dosya, profil fotoğrafı, belgeler, teklif geçmişi, bütçe, anlık bildirim.

-- ---------- yönetici ve askıya alma ----------
-- Yönetici yalnızca veritabanından eklenir (uygulamadan yönetici olunamaz).
create table public.yoneticiler (kullanici_id uuid primary key references auth.users (id) on delete cascade);
alter table public.yoneticiler enable row level security;
revoke all on public.yoneticiler from anon, authenticated;

create function public.yonetici_mi() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.yoneticiler where kullanici_id = auth.uid())
$$;

alter table public.profiller
  add column askida boolean not null default false,
  add column foto_yolu text check (char_length(foto_yolu) <= 200),
  add column calisma_saatleri text check (char_length(calisma_saatleri) <= 60);
grant select (askida, foto_yolu, calisma_saatleri) on public.profiller to authenticated;
grant update (foto_yolu, calisma_saatleri) on public.profiller to authenticated;

create function public.askida_mi(p_profil uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select askida from public.profiller where id = p_profil), false)
$$;

create or replace function public.gerekli_profil(p_tur public.profil_turu default null) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare r public.profiller;
begin
  select * into r from public.profiller where kullanici_id = auth.uid();
  if r.id is null then raise exception 'Önce kayıt ol.'; end if;
  if r.askida then raise exception 'Hesabın askıya alındı. Ayarlar > Sorun bildir ile bize ulaş.'; end if;
  if p_tur is not null and r.tur <> p_tur then raise exception 'Bu işlem senin hesap türüne açık değil.'; end if;
  return r.id;
end $$;

-- Askıdaki hesabın ilanları, işleri ve teklifleri başkalarına görünmez.
create policy askida_gizli on public.profiller as restrictive for select to authenticated
  using (not askida or kullanici_id = (select auth.uid()) or public.yonetici_mi());
create policy askida_gizli on public.projeler as restrictive for select to authenticated
  using (not public.askida_mi(firma_id) or firma_id = public.benim_profil_id() or public.yonetici_mi());
create policy askida_gizli on public.isler as restrictive for select to authenticated
  using (not public.askida_mi(profil_id) or profil_id = public.benim_profil_id() or public.yonetici_mi());
create policy askida_gizli on public.teklifler as restrictive for select to authenticated
  using (not public.askida_mi(veren_id) or veren_id = public.benim_profil_id() or public.yonetici_mi());
-- Askıdaki hesap doğrudan tablo yazamaz (diğer yazmalar gerekli_profil ile engellenir).
create policy askida_yazamaz on public.isler as restrictive for insert to authenticated
  with check (not public.askida_mi(profil_id));
create policy askida_degistiremez on public.profiller as restrictive for update to authenticated
  using (not askida);

-- ---------- uygunsuz içerik filtresi ----------
create table public.yasakli_kelimeler (kelime text primary key check (char_length(kelime) between 2 and 30));
alter table public.yasakli_kelimeler enable row level security;
revoke all on public.yasakli_kelimeler from anon, authenticated;
insert into public.yasakli_kelimeler values ('orospu'), ('siktir'), ('sikeyim'), ('amk'), ('piç'), ('yavşak'), ('pezevenk');

create function public.uygun_mu(p_metin text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.yasakli_kelimeler y
    where lower(translate(coalesce(p_metin, ''), 'İI', 'iı')) ~ ('(^|[^[:alpha:]])' || y.kelime || '($|[^[:alpha:]])'))
$$;

create function public.icerik_suz() returns trigger
language plpgsql security definer set search_path = '' as $$
declare alan text;
begin
  foreach alan in array tg_argv loop
    if not public.uygun_mu(to_jsonb(new)->>alan) then raise exception 'Yazında uygunsuz bir ifade var. Düzeltip tekrar dene.'; end if;
  end loop;
  return new;
end $$;
create trigger suz before insert or update on public.profiller for each row execute function public.icerik_suz('ad', 'aciklama', 'yetkili', 'adres', 'markalar');
create trigger suz before insert or update on public.projeler for each row execute function public.icerik_suz('ad', 'mahalle', 'baslangic');
create trigger suz before insert or update on public.kalemler for each row execute function public.icerik_suz('meslek', 'aciklama');
create trigger suz before insert or update on public.teklifler for each row execute function public.icerik_suz('aciklama', 'marka', 'garanti', 'baslama');
create trigger suz before insert on public.mesajlar for each row execute function public.icerik_suz('metin');
create trigger suz before insert on public.isler for each row execute function public.icerik_suz('ad', 'aciklama', 'yer');

-- ---------- günlük sınırlar (sahte ilan ve istenmeyen bildirim yağmuruna karşı) ----------
create function public.proje_siniri() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.projeler where firma_id = new.firma_id and olusturma > now() - interval '1 day') >= 20 then
    raise exception 'Bir günde en fazla 20 iş açabilirsin.';
  end if;
  return new;
end $$;
create trigger sinir before insert on public.projeler for each row execute function public.proje_siniri();

create function public.sikayet_siniri() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.sikayetler where sikayet_eden = new.sikayet_eden and zaman > now() - interval '1 day') >= 20 then
    raise exception 'Bugün çok fazla bildirim gönderdin.';
  end if;
  return new;
end $$;
create trigger sinir before insert on public.sikayetler for each row execute function public.sikayet_siniri();

-- ---------- yöneticinin eklediği meslekler ----------
create table public.ek_meslekler (
  ad text primary key check (char_length(btrim(ad)) between 2 and 40),
  grup text not null check (char_length(grup) between 2 and 40)
);
alter table public.ek_meslekler enable row level security;
revoke all on public.ek_meslekler from anon, authenticated;
grant select on public.ek_meslekler to authenticated;
create policy okuma on public.ek_meslekler for select to authenticated using (true);

-- ---------- yönetim işlemleri ----------
alter table public.sikayetler add column kapandi boolean not null default false;

create function public.gerekli_yonetici() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.yonetici_mi() then raise exception 'Bu işlem yöneticiye açık.'; end if;
end $$;

create function public.yonetim_sikayetler() returns table (
  id uuid, sebep text, aciklama text, zaman timestamptz, kapandi boolean,
  eden_id uuid, eden_ad text, hedef_id uuid, hedef_ad text, hedef_askida boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  return query
    select s.id, s.sebep, s.aciklama, s.zaman, s.kapandi, e.id, e.ad, h.id, h.ad, coalesce(h.askida, false)
    from public.sikayetler s
    left join public.profiller e on e.id = s.sikayet_eden
    left join public.profiller h on h.id = s.hedef
    order by s.kapandi, s.zaman desc limit 200;
end $$;

create function public.yonetim_sikayet_kapat(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  update public.sikayetler set kapandi = true where id = p_id;
end $$;

create function public.yonetim_askiya_al(p_profil uuid, p_askida boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  update public.profiller set askida = p_askida where id = p_profil;
end $$;

create function public.yonetim_icerik_sil(p_tur text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  if p_tur = 'is' then delete from public.isler where id = p_id;
  elsif p_tur = 'proje' then delete from public.projeler where id = p_id;
  end if;
end $$;

create function public.yonetim_meslek(p_ad text, p_grup text, p_sil boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  if p_sil then delete from public.ek_meslekler where ad = p_ad;
  else insert into public.ek_meslekler values (btrim(p_ad), btrim(p_grup)) on conflict (ad) do update set grup = excluded.grup;
  end if;
end $$;

create function public.yonetim_kelimeler() returns setof text
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.gerekli_yonetici();
  return query select kelime from public.yasakli_kelimeler order by 1;
end $$;

create function public.yonetim_kelime(p_kelime text, p_sil boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare k text := lower(translate(btrim(p_kelime), 'İI', 'iı'));
begin
  perform public.gerekli_yonetici();
  if p_sil then delete from public.yasakli_kelimeler where kelime = k;
  else
    -- Yalnızca harf: düzenli ifade karakterleri süzgeci bozmasın.
    if k !~ '^[[:alpha:] ]+$' then raise exception 'Yalnızca harf yaz.'; end if;
    insert into public.yasakli_kelimeler values (k) on conflict do nothing;
  end if;
end $$;

-- ---------- favoriler ----------
create table public.favoriler (
  profil_id uuid not null default public.benim_profil_id() references public.profiller (id) on delete cascade,
  favori_id uuid not null references public.profiller (id) on delete cascade,
  primary key (profil_id, favori_id)
);
alter table public.favoriler enable row level security;
revoke all on public.favoriler from anon, authenticated;
grant select, delete on public.favoriler to authenticated;
grant insert (favori_id) on public.favoriler to authenticated;
create policy kendi on public.favoriler for all to authenticated
  using (profil_id = public.benim_profil_id()) with check (profil_id = public.benim_profil_id());

-- ---------- sohbette fotoğraf ve dosya ----------
alter table public.mesajlar
  add column dosya_yolu text check (char_length(dosya_yolu) <= 200),
  add column dosya_adi text check (char_length(dosya_adi) <= 80);

drop function public.mesaj_gonder(uuid, text, uuid);
create function public.mesaj_gonder(p_alici uuid, p_metin text, p_kalem uuid default null,
                                    p_dosya text default null, p_dosya_adi text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil(); v_kalem uuid;
begin
  if p_alici = ben then raise exception 'Kendine mesaj atamazsın.'; end if;
  if public.engelli_mi(ben, p_alici) or public.askida_mi(p_alici) then raise exception 'Bu kişiye mesaj gönderilemiyor.'; end if;
  if (select count(*) from public.mesajlar where gonderen = ben and zaman > now() - interval '1 minute') >= 30 then
    raise exception 'Çok hızlı yazıyorsun, biraz bekle.';
  end if;
  if p_dosya is not null and split_part(p_dosya, '/', 1) <> auth.uid()::text then raise exception 'Dosya sana ait değil.'; end if;
  -- İş bağlantısı yalnızca taraflardan biri o işin sahibiyse kurulur.
  if public.kalem_sahibi(p_kalem) in (ben, p_alici) then v_kalem := p_kalem; end if;
  if not exists (select 1 from public.mesajlar where gonderen = ben and alici = p_alici and not okundu) then
    insert into public.bildirimler (alici, baslik, metin, yol)
    select p_alici, 'Yeni mesaj', ad, '/sohbet/' || ben from public.profiller where id = ben;
  end if;
  insert into public.mesajlar (gonderen, alici, metin, kalem_id, dosya_yolu, dosya_adi)
  values (ben, p_alici, btrim(p_metin), v_kalem, p_dosya, left(p_dosya_adi, 80));
end $$;

-- ---------- belgeler (MYK, vergi levhası vb.) ----------
create table public.belgeler (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default public.benim_profil_id() references public.profiller (id) on delete cascade,
  tur text not null check (tur in ('MYK belgesi', 'Vergi levhası', 'Ustalık belgesi', 'Diğer belge')),
  yol text not null check (char_length(yol) <= 200),
  olusturma timestamptz not null default now()
);
alter table public.belgeler enable row level security;
revoke all on public.belgeler from anon, authenticated;
grant select, delete on public.belgeler to authenticated;
grant insert (tur, yol) on public.belgeler to authenticated;
create policy okuma on public.belgeler for select to authenticated using (
  profil_id = public.benim_profil_id() or public.yonetici_mi()
  or (not public.askida_mi(profil_id) and not public.engelli_mi(profil_id, public.benim_profil_id())));
create policy ekleme on public.belgeler for insert to authenticated
  with check (profil_id = public.benim_profil_id() and split_part(yol, '/', 1) = (select auth.uid())::text and not public.askida_mi(profil_id));
create policy silme on public.belgeler for delete to authenticated using (profil_id = public.benim_profil_id());

-- ---------- teklif geçmişi ----------
create table public.teklif_gecmisi (
  id uuid primary key default gen_random_uuid(),
  teklif_id uuid not null references public.teklifler (id) on delete cascade,
  toplam numeric(14,2) not null,
  zaman timestamptz not null
);
create index teklif_gecmisi_teklif on public.teklif_gecmisi (teklif_id);
alter table public.teklif_gecmisi enable row level security;
revoke all on public.teklif_gecmisi from anon, authenticated;
grant select on public.teklif_gecmisi to authenticated;
-- Teklifi görebilen geçmişini de görür (teklifler tablosunun kuralları burada da geçerli).
create policy okuma on public.teklif_gecmisi for select to authenticated
  using (exists (select 1 from public.teklifler t where t.id = teklif_id));

create function public.teklif_eskisini_sakla() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.teklif_gecmisi (teklif_id, toplam, zaman) values (old.id, old.toplam, old.guncelleme);
  return null;
end $$;
create trigger gecmis after update of toplam on public.teklifler
  for each row when (old.toplam is distinct from new.toplam) execute function public.teklif_eskisini_sakla();

-- ---------- proje bütçesi (yalnızca firma görür) ----------
create table public.butceler (
  proje_id uuid primary key references public.projeler (id) on delete cascade,
  tutar numeric(14,2) not null check (tutar > 0)
);
alter table public.butceler enable row level security;
revoke all on public.butceler from anon, authenticated;
grant select, insert, update, delete on public.butceler to authenticated;
create policy sahibi on public.butceler for all to authenticated
  using (exists (select 1 from public.projeler p where p.id = proje_id and p.firma_id = public.benim_profil_id()))
  with check (exists (select 1 from public.projeler p where p.id = proje_id and p.firma_id = public.benim_profil_id()));

-- ---------- telefona anlık bildirim ----------
create table public.cihazlar (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_\-]+\]$'),
  profil_id uuid not null references public.profiller (id) on delete cascade
);
alter table public.cihazlar enable row level security;
revoke all on public.cihazlar from anon, authenticated;

-- Aynı telefonda başka hesaba geçilirse bildirimler yeni hesaba gider.
create function public.cihaz_kaydet(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := public.gerekli_profil();
begin
  insert into public.cihazlar values (p_token, ben) on conflict (token) do update set profil_id = excluded.profil_id;
end $$;

create function public.cihaz_sil(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.cihazlar where token = p_token and profil_id = public.benim_profil_id()
$$;

create function public.anlik_bildirim() returns trigger
language plpgsql security definer set search_path = '' as $$
declare govde jsonb;
begin
  select jsonb_agg(jsonb_build_object('to', token, 'title', new.baslik, 'body', new.metin, 'data', jsonb_build_object('yol', new.yol)))
    into govde from public.cihazlar where profil_id = new.alici;
  -- Kayıtlı telefon yoksa (ya da pg_net kurulu değilse) dışarıya hiçbir şey gitmez.
  if govde is not null and to_regproc('net.http_post') is not null then
    execute 'select net.http_post(url := $1, body := $2)' using 'https://exp.host/--/api/v2/push/send', govde;
  end if;
  return null;
end $$;
create trigger anlik after insert on public.bildirimler for each row execute function public.anlik_bildirim();

-- ---------- yetkiler ----------
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.hatirlatma_gonder(), public.secim_haberi(), public.kapanma_haberi(), public.engel_secimi_kaldir(),
  public.anlik_bildirim(), public.teklif_eskisini_sakla(), public.icerik_suz(), public.proje_siniri(), public.sikayet_siniri() from authenticated;
