-- The logbook in the cloud. Same columns as recordSchemas in packages/domain,
-- plus owner_id and rev. See docs/data-model.md.
-- Phones may upload weeks-old data: later migrations only add.

create table public.gear_rods (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  length_cm numeric check (length_cm > 0),
  lure_min_g numeric check (lure_min_g > 0),
  lure_max_g numeric check (lure_max_g > 0),
  notes text not null,
  unique (id, owner_id),
  check (lure_min_g <= lure_max_g)
);

create table public.gear_reels (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  size numeric check (size > 0),
  gear_ratio text,
  max_drag_kg numeric check (max_drag_kg > 0),
  notes text not null,
  unique (id, owner_id)
);

-- Lines and leaders.
create table public.gear_lines (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  role text not null check (role in ('main', 'leader')),
  material text check (material in ('braid', 'mono', 'fluorocarbon')),
  diameter_mm numeric check (diameter_mm > 0),
  pe_rating numeric check (pe_rating > 0),
  rated_kg numeric check (rated_kg > 0),
  trusted_kg numeric check (trusted_kg > 0),
  notes text not null,
  unique (id, owner_id)
);

create table public.gear_lures (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  kind text check (kind in ('soft', 'jighead', 'jig', 'minnow', 'spinner', 'other')),
  brand text,
  weight_g numeric check (weight_g > 0),
  length_cm numeric check (length_cm > 0),
  color text,
  notes text not null,
  unique (id, owner_id)
);

-- References carry the owner, so nobody can hang a row from someone else's.
create table public.setups (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  rod_id uuid,
  reel_id uuid,
  line_id uuid,
  leader_id uuid,
  archived_at timestamptz,
  unique (id, owner_id),
  foreign key (rod_id, owner_id) references public.gear_rods (id, owner_id),
  foreign key (reel_id, owner_id) references public.gear_reels (id, owner_id),
  foreign key (line_id, owner_id) references public.gear_lines (id, owner_id),
  foreign key (leader_id, owner_id) references public.gear_lines (id, owner_id)
);

create table public.spots (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  name text not null check (btrim(name) <> ''),
  kind text check (kind in ('pier', 'rocks', 'beach', 'river', 'lagoon', 'reservoir', 'boat')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  source text not null check (source in ('gps', 'pin')),
  accuracy_m numeric check (accuracy_m > 0),
  notes text not null,
  unique (id, owner_id)
);

create table public.trips (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  spot_id uuid,
  setup_id uuid,
  code text not null check (btrim(code) <> ''),
  started_at timestamptz not null,
  ended_at timestamptz,
  technique text not null,
  had_bite boolean not null,
  notes text not null,
  unique (id, owner_id),
  foreign key (spot_id, owner_id) references public.spots (id, owner_id),
  foreign key (setup_id, owner_id) references public.setups (id, owner_id),
  check (ended_at >= started_at)
);

create table public.catches (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  trip_id uuid not null,
  -- From the catalog in packages/domain. Not a reference: a species the cloud
  -- has not heard of must not stop a catch from uploading.
  species_id text check (btrim(species_id) <> ''),
  species_other text check (btrim(species_other) <> ''),
  quantity integer not null check (quantity >= 1),
  caught_at timestamptz not null,
  length_cm numeric check (length_cm > 0),
  length_source text check (length_source in ('measured', 'estimated')),
  weight_g numeric check (weight_g > 0),
  weight_source text check (weight_source in ('measured', 'estimated')),
  setup_id uuid,
  lure_id uuid,
  rig_weight_g numeric check (rig_weight_g > 0),
  released boolean not null,
  notes text not null,
  unique (id, owner_id),
  foreign key (trip_id, owner_id) references public.trips (id, owner_id),
  foreign key (setup_id, owner_id) references public.setups (id, owner_id),
  foreign key (lure_id, owner_id) references public.gear_lures (id, owner_id),
  check (num_nonnulls(species_id, species_other) = 1),
  check ((length_cm is null) = (length_source is null)),
  check ((weight_g is null) = (weight_source is null))
);

create table public.photos (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null,
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null,
  catch_id uuid,
  spot_id uuid,
  original_name text not null check (btrim(original_name) <> ''),
  uploaded_at timestamptz,
  unique (id, owner_id),
  foreign key (catch_id, owner_id) references public.catches (id, owner_id),
  foreign key (spot_id, owner_id) references public.spots (id, owner_id),
  check (num_nonnulls(catch_id, spot_id) = 1)
);

-- Every change in any table gets the next number: a phone asks for what is
-- newer than the last one it saw.
create sequence public.rev;

-- Runs as its creator: a person cannot touch the sequence.
create function public.receive_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    -- The last edit wins. An older one, or the same one sent twice, changes
    -- nothing, and the phone gets back the row that stays.
    if new.edited_at <= old.edited_at then
      return old;
    end if;
    new.owner_id := old.owner_id;
  end if;
  new.rev := nextval('public.rev');
  return new;
end;
$$;

revoke all on function public.receive_row() from public, anon, authenticated;
revoke all on sequence public.rev from public, anon, authenticated;

-- Everyone sees and touches only their own. Nobody deletes: that is deleted_at.
do $$
declare
  name text;
begin
  foreach name in array array[
    'gear_rods', 'gear_reels', 'gear_lines', 'gear_lures', 'setups',
    'spots', 'trips', 'catches', 'photos'
  ] loop
    execute format('create index on public.%I (owner_id, rev)', name);
    execute format(
      'create trigger receive_row before insert or update on public.%I
         for each row execute function public.receive_row()', name);

    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from anon, authenticated', name);
    execute format(
      'grant select, insert, update on public.%I to authenticated', name);
    execute format(
      'create policy "read own" on public.%I for select to authenticated
         using (owner_id = (select auth.uid()))', name);
    execute format(
      'create policy "create own" on public.%I for insert to authenticated
         with check (owner_id = (select auth.uid()))', name);
    execute format(
      'create policy "edit own" on public.%I for update to authenticated
         using (owner_id = (select auth.uid()))
         with check (owner_id = (select auth.uid()))', name);
  end loop;
end;
$$;

-- Photos: a private bucket, with a folder per person: {owner_id}/{photo_id}.webp
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5 * 1024 * 1024, array['image/webp', 'image/jpeg']);

create policy "read own photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "replace own photos" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
