-- Allow large institutional reference reports (e.g., KDHS 2022 Volume 1 at 700 pages).
alter table public.research_sources
  drop constraint if exists research_sources_page_count_check;

alter table public.research_sources
  add constraint research_sources_page_count_check
  check (page_count is null or page_count between 1 and 1000);
