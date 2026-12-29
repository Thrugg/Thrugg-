# Hub

A personal dashboard over the apps of this site: one figure per widget, read from the owner's account after sign-in, never written. The apps open from a button in the header. Two discoveries of the day need no account.

Live: https://thrugg.github.io/Thrugg-/hub/ (not linked from the apps index or the main README, on purpose) · Checks: `node --test hub/test/*.mjs`

No framework, no build step, nothing loaded from other sites. **Read [SECURITY.md](SECURITY.md) first**: it holds the audit of the database rules, the SQL that checks and repairs them, and what could not be verified from this repository.

## What it shows

| Widget | The figure | The line under it | Its date |
|---|---|---|---|
| Sleep (Nocturne) | time asleep | readiness for training, and the goal of that night | last night, or the night it belongs to |
| Weight (Forge) | last weight | progress of the cut, on the trend | the day it was weighed |
| Body fat (Forge) | the scale, set right by the nearest DEXA | the margin (one standard deviation) and that DEXA | the day of the scale reading |
| Arena Balance (Forge) | Balance | the domain with the lowest score | the last result |
| Safety Net Score | the score the app saved last | months of essentials saved; savings and the next level | the month it is for, and the day it was saved |
| Funds Ladder | what is missing on the next rung | the rung and its target; when it lands at the monthly amount set in Ladder; then the first that applies: what is really put in when that is well below the plan, the date wanted, the rung after it | when Ladder was last saved |
| Scent of the day (Sillage) | the bottle logged today | its house | today, or nothing |

Forge, Nocturne and the Funds Ladder are worked out by the calculations of those apps themselves (`forge/js`, `nocturne/js`, `ladder/js`, only read), so Hub and the app say the same. Safety Net's engine sits inside its page, so Hub shows what the app last saved.

A rung of the ladder can take its figures from Safety Net Score, Gains & Greeks (capital invested) or Écurie (the car's down payment). Hub takes them from the same account. Ladder takes them from the device, so the two can differ on a device where one of those apps was never opened.

**What is not of today does not look like today**: no colour, a hatching, a clock beside the date, and no "ready to push" about an older night. A figure that is missing, unreadable, only an example, or impossible gives an empty state with the reason.

## Signed in, signed out, offline

- **The apps**: a panel behind the button at the top left, closed until it is opened, the same signed in and signed out. Names and icons are public; each app has its own sign-in. It closes on a choice, a tap beside it, Escape, or when the keyboard leaves it.
- **Signed out**: the sign-in and the two discoveries, with the Earth below them. The table is not asked, and the page holds no figure.
- **Another account**: its own rows, or "Nothing saved in this account".
- **Session over** (ended elsewhere, refused, sign-out in another app): figures off the page first, then the sign-in with the reason.
- **Offline**: figures are kept in memory only. If the connection drops while Hub is open they stay, framed in dashes, with the time of the last reading. Opened or reloaded without a connection, Hub shows the sign-in and the two discoveries, no figure, and says why. The figures come back by themselves with the connection. The reason is in [`SECURITY.md`](SECURITY.md), section 4.

## The discoveries of the day

One entry of Firmament (28 traditions and 79 creatures and spirits today) and one country of Méridien (193 member states and 2 observers of the United Nations, as its own quiz counts them). The date in Berlin picks them, nothing else: the same for everybody, all day, changing at midnight there. Every entry has its day before one comes back. When an app gains or loses an entry the order is shuffled anew, so that day's pick can change once.

The dotted Earth shows where they are, under the daylight of the moment. Coastlines: [Natural Earth](https://www.naturalearthdata.com) through Méridien (public domain). Typefaces, flags and place data are Méridien's and Firmament's own files.
