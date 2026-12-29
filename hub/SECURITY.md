# Security: who can read what, and what still has to be checked

Audit of 28 December 2026, made from this repository only, before any screen of Hub was written. Updated on 29 December: weak points C and H, check V5, and the decision about offline figures in section 4.

**What this file cannot tell you.** The live database was not looked at. The files here say which rules *should* be in place; whether they are is not visible from the repository. Nothing below says that row-level security is correct in your project. Section 2 has the SQL that shows it, and until you have run it, treat it as **unverified**.

Why it matters: the project address and the publishable key are in `cloud.js`, which is public. That is how Supabase is meant to be used, but it leaves row-level security as the only thing between a stranger and your figures. Forge and Nocturne also offer "Create an account", so if sign-ups are open, anyone can be a signed-in user of the project.

## 1. What each place is meant to allow

The SQL in the repository was run in a local PostgreSQL 16 that imitates Supabase (its roles, its default grants, `auth.uid()`), then attacked with three made-up accounts and without an account. "Holds" means the SQL *as written here* held in that copy. It says nothing about the live project.

| Place | Used by | Meant to be | As written in the repository |
|---|---|---|---|
| `app_state` | every synced app, and Hub (read only) | one row per account and app, owner only | Holds: another account reads, changes and deletes 0 rows, cannot write in your name, cannot hand you a row. `tools/supabase-setup.sql` |
| `cordee_items` | Cordée | owner only | Holds for reading and writing. Weak point **C** below |
| `cordee-photos` (storage) | Cordée | private bucket, one folder per account | Holds for the policies. Weak point **D** below |
| `tandem_pair` | Tandem | readable by the two people who share a code | **Does not hold**: weak point **A** below. `tandem/supabase.sql` |
| `quote` (edge function) | Gains & Greeks | signed-in users only, stores nothing | The code checks the session itself and answers 401 without one. Weak point **E** below |

### Weak points found

- **A. Tandem: a third person can get in.** The rule "two people at most" is checked when a row is added, not when it is changed. An account that knows a tandem code can open a tandem of its own, then change that row's code to yours. It worked in the copy: the third account then read both learners' rows. It needs the 16-character code, which cannot be guessed, so this is about a code that was passed on or seen. What is exposed is what Tandem shares: names, flagged cards, totals. Fix **F2**.
- **B. The two Tandem helper functions can be called without an account.** The file takes the right away from `public`, but Supabase gives it to `anon` by name, and that grant stays. Called that way they answer "no" and "0", so nothing leaks today. Fix **F2** closes it.
- **C. Cordée: one shared list of ids.** The key of `cordee_items` is `id` alone, and some ids are fixed (`cfg:settings`, `cfg:badges`). The database refuses a second account that uses one of them, so that account could not save its settings, and up to 200 items were refused with it. Since 29 December 2026 Cordée then stores its copy as `<account>/cfg:settings`. What remains: an account can learn that an id exists, though not whose it is or what is in it. The clean key would be `(owner, id)`.
- **D. The photo bucket is only made private when it is created.** The SQL says `on conflict do nothing`: a bucket that already existed as public would have stayed public, and a public bucket ignores the policies for downloads. Check **V1**, fix **F3**.
- **E. `quote` can be called by any account of the project**, from any website (`Access-Control-Allow-Origin: *`), and loads the newest 2.x of the Supabase library each time it is deployed (`npm:@supabase/supabase-js@2`). The first matters only if sign-ups are open; for the second, write the full version.
- **F. All apps share one address.** The sign-in is kept in `localStorage` under `thrugg-auth`, which every page on `thrugg.github.io` can read, including pages of any other repository of that account. A script that any of these apps loads from elsewhere can take the sign-in with it and read what Hub reads. Hub's own strictness does not protect against that: section 3 lists those scripts.
- **G. The rules do not name a role.** `app_state` and `cordee_items` say "for all" without `to authenticated`. Without an account `auth.uid()` is empty and nothing matches, so it holds, but it is one mistake away from not holding. Fix **F1**.
- **H. A second account on the same device received the first one's data. Repaired on 29 December 2026.** `cloud.js` remembered on the device that an app "has synced", but not with which account. A second account that signed in there uploaded the first one's data as its own, or had the two merged (seen in a browser with invented data: 126 days of Forge weights). Row-level security could not stop it, since each account only wrote its own rows. Now the device knows whose data it holds, and puts it away when another account signs in: "Two accounts on one device" in `README.md`. **The repair does not undo what may have happened before it.** If two accounts were ever used in one browser, run **V5**.

### What could not be verified from the repository

- whether row-level security is switched on in the live project, and which policies exist there (someone may have added one by hand; policies add up, so one loose policy is enough);
- whether the photo bucket is private;
- whether sign-ups are open, whether e-mails must be confirmed, how long a session lasts;
- whether `quote` is deployed as in the file, and with "Verify JWT" on;
- whether other tables, views, functions or buckets exist. A view in `public` normally ignores row-level security;
- whether a secret key was ever published. None is in the files or in the 77 commits that could be read, but that copy of the history was not complete.

## 2. The SQL to run

Supabase dashboard → SQL Editor → New query. Each block stands alone: paste one, run it, read the result. The checks (V) change nothing. Each was tried on the local copy, both in good order and with faults put in on purpose.

### V1. The whole picture in one table

Every line must say `true` under `ok`; `found` names what is wrong. With the SQL of this repository and before fix F2, three lines say `false`: the two about Tandem's policies (weak point A) and number 8 (weak point B). A policy you made yourself for another bucket shows up under number 3: read it, it is not a fault by itself.

```sql V1
with
want(tbl, cmd, q, c) as (values
  ('public.app_state',    'ALL',    '(auth.uid()=owner)', '(auth.uid()=owner)'),
  ('public.cordee_items', 'ALL',    '(auth.uid()=owner)', '(auth.uid()=owner)'),
  ('public.tandem_pair',  'SELECT', '((owner=auth.uid())ORtandem_member(pair))', ''),
  ('public.tandem_pair',  'INSERT', '', '((owner=auth.uid())AND(tandem_others(pair)<2))'),
  ('public.tandem_pair',  'UPDATE', '(owner=auth.uid())', '((owner=auth.uid())AND(tandem_others(pair)<2))'),
  ('public.tandem_pair',  'DELETE', '(owner=auth.uid())', ''),
  ('storage.objects', 'SELECT', '((bucket_id=''cordee-photos''::text)AND((storage.foldername(name))[1]=(auth.uid())::text))', ''),
  ('storage.objects', 'INSERT', '', '((bucket_id=''cordee-photos''::text)AND((storage.foldername(name))[1]=(auth.uid())::text))'),
  ('storage.objects', 'UPDATE', '((bucket_id=''cordee-photos''::text)AND((storage.foldername(name))[1]=(auth.uid())::text))', '((bucket_id=''cordee-photos''::text)AND((storage.foldername(name))[1]=(auth.uid())::text))'),
  ('storage.objects', 'DELETE', '((bucket_id=''cordee-photos''::text)AND((storage.foldername(name))[1]=(auth.uid())::text))', '')),
have as (
  select schemaname || '.' || tablename as tbl, policyname, cmd,
    replace(replace(regexp_replace(coalesce(qual, ''), '\s', '', 'g'), '(SELECTauth.uid()ASuid)', 'auth.uid()'), 'public.', '') as q,
    replace(replace(regexp_replace(coalesce(with_check, ''), '\s', '', 'g'), '(SELECTauth.uid()ASuid)', 'auth.uid()'), 'public.', '') as c
  from pg_policies),
tbls(tbl) as (values ('public.app_state'), ('public.cordee_items'), ('public.tandem_pair'), ('storage.objects'))
select 1 as n, 'row-level security is on: ' || tbl as "check",
       coalesce((select relrowsecurity from pg_class where oid = to_regclass(tbl)), false) as ok,
       case when to_regclass(tbl) is null then 'this table does not exist' end as found
from tbls
union all
select 2, 'every expected policy is there: ' || t.tbl, count(w.cmd) = 0, string_agg('missing or different: ' || w.cmd, '; ')
from tbls t left join want w on w.tbl = t.tbl and not exists (select 1 from have h where h.tbl = w.tbl and h.cmd = w.cmd and h.q = w.q and h.c = w.c)
group by t.tbl
union all
select 3, 'and no other policy: ' || t.tbl, count(h.policyname) = 0, string_agg('"' || h.policyname || '" (' || h.cmd || ') using ' || h.q || ' check ' || h.c, '; ')
from tbls t left join have h on h.tbl = t.tbl and not exists (select 1 from want w where w.tbl = h.tbl and h.cmd = w.cmd and h.q = w.q and h.c = w.c)
group by t.tbl
union all
select 4, 'no table in "public" without row-level security', count(*) = 0, string_agg(relname, ', ')
from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity
union all
select 5, 'no view in "public" (a view can ignore row-level security)', count(*) = 0, string_agg(relname, ', ')
from pg_class where relnamespace = 'public'::regnamespace and relkind in ('v', 'm')
union all
select 6, 'the photo bucket exists and is private', coalesce(bool_and(not public), false), case when count(*) = 0 then 'no bucket "cordee-photos"' when bool_or(public) then 'it is PUBLIC: anyone with a link can open a photo' end
from storage.buckets where id = 'cordee-photos'
union all
select 7, 'no public bucket at all', count(*) = 0, string_agg(id, ', ') from storage.buckets where public
union all
select 8, 'nobody without an account can call a "security definer" function', count(*) = 0, string_agg(p.proname, ', ')
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')
order by 1, 2;
```

### V2. Be a stranger with an account

This takes on the role of a signed-in account that does not exist, and counts what it can see. `running_as` must say `authenticated`; if it says `postgres`, the change of role did not take and the numbers mean nothing. **Every number must be 0.** Anything else means that any account of the project can read that place.

```sql V2
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}';
select current_user as running_as,
       (select count(*) from public.app_state)    as app_state,
       (select count(*) from public.cordee_items) as cordee_items,
       (select count(*) from public.tandem_pair)  as tandem_pair,
       (select count(*) from storage.objects)     as files;
```

### V3. Be nobody

The same without an account. Expected: every number 0, or, after fix F1, the error `permission denied for table app_state`, which is even better.

```sql V3
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select current_user as running_as,
       (select count(*) from public.app_state)    as app_state,
       (select count(*) from public.cordee_items) as cordee_items,
       (select count(*) from public.tandem_pair)  as tandem_pair,
       (select count(*) from storage.objects)     as files;
```

The same question from outside, in a terminal. Expected: `[]`, or an error with `42501` after F1. Take the key from `cloud.js`.

```sh
curl "https://usgsrhwnnmumsbdgcgib.supabase.co/rest/v1/app_state?select=app&limit=1" -H "apikey: PUBLISHABLE_KEY"
```

### V4. Whose rows are these?

How many accounts have data, without showing whose or what. `accounts` should be the number of people you expect.

```sql V4
select app, count(distinct owner) as accounts, max(updated_at) as last_change from public.app_state group by app order by app;
select count(*) as accounts_in_the_project, count(*) filter (where email_confirmed_at is null) as never_confirmed from auth.users;
```

(The editor shows the result of the last line only: run the two lines one at a time.)

### V5. Was data copied from one account into another?

For weak point H. The query is in `tools/check-accounts.sql`; it only reads. No line: no app holds data of more than one account, so nothing was mixed this way. A line with a high `percent` means that most of what one account has in that app is also in the other one, word for word. It shows your accounts' e-mail addresses, so don't share the result. It cannot say who typed an entry first.

### F1. Put `app_state` and `cordee_items` right

Safe to run again. No data is touched. The apps never ask for these tables without a session, so taking the right away from `anon` changes nothing for them.

```sql F1
alter table public.app_state enable row level security;
drop policy if exists "owner only" on public.app_state;
create policy "owner only" on public.app_state for all to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
revoke all on public.app_state from anon;

alter table public.cordee_items enable row level security;
drop policy if exists "owner only" on public.cordee_items;
create policy "owner only" on public.cordee_items for all to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
revoke all on public.cordee_items from anon;

alter function public.touch_updated_at() set search_path = '';
```

If V1 names a policy that should not be there: `drop policy "its name" on public.app_state;` with the name and the table from the result.

### F2. Close the Tandem gap

For weak points A and B. Two learners who are already in a tandem notice nothing. The repository's own files are unchanged, so running `tandem/supabase.sql` again brings the gap back: run F2 after it. The same goes for `tools/supabase-setup.sql` and F1.

```sql F2
alter table public.tandem_pair enable row level security;
drop policy if exists "tandem write" on public.tandem_pair;
create policy "tandem write" on public.tandem_pair for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid() and public.tandem_others(pair) < 2);
revoke all on public.tandem_pair from anon;
revoke execute on function public.tandem_member(text), public.tandem_others(text) from anon;
```

### F3. Make sure the photo bucket is private

```sql F3
update storage.buckets set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg'] where id = 'cordee-photos';
```

If the editor refuses, use the dashboard: Storage → cordee-photos → Edit bucket → "Public bucket" off. If V1 says that a photo policy is missing, run the last part of `tools/supabase-setup.sql` again (from "Cordée photos").

### To check by hand in the dashboard

- **Authentication → Sign In / Providers**: turn off "Allow new users to sign up" once everyone who needs an account has one. Tandem's second learner needs one first. "Confirm email" on.
- **Edge Functions → quote → Details**: "Verify JWT" on.
- **Advisors → Security Advisor**: Supabase's own list of loose tables, views and functions.

## 3. Scripts loaded from elsewhere

What a page loads runs with everything that page can reach, the sign-in included (weak point F). A fingerprint (SRI) makes the browser refuse a file that has changed.

**Hub loads nothing from elsewhere.** The Supabase library is in `vendor/`, with a fingerprint in `index.html`, and the page's content policy allows scripts from this site only and connections to this site and the Supabase project only. If the copy in `vendor/` failed to load, `cloud.js` would fall back to its CDN address, and that policy blocks it.

None of the other apps uses a fingerprint. They were **not changed**; this is the list.

| File | Loaded by | Fingerprint, or what is needed |
|---|---|---|
| `cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js` | `cloud.js:12` (every synced app), `src/js/extras.js:1031` → `index.html` | `sha384-BWcjm9OdFth9TbhCxZPdm+gAOUMAzQy9nmTs12ioXdCcbVnJaPMn+fMUoQCLt60R`, or point both at `hub/vendor/supabase.js` (same file) |
| `unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js` | `src/index.template.html:18` → `index.html`, `grand-tour/js/atlas.js:70`, `passeport/js/map.js:4` | `sha384-5+cfbwT0iiub6VsQAdn6yz16nr6sDiQoHx6tm4O8OVYXHYOxcffFmCJBL0dgdvGp` |
| `unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.css` | the same, lines 17, 69, 4 | `sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK` |
| `unpkg.com/maplibre-contour@0.1.0/dist/index.min.js` | `src/index.template.html:19` → `index.html` | `sha384-rKd9nNV3F43xwxeA6WNNsPH+cMYQl6SEM+/HDoU/sgeuK+faXwhqXYA0Pwp0COXT` |
| `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.0/vision_bundle.mjs` | `forge/js/photo.js:8` | `sha384-847ge3VhbhIhs6bgSAJNd7ItdeGbu3dY5Tkzmf12qSyYXhIRYFtEjIS8pkUiZzOU` |
| `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1/vision_bundle.mjs` | `revelateur/js/vision.js:9` | `sha384-YN1WLhNpIcHS4MxTu2oyTBQ8z8VQ1hRWCjNtxtbIsyaMxAuPG4sATYsdYCCb5gIe` |
| the `wasm/` folder of both versions (13 to 14 MB) | the same two files | **vendor**, or fetch and compare: see below |
| `storage.googleapis.com/mediapipe-models/…/pose_landmarker_full.task` | `forge/js/photo.js:9` | data, not a script. Compare after download: `sha384-rCbh7FQOlfPSNaUIFE+77OZnvdP73KwV1c87AAxFvDCc/IwQVjeYcH/5AwdbX7Vw` |
| `…/blaze_face_short_range.tflite` | `revelateur/js/vision.js:11` | `sha384-DK7LKyczaWlQp0NJO4TTv5wARoWlAWz57/exd62cy3KJJNpayeiX3cT7q3iANQSy` |
| `…/blaze_face_full_range.tflite` | `revelateur/js/vision.js:12` | `sha384-T3/zen6MRN52p1Lwd7XsKZZJogGZvQyAi375B6SjL44ctVzZkJUhkRHxaPj4cVyC` |
| `…/efficientnet_lite0.tflite` | `revelateur/js/vision.js:13` | `sha384-fgT6s3VLYVoPQpccqt0/35qQJG3cjqzYo/XCv0eEO/d2sPPz01HjTVUIE8QqYuxI` |
| `cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js` | `src/js/extras.js:438` → `index.html` | `sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F` |
| `tesseract.js@5.1.1/dist/worker.min.js`, `tesseract.js-core@5.1.1`, `@tesseract.js-data/eng@1.0.0` | the same | **vendor**: `ecurie/vendor/tesseract/` already does this for German |

How to use them:

- A `<script>` or `<link>` takes `integrity="sha384-…" crossorigin="anonymous"`. For a tag made in JavaScript: `s.integrity = '…'; s.crossOrigin = 'anonymous';` before `s.src`. In Cordée, change `src/index.template.html` and rebuild.
- A module loaded with `import()` takes no fingerprint of its own, and a worker or a `.wasm` file asked for by a library takes none either. There, vendoring is the clean answer.
- Order of importance: `cloud.js` first (it runs in every synced app), then MapLibre (it runs in Cordée, Grand Tour and Passeport at the same address as your sign-in), then MediaPipe and Tesseract.

Where the fingerprints come from: the packages were downloaded from the npm registry on 28 December 2026 and matched the registry's own checksums; jsDelivr and unpkg serve the files of those packages. The two CDNs could not be reached from the machine that made this audit, so compare once before relying on one:

```sh
curl -s https://unpkg.com/maplibre-gl@5.24.0/dist/maplibre-gl.js | openssl dgst -sha384 -binary | base64
```

The models came straight from Google's address. It offers no checksum to compare with, so those four only say "the same file as on that day".

Vendored already, no outside script: Forge and Nocturne (fflate), Tandem (ts-fsrs), Méridien and Firmament (earcut), Écurie (Tesseract).

## 4. What Hub itself does

- It reads `app_state` with one `select`, for the five apps it shows, two that can feed a rung of the Funds Ladder (Gains & Greeks, Écurie) and Méridien, and writes nothing: no insert, no update, no `Cloud.mirror`. A test fails if one appears.
- Of those three, one value each is kept in memory (capital invested; the car put on the ladder; the days in a row of the quiz) and the rest is dropped on arrival.
- Firmament does not sync, so its days in a row are read from this device (`firmament.v1`), only while somebody is signed in. Hub never writes there. They belong to the device, not to the account.
- It asks for the owner of each row and only accepts rows whose owner is the signed-in account. If the database ever sent somebody else's row, Hub would drop it. That is a second lock, not a replacement for the first: it runs in the browser.
- `localStorage` holds `hub.v1`, the chosen language, and nothing else of Hub's. The sign-in itself (`thrugg-auth`) is the one the other apps use, kept by the Supabase library.
- It loads `cloud.js` for the sign-in only, marked `data-read-only`: signing in on Hub does not put another account's data away. The next app that is opened does that, before it reads anything.
- Not being linked anywhere hides nothing: this repository is public, so Hub's address is too. What protects the figures is the sign-in and row-level security.

### Decision: no figure is kept on the device

Decided on 28 December 2026. Personal figures live in the memory of the open page and nowhere else: no `localStorage`, no IndexedDB, no copy in the service worker's cache, encrypted or not.

**Why.** All apps share one address, `thrugg.github.io`, and a browser separates storage by address, not by folder. Whatever Hub stored could be read by every other page there: each app, each script an app loads from elsewhere (section 3), and the pages of any other repository of this account. Hub brings the most sensitive figures of five apps together in one place, so one stored copy would be the most rewarding thing to find. Encrypting it would not help: the key would have to lie beside it.

**What follows.**

| Situation | What Hub shows |
|---|---|
| The connection drops while Hub is open | the figures already read, marked as offline, with the time of the last reading |
| Hub is opened or reloaded without a connection | the sign-in and the two discoveries of the day, no figure |
| The connection comes back | the figures again, usually without signing in |
| Sign-out, end of the session, another account | the figures leave the page and the memory at once |

This differs from the first plan, which asked for the last synced figures with their time whenever Hub is offline. They are shown only as long as the page stays open.

**What it does not do.** The apps themselves keep their data in `localStorage`, so that they work offline. Hub adds no second copy, but it does not protect that one.
