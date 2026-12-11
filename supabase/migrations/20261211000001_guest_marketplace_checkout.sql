-- Allow marketplace buyers to pay before creating an account.
-- Paid guest orders are claimed by the authenticated user whose email matches buyer_email.

alter table public.orders
  alter column student_id drop not null;

alter table public.orders
  add column if not exists buyer_email text,
  add column if not exists buyer_phone text;

alter table public.orders
  drop constraint if exists orders_buyer_identity_check;

alter table public.orders
  add constraint orders_buyer_identity_check
  check (student_id is not null or nullif(trim(buyer_email), '') is not null);

create index if not exists idx_orders_guest_buyer_email
  on public.orders (lower(buyer_email))
  where student_id is null and buyer_email is not null;

comment on column public.orders.buyer_email is
  'Guest checkout email used to claim an order after authentication.';

comment on column public.orders.buyer_phone is
  'Optional guest checkout phone used for M-Pesa STK Push.';
