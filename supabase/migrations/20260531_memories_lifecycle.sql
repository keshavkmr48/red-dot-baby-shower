alter table occasions
  add column if not exists visibility text not null default 'public'
    check (visibility in ('draft', 'public', 'hidden'));

alter table albums
  add column if not exists visibility text not null default 'public'
    check (visibility in ('draft', 'public', 'hidden')),
  add column if not exists contribution_enabled boolean not null default true;

alter table albums
  alter column visibility set default 'draft';

alter table photos
  add column if not exists status text not null default 'approved'
    check (status in ('pending', 'approved', 'rejected')),
  add column if not exists source text not null default 'admin'
    check (source in ('admin', 'guest')),
  add column if not exists submitted_at timestamptz not null default now(),
  add column if not exists approved_at timestamptz;

update occasions set visibility = 'public' where visibility is null;
update albums set visibility = 'public' where visibility is null;
update photos set status = 'approved' where status is null;
update photos set source = 'admin' where source is null;
