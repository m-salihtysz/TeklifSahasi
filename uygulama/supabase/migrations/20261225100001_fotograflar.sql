-- İş fotoğrafları: herkes görür, herkes yalnızca kendi klasörüne yükler.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('isler', 'isler', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "is fotografi yukle" on storage.objects for insert to authenticated
  with check (bucket_id = 'isler' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "is fotografimi gor" on storage.objects for select to authenticated
  using (bucket_id = 'isler' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "is fotografimi sil" on storage.objects for delete to authenticated
  using (bucket_id = 'isler' and (storage.foldername(name))[1] = (select auth.uid())::text);
