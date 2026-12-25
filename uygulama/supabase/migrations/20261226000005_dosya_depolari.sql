-- Sohbet dosyaları ve belgeler herkese kapalı depoda; anlık bildirim için pg_net.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('mesaj', 'mesaj', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv']),
  ('belge', 'belge', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

create policy "mesaj dosyasi yukle" on storage.objects for insert to authenticated
  with check (bucket_id = 'mesaj' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Yükleyen ve dosyanın gönderildiği mesajı görebilen okur.
create policy "mesaj dosyasi oku" on storage.objects for select to authenticated
  using (bucket_id = 'mesaj' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.mesajlar m where m.dosya_yolu = objects.name)));
create policy "mesaj dosyasi sil" on storage.objects for delete to authenticated
  using (bucket_id = 'mesaj' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "belge yukle" on storage.objects for insert to authenticated
  with check (bucket_id = 'belge' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "belge oku" on storage.objects for select to authenticated
  using (bucket_id = 'belge' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.belgeler b where b.yol = objects.name)));
create policy "belge sil" on storage.objects for delete to authenticated
  using (bucket_id = 'belge' and (storage.foldername(name))[1] = (select auth.uid())::text);

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
  end if;
end $$;
