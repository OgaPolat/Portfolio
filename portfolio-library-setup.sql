-- Run this in the SQL Editor of a dedicated Supabase project for the portfolio.
-- Do not paste a service_role/secret key into the website.
begin;
create table if not exists public.portfolio_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.portfolio_staff enable row level security;
revoke all on public.portfolio_staff from anon, authenticated;
grant select on public.portfolio_staff to authenticated;
drop policy if exists portfolio_staff_read_self on public.portfolio_staff;
create policy portfolio_staff_read_self on public.portfolio_staff
  for select to authenticated using (user_id = (select auth.uid()));
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 10485760,
  array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists portfolio_library_list on storage.objects;
drop policy if exists portfolio_library_upload on storage.objects;
drop policy if exists portfolio_library_delete on storage.objects;
create policy portfolio_library_list on storage.objects
  for select to authenticated using (
    bucket_id = 'portfolio-media' and exists (
      select 1 from public.portfolio_staff s where s.user_id = (select auth.uid())
    )
  );
create policy portfolio_library_upload on storage.objects
  for insert to authenticated with check (
    bucket_id = 'portfolio-media' and exists (
      select 1 from public.portfolio_staff s where s.user_id = (select auth.uid())
    )
  );
create policy portfolio_library_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'portfolio-media' and exists (
      select 1 from public.portfolio_staff s where s.user_id = (select auth.uid())
    )
  );
commit;

-- After creating your staff user in Supabase Authentication > Users,
-- add that user's UUID here (replace the placeholder):
-- insert into public.portfolio_staff (user_id) values ('YOUR-AUTH-USER-UUID');
