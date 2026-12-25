-- Proje fotoğrafı, çizim ve malzeme listeleri herkese kapalı depoda durur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proje', 'proje', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv']);

create policy "proje dosyasi yukle" on storage.objects for insert to authenticated
  with check (bucket_id = 'proje' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Dosyayı yükleyen ve o projeyi görebilenler okur (projeler tablosunun kuralları burada da geçerli).
create policy "proje dosyasi oku" on storage.objects for select to authenticated
  using (bucket_id = 'proje' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.projeler p where name = any (p.fotograflar) or name = any (p.dosya_yollari))));
create policy "proje dosyasi sil" on storage.objects for delete to authenticated
  using (bucket_id = 'proje' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Hatırlatmalar her gün 09:00'da (Türkiye saati).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('teklif-hatirlatma', '0 6 * * *', 'select public.hatirlatma_gonder()');
  end if;
end $$;
