create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

insert into categories (name, slug)
values
  ('Baby Shower', 'baby-shower'),
  ('Birthday', 'birthday'),
  ('Ceremony', 'ceremony'),
  ('Travel', 'travel'),
  ('Family Gathering', 'family-gathering'),
  ('Festival', 'festival'),
  ('Everyday Moments', 'everyday-moments')
on conflict (slug) do nothing;

insert into categories (name, slug)
select distinct
  category,
  lower(regexp_replace(trim(category), '[^a-zA-Z0-9]+', '-', 'g'))
from albums
where category is not null and trim(category) <> ''
on conflict (slug) do nothing;

insert into categories (name, slug)
select distinct
  category,
  lower(regexp_replace(trim(category), '[^a-zA-Z0-9]+', '-', 'g'))
from occasions
where category is not null and trim(category) <> ''
on conflict (slug) do nothing;
