-- 1. Balanced Production Pass Pricing Defaults & Referral Settings
alter table public.platform_settings
  add column if not exists referral_reward_kes numeric(10,2) not null default 50,
  add column if not exists referral_bonus_polishes integer not null default 15,
  add column if not exists referral_min_order_kes numeric(10,2) not null default 150;

alter table public.platform_settings
  alter column production_pass_7d_kes set default 299,
  alter column production_pass_30d_kes set default 499,
  alter column production_pass_90d_kes set default 899;

update public.platform_settings
set
  production_pass_7d_kes = case when production_pass_7d_kes = 150 then 299 else production_pass_7d_kes end,
  production_pass_30d_kes = case when production_pass_30d_kes = 399 then 499 else production_pass_30d_kes end
where id = 1;

-- 2. AI Polish Quota Tracking (Free Sandbox = 5, Paid Tiers = 25 / 40 / 100 / 250 + Referral Bonus Credits)
create table if not exists public.studio_polish_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket_key text not null,
  used_count integer not null default 0 check (used_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, bucket_key)
);

alter table public.studio_polish_usage enable row level security;

drop policy if exists "polish_usage_select_own" on public.studio_polish_usage;
create policy "polish_usage_select_own" on public.studio_polish_usage
  for select using (user_id = auth.uid() or public.is_admin());

create or replace function public.consume_studio_polish_quota(
  p_user_id uuid,
  p_bucket_key text,
  p_limit integer
)
returns table (
  allowed boolean,
  tier_used integer,
  bonus_remaining integer,
  used_bonus boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer := 0;
  v_bonus integer := 0;
begin
  if p_user_id is null or coalesce(trim(p_bucket_key), '') = '' or p_limit < 0 then
    return query select false, 0, 0, false;
    return;
  end if;

  insert into public.studio_polish_usage (user_id, bucket_key, used_count)
  values (p_user_id, trim(p_bucket_key), 0)
  on conflict (user_id, bucket_key) do nothing;

  select u.used_count
  into v_used
  from public.studio_polish_usage u
  where u.user_id = p_user_id and u.bucket_key = trim(p_bucket_key)
  for update;

  select coalesce(p.bonus_polish_credits, 0)
  into v_bonus
  from public.profiles p
  where p.id = p_user_id
  for update;

  if v_used < p_limit then
    update public.studio_polish_usage
    set used_count = v_used + 1, updated_at = now()
    where user_id = p_user_id and bucket_key = trim(p_bucket_key);

    return query select true, v_used + 1, v_bonus, false;
    return;
  end if;

  if v_bonus > 0 then
    update public.profiles
    set bonus_polish_credits = v_bonus - 1
    where id = p_user_id;

    return query select true, v_used, v_bonus - 1, true;
    return;
  end if;

  return query select false, v_used, 0, false;
end;
$$;

revoke all on function public.consume_studio_polish_quota(uuid, text, integer) from public;
grant execute on function public.consume_studio_polish_quota(uuid, text, integer) to service_role;

-- 3. Student Referral System & Wallet Credits
alter table public.profiles
  add column if not exists referral_code text unique,
  add column if not exists referred_by uuid references auth.users(id) on delete set null,
  add column if not exists wallet_credits_kes integer not null default 0 check (wallet_credits_kes >= 0),
  add column if not exists bonus_polish_credits integer not null default 0 check (bonus_polish_credits >= 0);

create index if not exists idx_profiles_referral_code on public.profiles (referral_code) where referral_code is not null;

create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_user_id uuid not null references auth.users(id) on delete cascade,
  trigger_reference text not null,
  order_amount_kes integer not null check (order_amount_kes >= 0),
  referrer_credit_kes integer not null default 50 check (referrer_credit_kes >= 0),
  referrer_polishes integer not null default 15 check (referrer_polishes >= 0),
  referred_credit_kes integer not null default 50 check (referred_credit_kes >= 0),
  milestone_bonus_kes integer not null default 0 check (milestone_bonus_kes >= 0),
  created_at timestamptz not null default now(),
  unique (referred_user_id)
);

alter table public.referral_rewards enable row level security;

drop policy if exists "referral_rewards_select_own" on public.referral_rewards;
create policy "referral_rewards_select_own" on public.referral_rewards
  for select using (referrer_id = auth.uid() or referred_user_id = auth.uid() or public.is_admin());

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_kes integer not null,
  kind text not null check (kind in ('referral_bonus', 'referral_welcome', 'referral_milestone', 'checkout_redemption', 'admin_adjustment')),
  reference text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, reference)
);

alter table public.wallet_transactions enable row level security;

drop policy if exists "wallet_tx_select_own" on public.wallet_transactions;
create policy "wallet_tx_select_own" on public.wallet_transactions
  for select using (user_id = auth.uid() or public.is_admin());

create or replace function public.consume_wallet_credits(
  p_user_id uuid,
  p_amount_kes integer,
  p_reference text,
  p_description text default 'Applied toward checkout'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer := 0;
  v_deduct integer := 0;
begin
  if p_user_id is null or p_amount_kes <= 0 or coalesce(trim(p_reference), '') = '' then
    return 0;
  end if;

  if exists (
    select 1 from public.wallet_transactions
    where user_id = p_user_id and kind = 'checkout_redemption' and reference = trim(p_reference)
  ) then
    return 0;
  end if;

  select coalesce(wallet_credits_kes, 0)
  into v_balance
  from public.profiles
  where id = p_user_id
  for update;

  v_deduct := least(v_balance, p_amount_kes);
  if v_deduct <= 0 then
    return 0;
  end if;

  update public.profiles
  set wallet_credits_kes = v_balance - v_deduct
  where id = p_user_id;

  insert into public.wallet_transactions (user_id, amount_kes, kind, reference, description)
  values (p_user_id, -v_deduct, 'checkout_redemption', trim(p_reference), p_description);

  return v_deduct;
end;
$$;

revoke all on function public.consume_wallet_credits(uuid, integer, text, text) from public;
grant execute on function public.consume_wallet_credits(uuid, integer, text, text) to service_role;
