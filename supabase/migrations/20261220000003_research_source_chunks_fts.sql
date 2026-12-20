-- Full-text search index and RPC so large reference PDFs (600-1,000 pages)
-- are searchable across every chunk instead of truncating at the first 240 rows.
alter table public.research_source_chunks
  add column if not exists content_tsv tsvector
  generated always as (to_tsvector('english', coalesce(content, ''))) stored;

create index if not exists idx_research_source_chunks_tsv
  on public.research_source_chunks using gin (content_tsv);

create or replace function public.search_research_source_chunks(
  p_source_ids uuid[],
  p_query text,
  p_limit integer default 10
)
returns table (
  source_id uuid,
  chunk_index integer,
  page_number integer,
  content text,
  rank double precision
)
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 10), 1), 100);
  v_clean_query text := nullif(trim(coalesce(p_query, '')), '');
  v_and_query tsquery;
  v_or_expr text;
  v_or_query tsquery;
begin
  if p_source_ids is null or array_length(p_source_ids, 1) is null or v_clean_query is null then
    return;
  end if;

  -- Build a safe OR query from unique alphanumeric tokens (length >= 3) so
  -- conversational questions still recall matching chunks from any page.
  select string_agg(q, ' | ')
    into v_or_expr
  from (
    select distinct nullif(plainto_tsquery('english', tok)::text, '') as q
    from regexp_split_to_table(lower(v_clean_query), '[^a-z0-9]+') as tok
    where length(tok) >= 3
    limit 24
  ) tokens
  where q is not null;

  if v_or_expr is null then
    return;
  end if;

  v_or_query := to_tsquery('english', v_or_expr);

  begin
    v_and_query := nullif(websearch_to_tsquery('english', v_clean_query)::text, '')::tsquery;
  exception when others then
    v_and_query := null;
  end;

  return query
  select
    c.source_id,
    c.chunk_index,
    c.page_number,
    c.content,
    (
      case
        when v_and_query is not null and c.content_tsv @@ v_and_query
          then 2.0 + ts_rank_cd(c.content_tsv, v_and_query, 1)::double precision
        else 0.0
      end
      + ts_rank_cd(c.content_tsv, v_or_query, 1)::double precision
    ) as rank
  from public.research_source_chunks c
  where c.source_id = any(p_source_ids)
    and c.content_tsv @@ v_or_query
  order by rank desc, c.chunk_index asc
  limit v_limit;
end;
$$;

revoke all on function public.search_research_source_chunks(uuid[], text, integer) from public;
grant execute on function public.search_research_source_chunks(uuid[], text, integer) to service_role;
