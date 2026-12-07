# Football News 2026.12.07.1 — Cross-league team crests and identity safeguards

## Based on

Football News 2026.12.06.1 source archive. No HA user data was modified or reset.

## Defects fixed

1. The frontend requested old coordinator teams before teams currently visible in a requested monthly calendar. With the 200-name request limit, Roma, Wimborne and other cup/new-league teams could be entirely omitted. The active month/live fixtures now take priority.
2. Python and JavaScript normalized some club names differently, leaving stored badges unresolvable even when a valid crest was known. Both now normalize supported variants consistently (AS Roma/Roma, Wimborne Town/Wimborne, Sporting CP/Sporting Clube de Portugal, Brighton & Hove Albion, and existing aliases).
3. International UEFA/FIFA competitions span countries. The previous country-scoped SVG lookup did not cover them. Added an on-demand, rate-limited public GitHub Git-tree lookup with exact-name, unique-match requirements; truncated or ambiguous datasets are rejected.
4. A six-hour per-league negative-cache cooldown suppressed discovery for *newly displayed* teams even if those names had never been queried. Failed attempts now have individual cooldowns. Successful logo URLs continue to be reused.
5. HA Store records are now physically scoped by both config-entry ID and league code. Existing v1 records migrate safely (only when league matches); legacy files remain untouched. Existing cached name aliases migrate conservatively, with ambiguous conflicting URLs discarded.
6. Invalid direct image URLs no longer bypass the frontend allowlist. When an image URL fails at the client, it falls back to a neutral symbol, never a crest from an unrelated team.
7. The overview miniature fixture panel now enriches club crests through the same resolver used by Live, Fixtures, Results, standings and the club directory. The club/match detail views also use the shared resolver.
8. When more than nine leagues are visible, discovery now works in batches of three rather than silently ignoring the rest. This runs on demand after opening views, not at Home Assistant startup.
9. Diagnostic `team_logos_ready` includes up to six missing normalized names, alongside found/total counts, without URLs or authentication data.

## Data correctness

- No fabricated team IDs, crests, fixture dates, results or live events.
- No cross-league name lookups for domestic competitions.
- A multi-country cup lookup only returns a badge if its normalized club name is unique across the complete verified catalog. Ambiguous matches are deliberately left blank/neutral.
- Rejected URLs and network errors cannot overwrite previously validated HA Store badges.
- The original independent calendar source is unchanged and remains explicitly labeled as a fallback (daily snapshot, approximate times where applicable). This release does not claim independent verification of all competition fixtures or Live scores.

## Tests

- Python unittest: 289 tests passed.
- JavaScript Node tests: 40 test files passed.
- Added regression tests for Roma/Sporting CP, Wimborne, new clubs after negative-cache attempts, legacy HA Store migration, shared entry different leagues, global source ambiguity, more than nine competitions, missing/unsafe badges and all major match views.

## Installation

Back up Home Assistant. Extract the install archive into `/config` so it replaces `custom_components/football_news`; retain `.storage`. Restart Home Assistant and perform a full browser/Companion reload. Confirm frontend and backend show version 2026.12.07.1.

## Limitations

A public catalog may have no authentic artwork for some clubs; these remain a neutral badge rather than a fabricated crest. Actual image delivery still depends on the client's ability to reach the external image host. The GitHub index is used only on demand and may be unavailable due to network restrictions or rate limits. Test coverage is simulated and does not validate a user's actual HA network or all upstream data.
