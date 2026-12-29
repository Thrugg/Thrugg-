-- Has one account's data ended up in another one? Run in Supabase: SQL Editor → New query → paste → Run.
-- Only reads. Until December 2026, signing in with a second account in a browser that held a first account's data could
-- copy or mix that data into the second account (see "Two accounts on one device" in README.md).
-- One line per app and pair of accounts. No line at all: no app has data of more than one account, so nothing was mixed here.
--   entries        what the account has in that app: one per day, bottle, place, card, setting …
--   also_in_other  how many of them the other account has too, with exactly the same content
-- A few in common are normal (settings nobody changed, examples). Most of them in common means the data was copied.
-- It cannot say which of the two accounts typed an entry: only you can see that from the entries.
with parts as (
  select owner, app, a.key as part, e.item
  from public.app_state,
       jsonb_each(case when jsonb_typeof(data) = 'object' then data else '{}'::jsonb end) a,
       lateral (
         select b.key || '=' || b.value::text as item from jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) b
         union
         select c.value::text from jsonb_array_elements(case when jsonb_typeof(a.value) = 'array' then a.value else '[]'::jsonb end) c
         union
         select a.value::text where jsonb_typeof(a.value) not in ('object', 'array')
       ) e
  where a.key not in ('v', 'lang', 'ui')   -- the same for most people
  union all
  -- Cordée keeps one row per entry, under one account only: the same content under two accounts is what can be found
  select owner, 'cordee', kind, data::text from public.cordee_items where not deleted and data is not null
),
pairs as (
  select p.app, p.owner, o.owner as other,
         count(*) as entries,
         count(*) filter (where exists (select 1 from parts q where q.owner = o.owner and q.app = p.app and q.part = p.part and q.item = p.item)) as also_in_other,
         string_agg(distinct p.part, ', ') filter (where exists (select 1 from parts q where q.owner = o.owner and q.app = p.app and q.part = p.part and q.item = p.item)) as in_common
  from parts p join (select distinct owner, app from parts) o on o.app = p.app and o.owner <> p.owner
  group by p.app, p.owner, o.owner
)
select app,
       coalesce((select email from auth.users u where u.id = pairs.owner), pairs.owner::text) as account,
       coalesce((select email from auth.users u where u.id = pairs.other), pairs.other::text) as other_account,
       entries, also_in_other, round(100.0 * also_in_other / nullif(entries, 0)) as percent, in_common
from pairs order by percent desc nulls last, app, account;
