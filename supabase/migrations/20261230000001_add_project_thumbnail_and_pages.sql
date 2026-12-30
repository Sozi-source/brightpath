alter table public.projects
  add column if not exists thumbnail_path text,
  add column if not exists page_count integer;
