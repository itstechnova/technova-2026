-- Site analytics: page views, clicks and sponsor impressions, recorded by the site itself.
--
-- The browser inserts one row per event straight into public.analytics_event with the publishable
-- key (client/components/Analytics.tsx). Rows hold no account, IP address or cookie: `session_id`
-- is a random value kept in the tab's sessionStorage, so "visitors" means browser sessions.
--
--   public.analytics_event   INSERT  anyone (anon or signed in), new rows only, stamped now
--                            SELECT  admins only
--   public.analytics_report  the numbers behind /admin/analytics; runs as the caller, so it
--                            returns zeros to anyone who is not an admin
--
-- Additive and idempotent.

create table if not exists public.analytics_event (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- pageview: a page was opened. click: a link or button was pressed. impression: a tracked
  -- element (a sponsor's logo) scrolled into view.
  kind text not null check (kind in ('pageview', 'click', 'impression')),
  path text not null check (char_length(path) between 1 and 200),
  -- For clicks and impressions: what kind of thing it was (sponsor, partner, outbound, link,
  -- button) and its name.
  category text check (char_length(category) <= 40),
  label text check (char_length(label) <= 120),
  -- Where a clicked link goes, without its query string.
  href text check (char_length(href) <= 300),
  -- The site the visitor came from (host only), on the first page view of a session.
  referrer text check (char_length(referrer) <= 120),
  session_id text check (char_length(session_id) <= 40),
  device text check (device in ('mobile', 'tablet', 'desktop'))
);

create index if not exists analytics_event_created_at on public.analytics_event (created_at);
create index if not exists analytics_event_kind_created_at on public.analytics_event (kind, created_at);

alter table public.analytics_event enable row level security;

revoke all on public.analytics_event from anon, authenticated;
grant insert on public.analytics_event to anon, authenticated;
grant select on public.analytics_event to authenticated;

drop policy if exists "Anyone can record an event" on public.analytics_event;
create policy "Anyone can record an event"
  on public.analytics_event
  for insert
  to anon, authenticated
  -- The timestamp is the server's: an event cannot be backdated or postdated.
  with check (created_at between now() - interval '1 minute' and now() + interval '1 minute');

drop policy if exists "Admins can read events" on public.analytics_event;
create policy "Admins can read events"
  on public.analytics_event
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Everything /admin/analytics shows for the last `days` days (today included), as one JSON object.
-- Days are counted in Toronto time.
create or replace function public.analytics_report(days integer default 30)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with span as (
    select
      (now() at time zone 'America/Toronto')::date as last_day,
      (now() at time zone 'America/Toronto')::date - (greatest(least(days, 365), 1) - 1) as first_day
  ),
  events as (
    select e.*, (e.created_at at time zone 'America/Toronto')::date as day
    from public.analytics_event e, span
    where e.created_at >= (span.first_day::timestamp at time zone 'America/Toronto')
  )
  select jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'pageviews', count(*) filter (where kind = 'pageview'),
        'visitors', count(distinct session_id) filter (where kind = 'pageview'),
        'clicks', count(*) filter (where kind = 'click'),
        'sponsor_clicks', count(*) filter (where kind = 'click' and category = 'sponsor')
      )
      from events
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day::date,
        'pageviews', coalesce(v.pageviews, 0),
        'visitors', coalesce(v.visitors, 0)
      ) order by d.day), '[]'::jsonb)
      from span
      cross join lateral generate_series(span.first_day::timestamp, span.last_day::timestamp, interval '1 day') as d(day)
      left join (
        select day, count(*) as pageviews, count(distinct session_id) as visitors
        from events
        where kind = 'pageview'
        group by day
      ) v on v.day = d.day::date
    ),
    'pages', (
      select coalesce(jsonb_agg(to_jsonb(p) order by p.views desc, p.path), '[]'::jsonb)
      from (
        select path, count(*) as views, count(distinct session_id) as visitors
        from events
        where kind = 'pageview'
        group by path
        order by count(*) desc, path
        limit 25
      ) p
    ),
    'clicks', (
      select coalesce(jsonb_agg(to_jsonb(c) order by c.clicks desc, c.label), '[]'::jsonb)
      from (
        select coalesce(category, 'other') as category, coalesce(label, '') as label, max(href) as href, count(*) as clicks
        from events
        where kind = 'click'
        group by 1, 2
        order by count(*) desc, 2
        limit 40
      ) c
    ),
    'sponsors', (
      select coalesce(jsonb_agg(to_jsonb(s) order by s.clicks desc, s.impressions desc, s.label), '[]'::jsonb)
      from (
        select
          category,
          label,
          count(*) filter (where kind = 'impression') as impressions,
          count(*) filter (where kind = 'click') as clicks
        from events
        where category in ('sponsor', 'partner') and kind in ('impression', 'click') and label is not null
        group by category, label
      ) s
    ),
    'referrers', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.visits desc, r.referrer), '[]'::jsonb)
      from (
        select referrer, count(*) as visits
        from events
        where kind = 'pageview' and referrer is not null
        group by referrer
        order by count(*) desc, referrer
        limit 15
      ) r
    ),
    'devices', (
      select coalesce(jsonb_agg(to_jsonb(v) order by v.visitors desc), '[]'::jsonb)
      from (
        select coalesce(device, 'unknown') as device, count(distinct session_id) as visitors
        from events
        where kind = 'pageview'
        group by 1
      ) v
    )
  );
$$;

revoke all on function public.analytics_report(integer) from public, anon;
grant execute on function public.analytics_report(integer) to authenticated;
