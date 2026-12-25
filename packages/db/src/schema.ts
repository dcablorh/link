// Generated from migrations/0001_init.sql
export const INITIAL_SCHEMA_SQL = `-- SottoLink initial schema (PostgreSQL 16 compatible, also runs on PGlite)
-- All money is stored as exact integer base units in numeric(39,0).

create table if not exists merchants (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists stores (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  name text not null,
  display_currency text not null default 'GHS',
  timezone text not null default 'Africa/Accra',
  settlement_address text not null,
  settlement_asset_code text not null,
  settlement_asset_issuer text,
  settlement_asset_kind text not null default 'credit',
  contract_id text,
  receipt_footer text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists memberships (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  merchant_id text not null references merchants(id) on delete cascade,
  store_id text not null references stores(id) on delete cascade,
  role text not null check (role in ('owner', 'cashier', 'accountant')),
  created_at timestamptz not null default now(),
  unique (user_id, merchant_id)
);

create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists cashier_delegations (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  store_id text not null references stores(id) on delete cascade,
  cashier_user_id text not null references users(id) on delete cascade,
  refund_limit_minor numeric(39,0) not null,
  expires_at_ms bigint,
  revoked_at_ms bigint,
  created_at timestamptz not null default now(),
  unique (store_id, cashier_user_id)
);

-- CAP-84 invoice routing ids come from this database sequence (uint64-safe).
create sequence if not exists invoice_seq start 1 increment 1;

create table if not exists invoices (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  store_id text not null references stores(id) on delete cascade,
  public_token text not null unique,
  invoice_seq bigint not null unique,
  status text not null check (status in ('draft', 'open', 'partially_paid', 'paid', 'expired', 'cancelled')),
  local_currency text not null,
  local_decimals int not null default 2,
  asset_kind text not null default 'credit',
  asset_code text not null,
  asset_issuer text,
  asset_decimals int not null default 7,
  subtotal_minor numeric(39,0) not null,
  line_discount_minor numeric(39,0) not null default 0,
  invoice_discount_minor numeric(39,0) not null default 0,
  taxable_minor numeric(39,0) not null,
  tax_rate_bps int not null default 0,
  tax_minor numeric(39,0) not null default 0,
  total_minor numeric(39,0) not null,
  expected_asset_minor numeric(39,0),
  received_minor numeric(39,0) not null default 0,
  late boolean not null default false,
  customer_name text,
  customer_contact text,
  notes text,
  contract_id text,
  due_at_ms bigint,
  published_at timestamptz,
  paid_at_ms bigint,
  version int not null default 1,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_store_idx on invoices (store_id, created_at desc);
create index if not exists invoices_status_idx on invoices (status);

create table if not exists invoice_lines (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  position int not null,
  description text not null,
  quantity int not null,
  unit_price_minor numeric(39,0) not null,
  discount_minor numeric(39,0) not null default 0,
  net_minor numeric(39,0) not null
);

create table if not exists quotes (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  local_amount_minor numeric(39,0) not null,
  local_decimals int not null default 2,
  asset_code text not null,
  asset_decimals int not null default 7,
  asset_amount_minor numeric(39,0) not null,
  rate_scaled numeric(39,0) not null,
  rate_scale int not null default 6,
  fee_bps int not null default 0,
  source text not null,
  observed_at_ms bigint not null,
  expires_at_ms bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists payment_attempts (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  quote_id text not null references quotes(id),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'expired', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at_ms bigint not null
);

create table if not exists ledger_events (
  id text primary key,
  network text not null,
  tx_hash text not null,
  event_index int not null,
  ledger_sequence bigint not null,
  ledger_close_time_ms bigint not null,
  asset_key text not null,
  from_address text,
  to_address text,
  amount_minor numeric(39,0) not null,
  invoice_id text references invoices(id),
  outcome text not null check (outcome in ('allocated', 'exception', 'rejected')),
  outcome_reason text,
  detail text,
  applied_minor numeric(39,0) not null default 0,
  excess_minor numeric(39,0) not null default 0,
  created_at timestamptz not null default now(),
  unique (network, tx_hash, event_index)
);

create index if not exists ledger_events_invoice_idx on ledger_events (invoice_id);

create table if not exists allocations (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  ledger_event_id text not null unique references ledger_events(id),
  amount_minor numeric(39,0) not null,
  created_at timestamptz not null default now()
);

create table if not exists receipt_counters (
  invoice_id text primary key references invoices(id) on delete cascade,
  count int not null default 0
);

create table if not exists receipts (
  id text primary key,
  public_token text not null unique,
  invoice_id text not null references invoices(id),
  ledger_event_id text not null unique references ledger_events(id),
  amount_minor numeric(39,0) not null,
  asset_label text not null,
  tx_hash text not null,
  network text not null,
  ledger_sequence bigint not null,
  ledger_close_time_ms bigint not null,
  issued_at_ms bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists exceptions (
  id text primary key,
  merchant_id text,
  store_id text,
  ledger_event_id text not null references ledger_events(id),
  invoice_id text references invoices(id),
  reason text not null,
  amount_minor numeric(39,0) not null,
  excess_minor numeric(39,0) not null default 0,
  detail text not null,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolution_note text,
  resolved_by text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists refunds (
  id text primary key,
  merchant_id text not null references merchants(id),
  store_id text not null references stores(id),
  invoice_id text not null references invoices(id),
  ledger_event_id text not null references ledger_events(id),
  amount_minor numeric(39,0) not null,
  destination text not null,
  asset_code text not null,
  asset_issuer text,
  reason text not null,
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'approved', 'submitted', 'confirmed', 'rejected', 'failed')),
  requested_by text not null,
  approved_by text,
  approved_at timestamptz,
  tx_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists refunds_invoice_idx on refunds (invoice_id);

create table if not exists products (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  name text not null,
  sku text,
  price_minor numeric(39,0) not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists shifts (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  cashier_user_id text not null references users(id),
  opening_float_minor numeric(39,0) not null default 0,
  closing_counted_minor numeric(39,0),
  status text not null default 'open' check (status in ('open', 'closed')),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists webhook_endpoints (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  url text not null,
  description text,
  secret text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists webhook_deliveries (
  id text primary key,
  endpoint_id text not null references webhook_endpoints(id) on delete cascade,
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'delivered', 'failed')),
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  unique (endpoint_id, event_id, event_type)
);

create table if not exists outbox (
  id text primary key,
  topic text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create table if not exists api_keys (
  id text primary key,
  merchant_id text not null references merchants(id) on delete cascade,
  store_id text references stores(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists idempotency_keys (
  merchant_id text not null,
  scope text not null,
  idem_key text not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (merchant_id, scope, idem_key)
);

create table if not exists audit_events (
  id text primary key,
  merchant_id text,
  store_id text,
  actor_user_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  outcome text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create table if not exists indexer_state (
  id text primary key,
  cursor text,
  last_ledger bigint,
  updated_at timestamptz not null default now()
);
`;
