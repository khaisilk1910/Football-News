"""Defensive async ESPN adapter (public, undocumented upstream endpoints)."""
from __future__ import annotations

import asyncio
import logging
import re
from datetime import datetime, timedelta, timezone
from time import monotonic
from urllib.parse import urlsplit
from typing import Any

import aiohttp
from .const import API_ROOT, season_year_for_league
from .fpl_calendar import FPLCalendarError, read_fpl_month
from .open_matchday_calendar import OpenMatchdayError, read_open_matchday_month
from .espn_site_stats import parse_espn_stats_html
from .live_score_fallback import LiveFallbackError, read_live_scores
from .models import (normalize_fixture, normalize_standings, normalize_news,
                     normalize_club, normalize_roster, normalize_leaders, normalize_teams)

_LOGGER = logging.getLogger(__name__)
_REQUEST_LIMIT = asyncio.Semaphore(4)


class ProviderError(Exception):
    """Network or invalid upstream provider response."""


class FootballProvider:
    """Request only required datasets with a single shared HA HTTP session."""

    supports_thorough_calendar = True

    def __init__(self, session: aiohttp.ClientSession, league: str):
        self.session = session
        self.league = league
        self.league_logo = ""  # Reuse the scoreboard envelope; never fetch the crest separately.
        self._cached: dict[str, tuple[float, Any]] = {}
        self._locks: dict[str, asyncio.Lock] = {}
        self._retry_after: dict[str, tuple[float, str]] = {}
        # Reuse the ESPN origin that actually answered a recent daily query.
        # Once the CDN has recovered a failed Site API call, do not repeat two
        # doomed Site requests for every one of the 31 days in a calendar.
        self._preferred_day_source = "site"
        self._preferred_day_until = 0.0
        self._leader_error_at: float = 0
        self._leader_error: str = ""
        self._live_alternate_logged_at: float = 0
        self._live_alternate_error_at: float = 0

    async def _json(self, path: str, params: dict | None = None) -> dict:
        return await self._json_url(f"{API_ROOT}/{path}", params)

    async def _json_url(self, url: str, params: dict | None = None) -> dict:
        """Only request allowlisted HTTPS ESPN Site API hosts.

        Let aiohttp/Home Assistant use its normal User-Agent. Supplying a
        nonstandard browser-like User-Agent is unnecessary and may trigger
        ESPN edge filtering. Include a bounded upstream error code/message in
        diagnostics without logging URLs containing secrets or response HTML.
        """
        parsed = urlsplit(url)
        site_api = (parsed.hostname in {"site.api.espn.com", "site.web.api.espn.com"}
                    and parsed.path.startswith("/apis/"))
        espn_cdn = (parsed.hostname == "cdn.espn.com" and
                    bool(re.fullmatch(r"/core/[a-z0-9._]+/scoreboard", parsed.path)))
        if parsed.scheme != "https" or not (site_api or espn_cdn):
            raise ProviderError("ESPN API host/path not allowed")
        try:
            async with _REQUEST_LIMIT:
                async with self.session.get(
                    url, params=params, timeout=aiohttp.ClientTimeout(total=12),
                    headers={"Accept": "application/json"},
                ) as response:
                    if response.status != 200:
                        detail = ""
                        try:
                            # ESPN often returns a JSON error with an actionable
                            # `message`, particularly after a query change.
                            body = await response.json(content_type=None)
                            if isinstance(body, dict):
                                detail = str(body.get("message") or body.get("error") or "")[:100]
                        except (ValueError, aiohttp.ClientError, TypeError):
                            pass
                        raise ProviderError(
                            f"HTTP {response.status} host={parsed.hostname} "
                            f"endpoint={parsed.path.rsplit('/', 1)[-1]} "
                            f"dates={(params or {}).get('dates', (params or {}).get('date', '-'))}: {detail}"
                        )
                    data = await response.json(content_type=None)
                    if not isinstance(data, dict):
                        raise ProviderError(f"Unexpected ESPN JSON at {parsed.hostname}")
                    return data
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise ProviderError(
                f"ESPN request failed host={parsed.hostname} "
                f"dates={(params or {}).get('dates', (params or {}).get('date', '-'))}: "
                f"{type(err).__name__}: {str(err)[:100]}"
            ) from err

    @staticmethod
    def _no_host_retry(error: Exception) -> bool:
        """Never work around an explicit ESPN access-denied/rate-limit result."""
        return "HTTP 403" in str(error) or "HTTP 429" in str(error)

    async def _site_scoreboard(self, dates: str, limit: int, *, alternate: bool = False) -> dict:
        path = f"site/v2/sports/soccer/{self.league}/scoreboard"
        params = {"dates": dates, "limit": limit}
        if alternate:
            # Only this fixed, known ESPN host is an alternate. Never allow
            # a user-supplied URL, external proxy, or arbitrary redirect.
            data = await self._json_url(f"https://site.web.api.espn.com/apis/{path}", params)
        else:
            data = await self._json(path, params)
        if not isinstance(data.get("events"), list):
            raise ProviderError(f"ESPN scoreboard dates={dates}: events array missing")
        return data

    async def _cdn_scoreboard(self, day: str) -> dict:
        """Independent ESPN-owned daily scoreboard envelope (not a proxy).

        The ESPN CDN uses ``date`` rather than Site API ``dates`` and puts
        its normal Site v2 scoreboard inside ``content.sbData``. Never accept
        an unrecognised envelope as an empty, successful schedule.
        """
        if not re.fullmatch(r"[0-9]{8}", day):
            raise ProviderError("Invalid ESPN CDN day")
        if not re.fullmatch(r"[a-z0-9._]{2,40}", self.league):
            raise ProviderError("Invalid ESPN league")
        data = await self._json_url(
            f"https://cdn.espn.com/core/{self.league}/scoreboard",
            {"xhr": 1, "date": day},
        )
        content = data.get("content")
        candidates = [data, data.get("sbData"),
                      content.get("sbData") if isinstance(content, dict) else None]
        scoreboard = next((item for item in candidates
                           if isinstance(item, dict) and isinstance(item.get("events"), list)), None)
        if scoreboard is None:
            raise ProviderError(f"ESPN CDN scoreboard missing content.sbData.events day={day}")
        return scoreboard

    async def _day_scoreboard(self, day: str, limit: int = 200,
                              *, prefer_cdn: bool = False) -> dict:
        cdn_first_error = None
        if prefer_cdn and self.session is not None:
            # A failed/empty monthly Site API response is NOT evidence that
            # the daily Site API will be any healthier. The CDN is an
            # independently served, documented ESPN scoreboard for a day.
            try:
                result = await self._cdn_scoreboard(day)
                self._preferred_day_source = "cdn"
                self._preferred_day_until = monotonic() + 600
                return result
            except ProviderError as err:
                if self._no_host_retry(err):
                    raise
                cdn_first_error = err
        preference = self._preferred_day_source
        if self.session is not None and monotonic() < self._preferred_day_until:
            try:
                if preference == "cdn":
                    return await self._cdn_scoreboard(day)
                if preference == "web":
                    return await self._site_scoreboard(day, limit, alternate=True)
            except ProviderError as preferred_error:
                if self._no_host_retry(preferred_error):
                    raise
                self._preferred_day_source = "site"
                self._preferred_day_until = 0.0
        try:
            return await self._site_scoreboard(day, limit)
        except ProviderError as primary:
            if self._no_host_retry(primary) or self.session is None:
                raise
            try:
                result = await self._site_scoreboard(day, limit, alternate=True)
                self._preferred_day_source = "web"
                self._preferred_day_until = monotonic() + 600
                return result
            except ProviderError as alternate:
                if self._no_host_retry(alternate):
                    raise
                try:
                    if cdn_first_error is not None:
                        raise cdn_first_error
                    result = await self._cdn_scoreboard(day)
                    self._preferred_day_source = "cdn"
                    self._preferred_day_until = monotonic() + 600
                    _LOGGER.info("ESPN recovered scoreboard via CDN league=%s day=%s matches=%d",
                                 self.league, day, len(result["events"]))
                    return result
                except ProviderError as cdn:
                    if self._no_host_retry(cdn):
                        raise
                    raise ProviderError(
                        f"ESPN day {day} unavailable: site={str(primary)[:125]}; "
                        f"web={str(alternate)[:125]}; cdn={str(cdn)[:125]}"
                    ) from cdn

    async def cached(self, key: str, ttl: int, factory):
        """Single-flight cache: exceptions never erase known-good content."""
        value = self._cached.get(key)
        if value and monotonic() - value[0] < ttl:
            return value[1]
        async with self._locks.setdefault(key, asyncio.Lock()):
            value = self._cached.get(key)
            if value and monotonic() - value[0] < ttl:
                return value[1]
            cooldown = self._retry_after.get(key)
            if cooldown and monotonic() < cooldown[0]:
                # Do not hammer ESPN with repeated reloads during an outage.
                # Most importantly: keep the REAL first failure, including
                # host/HTTP/DNS/timeout. The old generic message prevented
                # diagnosing why December's calendar was empty.
                remaining = max(1, int(cooldown[0] - monotonic()) + 1)
                raise ProviderError(
                    f"ESPN {key} retry in {remaining}s; previous failure: {cooldown[1]}"
                )
            try:
                result = await factory()
            except ProviderError as err:
                delay = 300 if "HTTP 429" in str(err) else 90
                self._retry_after[key] = (monotonic() + delay, str(err)[:310])
                if value is not None:
                    _LOGGER.debug("ESPN %s failed; keeping last-good coordinator snapshot", key)
                raise
            self._retry_after.pop(key, None)
            self._cached[key] = (monotonic(), result)
            return result

    @staticmethod
    def _months_between(start: datetime, end: datetime) -> list[str]:
        """Enumerate at most the calendar months that intersect a bounded window."""
        months = []
        year, month = start.year, start.month
        while (year, month) <= (end.year, end.month):
            months.append(f"{year:04d}{month:02d}")
            year, month = (year + 1, 1) if month == 12 else (year, month + 1)
        return months

    async def _month_events(self, yyyymm: str, *, thorough: bool = False) -> list[dict]:
        """Read one calendar month using ESPN Site API, never a retired range.

        Fast coordinator refreshes use only monthly/yearly lookups. An
        explicitly opened *single-league* calendar may verify a suspicious
        empty response with ESPN's alternate Site host and, as a final resort,
        at most 31 single-day requests. None of this runs during HA startup.
        Empty, invalid and denied responses never masquerade as real matches.
        """
        import calendar

        now = datetime.now(timezone.utc)
        year, month = int(yyyymm[:4]), int(yyyymm[4:])
        age_months = (now.year - year) * 12 + now.month - month
        ttl = 120 if age_months == 0 else (21600 if age_months > 0 else 900)

        def normalized(data: dict) -> list[dict]:
            # Filter *before* the normalizer's 400-row cap, especially for a
            # full-year reply where December games can occur after 400 rows.
            events = [event for event in data["events"] if isinstance(event, dict)
                      and str(event.get("date") or "")[:7].replace("-", "") == yyyymm]
            items = self._clean_fixtures(events)
            return [item for item in items
                    if item.get("kickoff", "")[:7].replace("-", "") == yyyymm]

        def update_logo(data: dict) -> None:
            for competition in (data.get("leagues") if isinstance(data.get("leagues"), list) else []):
                if not isinstance(competition, dict):
                    continue
                marks = competition.get("logos") or []
                if isinstance(marks, dict):
                    marks = [marks]
                for mark in marks:
                    href = mark.get("href") if isinstance(mark, dict) else None
                    if isinstance(href, str):
                        parsed = urlsplit(href)
                        if parsed.scheme == "https" and parsed.hostname == "a.espncdn.com":
                            self.league_logo = href
                            return

        async def read_year():
            return await self._site_scoreboard(yyyymm[:4], 1000)

        async def query_month():
            errors = []
            month_data = None
            try:
                month_data = await self._site_scoreboard(yyyymm, 500)
                update_logo(month_data)
                matches = normalized(month_data)
                if matches or not thorough:
                    return matches
                _LOGGER.info("ESPN month returned no games; verifying league=%s month=%s",
                             self.league, yyyymm)
            except ProviderError as err:
                if self._no_host_retry(err):
                    raise
                errors.append(f"month={err}")

            # Recheck using a year query if the month call failed, or if the
            # explicit calendar is empty. This is a real ESPN-supported filter.
            try:
                year_data = await self.cached(f"year:{yyyymm[:4]}", 1800, read_year)
                update_logo(year_data)
                matches = normalized(year_data)
                if matches:
                    _LOGGER.info("ESPN calendar recovered from year league=%s month=%s matches=%d",
                                 self.league, yyyymm, len(matches))
                    return matches
                if not thorough:
                    return []
            except ProviderError as err:
                if self._no_host_retry(err):
                    raise
                errors.append(f"year={err}")

            # The alternate is another ESPN-owned Site API hostname, not a
            # third-party scraper. Do not bypass HTTP 403/429.
            if self.session is not None and (thorough or errors):
                try:
                    alternate = await self._site_scoreboard(yyyymm, 500, alternate=True)
                    update_logo(alternate)
                    matches = normalized(alternate)
                    if matches:
                        _LOGGER.info("ESPN calendar recovered from alternate Site API "
                                     "league=%s month=%s matches=%d", self.league, yyyymm, len(matches))
                        return matches
                except ProviderError as err:
                    if self._no_host_retry(err):
                        raise
                    errors.append(f"site_web={err}")

            if not thorough:
                if errors:
                    raise ProviderError("ESPN calendar month/year unavailable: " + "; ".join(errors)[:330])
                return []

            # Single-day lookups still work after ESPN removed YYYYMMDD-YYYYMMDD
            # ranges. Only explicit single-league user requests reach here.
            # Process small batches, stop on access denial, never flood ESPN.
            last_day = calendar.monthrange(year, month)[1]
            combined: dict[str, dict] = {}
            daily_failures = []
            for first_day in range(1, last_day + 1, 3):
                days = [f"{yyyymm}{d:02d}" for d in
                        range(first_day, min(first_day + 3, last_day + 1))]
                results = await asyncio.gather(*(self._day_scoreboard(
                    day, prefer_cdn=self.session is not None) for day in days),
                                               return_exceptions=True)
                for day, result in zip(days, results, strict=True):
                    if isinstance(result, Exception):
                        daily_failures.append(f"{day}:{str(result)[:100]}")
                        if self._no_host_retry(result):
                            raise ProviderError(f"ESPN daily fallback blocked: {result}")
                        continue
                    update_logo(result)
                    for game in normalized(result):
                        combined[game["id"]] = game
                # If even the first batch cannot fetch any day, the API is
                # unavailable. Do not attempt another ~28 doomed requests.
                if first_day == 1 and len(daily_failures) == len(days):
                    raise ProviderError("ESPN calendar unavailable: " + "; ".join(
                        (errors + daily_failures)[:4])[:440])
            if daily_failures:
                # Calendar completeness is unknown; do not report a half-month
                # as an authoritative schedule. The WebSocket caller retains
                # last-known HA Store matches on this failure.
                raise ProviderError(
                    f"ESPN daily calendar incomplete ({len(daily_failures)}/{last_day} days); "
                    + "; ".join(daily_failures[:2])[:180]
                )
            games = sorted(combined.values(), key=lambda game: game.get("kickoff") or "")
            _LOGGER.info("ESPN calendar daily recovery league=%s month=%s days=%d games=%d",
                         self.league, yyyymm, last_day, len(games))
            return games

        # Verified on-demand queries must not reuse a possibly empty fast
        # background month cache. Both are still server-side single-flight.
        key = f"month:{yyyymm}:verified" if thorough else f"month:{yyyymm}"
        return await self.cached(key, ttl, query_month)

    async def _month_with_fallback(self, yyyymm: str, *, thorough: bool = False) -> list[dict]:
        """ESPN-first schedule with independent, league-agnostic fallback.

        A denied ESPN origin is NOT retried via another ESPN hostname. The
        independent daily CSV may recover a scheduled calendar (not Live).
        An empty monthly ESPN envelope is checked independently for dates
        that might have been omitted. Only explicit calendar requests use it.
        """
        primary_error = None
        primary = None
        try:
            primary = await self._month_events(yyyymm, thorough=thorough)
            if primary:
                return primary
        except ProviderError as err:
            primary_error = err
            if "HTTP 429" in str(err):
                raise
        if self.session is None:
            if primary_error:
                raise primary_error
            return primary or []
        month = f"{yyyymm[:4]}-{yyyymm[4:]}"
        failures = []

        # Keep the existing verified FPL fallback for Premier League, whose
        # full-season snapshot contains times in proper UTC.
        if self.league == 'eng.1' and primary_error is not None:
            async def load_fpl():
                try:
                    return await read_fpl_month(self.session, month)
                except FPLCalendarError as err:
                    raise ProviderError(f"FPL mirror: {err}") from err
            try:
                games = await self.cached(f"fpl_mirror:{yyyymm}", 900, load_fpl)
                if games:
                    _LOGGER.info('Football News calendar recovered league=%s month=%s '
                                 'source=fpl_mirror games=%d', self.league, month, len(games))
                    return games
            except ProviderError as err:
                failures.append(f"FPL: {err}")

        async def independent():
            try:
                return await read_open_matchday_month(self.session, self.league, month)
            except OpenMatchdayError as err:
                raise ProviderError(f"open-matchday: {err}") from err
        try:
            games = await self.cached(f"open_matchday:{yyyymm}", 900, independent)
            if games:
                _LOGGER.info('Football News calendar recovered league=%s month=%s '
                             'source=open_matchday games=%d', self.league, month, len(games))
                return games
            # An explicitly published empty month is valid; don't invent
            # fixtures. If ESPN explicitly failed, explain the fallback was
            # available but had no listed matches this month.
            if primary_error is not None:
                _LOGGER.info('Football News calendar mirror empty league=%s month=%s '
                             'original=%s', self.league, month, str(primary_error)[:120])
            return primary or []
        except ProviderError as err:
            failures.append(str(err))
            if primary_error is not None:
                raise ProviderError('ESPN: ' + str(primary_error)[:210] + '; independent: ' +
                                    '; '.join(failures)[:220]) from err
            # An empty ESPN response is not an error, though its completeness
            # cannot be established if the independent provider is unavailable.
            _LOGGER.warning('Football News independent calendar unavailable league=%s '
                            'month=%s error=%s', self.league, month, str(err)[:180])
            return primary or []

    async def favourite_form_history(
        self, team_ids: list[str], known_fixtures: list[dict] | None = None,
    ) -> dict:
        """Find up to 10 *real* completed league games for each favourite.

        The normal coordinator only retains a 14-day history to keep startup
        light. Older months are read solely for an open Overview, once per
        league/month via the provider's shared single-flight cache. Fetch in
        bounded batches and stop early when every club has ten results.
        """
        ids = list(dict.fromkeys(str(team_id) for team_id in team_ids
                                 if str(team_id).isascii() and str(team_id).isdigit()
                                 and 0 < len(str(team_id)) <= 16))[:5]
        if not ids:
            return {"fixtures": [], "complete": True, "partial": False}

        now = datetime.now(timezone.utc)
        found: dict[str, dict] = {}

        def incorporate(items: list[dict]) -> None:
            for fixture in items:
                if not isinstance(fixture, dict) or fixture.get("state") != "post":
                    continue
                if not fixture.get("id") or not fixture.get("kickoff"):
                    continue
                try:
                    kickoff = datetime.fromisoformat(str(fixture["kickoff"]).replace("Z", "+00:00"))
                    if kickoff.tzinfo is None or kickoff > now:
                        continue
                except (TypeError, ValueError):
                    continue
                home, away = fixture.get("home") or {}, fixture.get("away") or {}
                if str(home.get("id")) not in ids and str(away.get("id")) not in ids:
                    continue
                if not isinstance(home.get("score"), int) or isinstance(home.get("score"), bool):
                    continue
                if not isinstance(away.get("score"), int) or isinstance(away.get("score"), bool):
                    continue
                found[str(fixture["id"])] = fixture

        def recent(team_id: str) -> list[dict]:
            return sorted((match for match in found.values()
                           if team_id in (str((match.get("home") or {}).get("id")),
                                          str((match.get("away") or {}).get("id")))),
                          key=lambda match: match.get("kickoff") or "", reverse=True)[:10]

        incorporate(known_fixtures or [])
        if all(len(recent(team)) >= 10 for team in ids):
            return {"fixtures": list({str(game["id"]): game for team in ids
                                      for game in recent(team)}.values()),
                    "complete": True, "partial": False}

        # Up to ~8 calendar months (240 days). During an offseason or before
        # ten games have been played, return fewer games rather than inventing
        # form. Three batches max: network I/O is never part of HA startup.
        months = list(reversed(self._months_between(now - timedelta(days=220), now)))
        failed_months = 0
        for offset in range(0, len(months), 3):
            if all(len(recent(team)) >= 10 for team in ids):
                break
            batch = months[offset:offset+3]
            results = await asyncio.gather(*(self._month_events(month) for month in batch),
                                           return_exceptions=True)
            for month, result in zip(batch, results, strict=True):
                if isinstance(result, Exception):
                    failed_months += 1
                    _LOGGER.debug("Favourite form history month unavailable league=%s month=%s cause=%s",
                                  self.league, month, type(result).__name__)
                else:
                    incorporate(result)
        games = {str(game["id"]): game for team in ids for game in recent(team)}
        return {"fixtures": sorted(games.values(), key=lambda f: f.get("kickoff") or "",
                                    reverse=True),
                "complete": all(len(recent(team)) >= 10 for team in ids),
                "partial": bool(failed_months)}

    async def matchday_scoreboard(self, yyyymmdd: str) -> list[dict]:
        """Fetch fresh scores for one UTC day, independent of month cache.

        Dashboard devices share the same provider single-flight cache. During
        Live this has a 12-second TTL; the coordinator chooses a 15-60 second
        cadence. Invalid/empty envelopes never overwrite a known-good match.
        """
        if len(yyyymmdd) != 8 or not yyyymmdd.isascii() or not yyyymmdd.isdigit():
            raise ProviderError("Invalid matchday")
        try:
            datetime.strptime(yyyymmdd, "%Y%m%d")
        except ValueError as err:
            raise ProviderError("Invalid matchday") from err

        async def fetch():
            payload = await self._day_scoreboard(yyyymmdd)
            # ESPN's date filter can be interpreted in a competition/local
            # timezone. Do not discard a legitimate match crossing UTC midnight.
            return self._clean_fixtures(payload["events"])

        return await self.cached(f"matchday:{yyyymmdd}", 12, fetch)

    async def live_fixtures(self, days: tuple[str, ...]) -> list[dict]:
        """Use ESPN when it works, otherwise an independent real-score feed.

        One Live2Sport call is shared across all HA leagues for 60 seconds.
        A calendar-only provider is never promoted into a live-score source.
        """
        if not days:
            return []
        # Keep room for the independent 9s fallback inside the HA WebSocket
        # Live timeout (16s). A slow ESPN DNS/edge request must not consume
        # the entire budget before the second source can even start.
        try:
            results = await asyncio.wait_for(asyncio.gather(
                *(self.matchday_scoreboard(day) for day in days[:3]),
                return_exceptions=True), timeout=5.5)
        except asyncio.TimeoutError:
            results = [ProviderError("ESPN matchday timed out after 5.5s") for _ in days[:3]]
        matches, errors = [], []
        for day, result in zip(days, results, strict=True):
            if isinstance(result, Exception):
                errors.append(f"{day}: {type(result).__name__}: {str(result)[:110]}")
            else:
                matches.extend(result)
        if errors:
            _LOGGER.debug("ESPN matchday partial failure league=%s days=%s",
                          self.league, ", ".join(errors))
        # A successful nonempty ESPN response remains authoritative. A blank
        # ESPN response is rechecked via the independent scorer, not inferred
        # from an old month calendar.
        if matches:
            return matches
        if self.session is not None:
            try:
                alternate = await read_live_scores(self.session, self.league)
                if self._live_alternate_logged_at == 0 or monotonic() - self._live_alternate_logged_at > 180:
                    _LOGGER.info("Football News independent Live feed league=%s matches=%d source=Live2Sport",
                                 self.league, len(alternate))
                    self._live_alternate_logged_at = monotonic()
                return alternate
            except LiveFallbackError as exc:
                if self._live_alternate_error_at == 0 or monotonic() - self._live_alternate_error_at > 300:
                    _LOGGER.warning("Football News independent Live source failed league=%s reason=%s",
                                    self.league, str(exc)[:140])
                    self._live_alternate_error_at = monotonic()
                if len(errors) == len(results):
                    raise ProviderError("All Live score providers unavailable: ESPN=" +
                                        "; ".join(errors)[:180] +
                                        "; Live2Sport=" + str(exc)[:130]) from exc
        if len(errors) == len(results):
            raise ProviderError("All live scoreboard days unavailable: " + "; ".join(errors)[:300])
        return matches

    async def fixtures(self) -> list[dict]:
        """Load the 14-day history plus 35-day outlook by *calendar month*.

        The full window spans up to three months, with single-flight cache per
        calendar month and bounded concurrency. A partial outage preserves
        successfully fetched months; a total outage raises ProviderError so
        the coordinator keeps its last-good snapshot.
        """
        now = datetime.now(timezone.utc)
        start, end = now - timedelta(days=14), now + timedelta(days=35)
        months = self._months_between(start, end)
        results = await asyncio.gather(
            *(self._month_with_fallback(month) for month in months), return_exceptions=True
        )
        matches = []
        failures = []
        for month, result in zip(months, results, strict=True):
            if isinstance(result, Exception):
                failures.append(f"{month}: {result}")
            else:
                matches.extend(result)
        if failures:
            _LOGGER.warning("Football News %s calendar months failed: %s",
                            self.league, "; ".join(failures)[:400])
        if len(failures) == len(months):
            raise ProviderError("All calendar months failed: " + "; ".join(failures)[:300])
        # Match time is UTC; allow matches on either boundary day, not a strict
        # hour-to-hour cutoff that hides completed fixtures earlier today.
        start_day, end_day = start.date().isoformat(), end.date().isoformat()
        return self._clean_fixtures_raw(matches, start_day, end_day)

    @staticmethod
    def _clean_fixtures_raw(matches: list[dict], start_day: str, end_day: str) -> list[dict]:
        unique = {item["id"]: item for item in matches
                  if start_day <= item.get("kickoff", "")[:10] <= end_day}
        return sorted(unique.values(), key=lambda item: item.get("kickoff") or "")[:400]

    def _clean_fixtures(self, events: list) -> list[dict]:
        """Deduplicate ESPN events, then sort in kickoff order."""
        unique = {}
        for event in events:
            if isinstance(event, dict):
                item = normalize_fixture(event, self.league)
                if item is not None:
                    unique[item["id"]] = item
        return sorted(unique.values(), key=lambda item: item.get("kickoff") or "")[:400]

    async def teams(self) -> list[dict]:
        """Load the competition's team directory on demand, not at HA startup."""
        async def fetch():
            data = await self._json(f"site/v2/sports/soccer/{self.league}/teams", {"limit": 100})
            teams = normalize_teams(data)
            if not teams:
                raise ProviderError("Team directory is absent or empty")
            return teams
        return await self.cached("teams", 12 * 3600, fetch)

    @staticmethod
    def _usable_standings(rows: list[dict]) -> bool:
        """Reject metadata stubs containing team names but no match statistics."""
        return len(rows) >= 2 and any(
            row.get("points") is not None or row.get("played") is not None or
            row.get("wins") is not None for row in rows
        )

    async def standings(self) -> list[dict]:
        """Read the current-season table without caching empty ESPN stubs.

        ESPN sometimes returns HTTP 200 with only metadata, or a nested table.
        Try the canonical site endpoint first; if it has no usable rows, try
        the documented alternate site domain with explicit season selection.
        Do not retry a 403/429 response using a mirror.
        """
        async def fetch():
            path = f"v2/sports/soccer/{self.league}/standings"
            first_error = None
            try:
                payload = await self._json(path)
                rows = normalize_standings(payload)
                season_info = payload.get("season")
                returned_season = (season_info.get("year") if isinstance(season_info, dict) else None)
                if self._usable_standings(rows) and (returned_season is None or str(returned_season) == str(self._season_year())):
                    return rows
                first_error = ProviderError("ESPN returned an empty, outdated or metadata-only table")
            except ProviderError as err:
                first_error = err
                if "HTTP 429" in str(err) or "HTTP 403" in str(err):
                    raise
            # One bounded fallback, not a cascade of scraping and retries.
            # The alternate host is an ESPN-owned site API, not a third party.
            try:
                payload = await self._json_standings_mirror(path, self._season_year())
                rows = normalize_standings(payload)
                season_info = payload.get("season")
                returned_season = (season_info.get("year") if isinstance(season_info, dict) else None)
                if self._usable_standings(rows) and (returned_season is None or str(returned_season) == str(self._season_year())):
                    _LOGGER.debug("ESPN standings restored via alternate site endpoint league=%s", self.league)
                    return rows
            except ProviderError as err:
                _LOGGER.debug("ESPN standings mirror failed league=%s reason=%s",
                              self.league, type(err).__name__)
            raise ProviderError(f"ESPN standings unavailable for {self.league}; cached table retained") from first_error
        return await self.cached("standings", 6 * 3600, fetch)

    async def _json_standings_mirror(self, path: str, season: int) -> dict:
        """Request a single allowlisted ESPN alternate standings endpoint."""
        url = f"https://site.web.api.espn.com/apis/{path}"
        try:
            async with _REQUEST_LIMIT:
                async with self.session.get(
                    url, params={"season": season}, timeout=aiohttp.ClientTimeout(total=10),
                    headers={"Accept": "application/json", "User-Agent": "FootballNews-HA/1.0"},
                ) as response:
                    if response.status != 200:
                        raise ProviderError(f"ESPN standings mirror HTTP {response.status}")
                    data = await response.json(content_type=None)
                    if not isinstance(data, dict):
                        raise ProviderError("ESPN standings mirror returned invalid JSON envelope")
                    return data
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise ProviderError(f"ESPN standings mirror request failed: {type(err).__name__}") from err

    async def news(self) -> list[dict]:
        async def fetch():
            data = await self._json(f"site/v2/sports/soccer/{self.league}/news", {"limit": 15})
            if not isinstance(data.get("articles"), list):
                raise ProviderError("News response has no articles array")
            return normalize_news(data, self.league)
        return await self.cached("news", 30 * 60, fetch)

    async def summary(self, event_id: str) -> dict:
        # Strictly restrict to ESPN numeric event identifiers.
        if not event_id.isascii() or not event_id.isdigit() or len(event_id) > 24:
            raise ProviderError("Invalid event identifier")
        async def fetch():
            return await self._json(f"site/v2/sports/soccer/{self.league}/summary", {"event": event_id})
        # Multiple open match views share one fetch; a Live viewer can refresh
        # the event timeline every ~15s without each device calling ESPN.
        return await self.cached(f"summary:{event_id}", 12, fetch)

    async def club(self, team_id: str) -> dict:
        if not team_id.isascii() or not team_id.isdigit() or len(team_id) > 16:
            raise ProviderError("Invalid team identifier")
        async def fetch():
            return normalize_club(await self._json(f"site/v2/sports/soccer/{self.league}/teams/{team_id}"), self.league)
        return await self.cached(f"club:{team_id}", 24 * 3600, fetch)

    async def roster(self, team_id: str) -> list[dict]:
        if not team_id.isascii() or not team_id.isdigit() or len(team_id) > 16:
            raise ProviderError("Invalid team identifier")
        async def fetch():
            return normalize_roster(await self._json(f"site/v2/sports/soccer/{self.league}/teams/{team_id}/roster"))
        return await self.cached(f"roster:{team_id}", 12 * 3600, fetch)

    def _season_year(self, now: datetime | None = None) -> int:
        now = now or datetime.now(timezone.utc)
        # Domestic European leagues start in summer. MLS, Brazil, Ireland and
        # international tournaments use their calendar competition year.
        return season_year_for_league(self.league, now)

    async def leaders(self) -> list[dict]:
        """Read goal/assist leaders on demand from supported ESPN endpoints.

        Score categories and athlete references must be supplied by ESPN. Never
        calculate league-wide top scorers from a partial match window.
        """
        # Failure cooldown prevents repeated frontend views from hammering
        # undocumented upstream endpoints. Successful cache is 6 hours.
        if self._leader_error_at and monotonic() - self._leader_error_at < 120:
            raise ProviderError(self._leader_error or "Leader source temporarily unavailable")
        async def fetch():
            now = datetime.now(timezone.utc)
            # European competitions generally use the starting calendar year of
            # their season (2026/27 => 2026). Jan-Jun belongs to prior season.
            season = self._season_year(now)
            core = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/" + self.league
            # Season-specific Core leaders are preferred over all-season feeds.
            # ESPN JSON interfaces are public but undocumented and may change.
            # Avoid scraping www.espn.com pages protected by browser challenges.
            sources = (
                (f"{core}/seasons/{season}/types/2/leaders", {}),
                (f"{core}/seasons/{season}/leaders", {}),
                (f"{core}/leaders", {}),
                (f"{API_ROOT}/v2/sports/soccer/{self.league}/leaders", {}),
            )
            errors = []
            result_rows: dict[tuple[str, str], dict] = {}
            throttled = False
            for index, (url, params) in enumerate(sources):
                # Full Players view needs up to Top 15 for BOTH scoring and
                # assists. Continue only while those lists are incomplete.
                if index >= 2 and all(sum(row[0] == cat for row in result_rows) >= 15
                                      for cat in ("goals", "assists")):
                    break
                try:
                    data = await self._absolute_json(url, params)
                    if url.startswith("https://sports.core.api.espn.com/"):
                        data = await self._resolve_core_leaders(data)
                    rows = normalize_leaders(data)
                    for row in rows:
                        key = (row["category"], row["player"].strip().casefold())
                        if key not in result_rows or row["value"] > result_rows[key]["value"]:
                            result_rows[key] = row
                    if rows:
                        _LOGGER.info("ESPN leaders league=%s season=%s source=%s categories=%s rows=%d",
                                     self.league, season, url.split('/')[2],
                                     sorted({r['category'] for r in rows}), len(rows))
                        # Continue through league-wide ESPN leader feeds to fill
                        # missing categories. Never synthesize top-N from partial
                        # per-athlete or single-match samples.
                        counts = {cat: sum(r["category"] == cat for r in result_rows.values())
                                  for cat in ("goals", "assists", "yellow_cards", "red_cards")}
                        # Avoid extra requests once both full Top 15 lists are
                        # present; the Overview still shows only the first 3.
                        if counts["goals"] >= 15 and counts["assists"] >= 15:
                            break
                    else:
                        errors.append(f"{url.split('/')[2]}: unrecognized leaderboard JSON")
                except ProviderError as err:
                    errors.append(f"{url.split('/')[2]}: {str(err)[:65]}")
                    if "HTTP 429" in str(err) or "HTTP 403" in str(err):
                        throttled = True
                        break  # honor ESPN rate limits / access restrictions
            # Normal public ESPN stats pages can contain server-rendered tables.
            # A robot check, HTTP 403, or JavaScript-only page is NOT bypassed.
            if not throttled and any(sum(row[0] == cat for row in result_rows) < 15
                                     for cat in ("goals", "assists")):
                try:
                    site_rows = await self._site_stats_html(season)
                    for row in site_rows:
                        key = (row["category"], row["player"].strip().casefold())
                        if key not in result_rows:
                            result_rows[key] = row
                except ProviderError as error:
                    errors.append(f"www.espn.com: {str(error)[:65]}")
            if result_rows:
                return sorted(result_rows.values(), key=lambda r: (r['category'], -r['value'], r['player']))
            _LOGGER.warning("ESPN leaders unavailable league=%s season=%s throttled=%s attempts=%s",
                            self.league, season, throttled, "; ".join(errors)[:320])
            raise ProviderError("ESPN season rankings unavailable: " + "; ".join(errors)[:260])
        cache_key = "leaders:" + str(self._season_year())
        try:
            result = await self.cached(cache_key, 6*3600, fetch)
            self._leader_error_at = 0
            self._leader_error = ""
            return result
        except ProviderError as err:
            self._leader_error_at = monotonic()
            self._leader_error = str(err)[:220]
            raise

    async def _site_stats_html(self, season: int) -> list[dict]:
        """Read ESPN's publicly rendered tables, only if the site permits access.

        No login, proxy, challenge solving or embedded script execution.
        """
        if not (2000 <= season <= 2100):
            raise ProviderError("Invalid ESPN season")
        url = ("https://www.espn.com/soccer/stats/_/league/"
               f"{self.league}/season/{season}")
        try:
            async with _REQUEST_LIMIT:
                async with self.session.get(
                    url, timeout=aiohttp.ClientTimeout(total=7),
                    headers={"Accept": "text/html", "User-Agent": "FootballNews-HA/1.0"},
                ) as response:
                    if response.status != 200:
                        raise ProviderError(f"HTTP {response.status} at ESPN public stats")
                    if "html" not in response.headers.get("Content-Type", ""):
                        raise ProviderError("ESPN stats page is not HTML")
                    if response.content_length and response.content_length > 2_500_000:
                        raise ProviderError("ESPN stats page exceeds size limit")
                    html = await response.text(errors="replace")
                    if len(html) > 2_500_000:
                        raise ProviderError("ESPN stats page exceeds size limit")
                    if "verify that you're not a robot" in html.casefold():
                        raise ProviderError("ESPN site requires browser verification")
                    return parse_espn_stats_html(html)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise ProviderError(f"ESPN stats page unavailable: {type(err).__name__}") from err

    async def _resolve_core_leaders(self, payload: dict) -> dict:
        """Resolve ESPN Core reference objects with a bounded concurrent batch.

        Core sometimes embeds a `$ref` rather than a player name. Sequential
        lookups across 20 athletes can exceed the HA frontend WebSocket timeout.
        Expand up to fifteen athletes for scoring/assists and at most five for
        other categories. Bounded concurrent requests never block HA startup.
        """
        groups = payload.get("categories") or payload.get("items")
        if not isinstance(groups, list):
            return payload
        data = {**payload, "categories": groups} if "categories" not in payload else payload
        base = ("https://sports.core.api.espn.com/v2/sports/soccer/leagues/"
                f"{self.league}/")
        # Core can use either a league-level or season-scoped athlete reference.
        allowed = re.compile(re.escape(base) +
            r"(?:seasons/[0-9]{4}/)?(?:athletes|teams)/[0-9]{1,18}"
            r"(?:\?[a-zA-Z0-9=&_%-]+)?$")
        targets: dict[str, list[tuple[dict, str]]] = {}
        for group in groups[:18]:
            if not isinstance(group, dict):
                continue
            records = group.get("leaders") or group.get("entries") or []
            if not isinstance(records, list):
                continue
            label=str(group.get("name") or group.get("displayName") or "").casefold()
            max_rows=15 if ("goal" in label or "scor" in label or "assist" in label) else 5
            for record in records[:max_rows]:
                if not isinstance(record, dict):
                    continue
                for field in ("athlete", "team"):
                    obj = record.get(field)
                    if not isinstance(obj, dict):
                        continue
                    ref = obj.get("$ref")
                    if isinstance(ref, str) and allowed.fullmatch(ref):
                        # ESPN sometimes embeds displayName and a reference but
                        # omits id/headshot. The permitted reference itself holds
                        # the athlete ID; no extra network request is required.
                        if field == "athlete" and not obj.get("id"):
                            obj["id"] = ref.split("?", 1)[0].rsplit("/", 1)[-1]
                        if obj.get("displayName") or obj.get("fullName"):
                            continue
                        targets.setdefault(ref, []).append((record, field))
                    elif isinstance(ref, str) and not (obj.get("displayName") or obj.get("fullName")):
                        # Discard untrusted/unsupported URLs entirely.
                        record[field] = {}
        # Do not resolve more than thirty references or wait indefinitely.
        # Names embedded in ESPN leader rows require no extra requests.
        targets = dict(list(targets.items())[:30])
        local_limit = asyncio.Semaphore(6)
        async def read_ref(url: str):
            async with local_limit:
                try:
                    return url, await self._absolute_json(url)
                except ProviderError as error:
                    _LOGGER.debug("ESPN leader reference unavailable league=%s: %s",
                                  self.league, type(error).__name__)
                    return url, {}
        if targets:
            jobs=[asyncio.create_task(read_ref(url)) for url in targets]
            done, pending = await asyncio.wait(jobs, timeout=10)
            for job in pending:
                job.cancel()
            if pending:
                await asyncio.gather(*pending,return_exceptions=True)
            results=[job.result() for job in done if not job.cancelled() and not job.exception()]
            for url, resolved in results:
                if not isinstance(resolved, dict):
                    continue
                for record, field in targets[url]:
                    if resolved.get("displayName") or resolved.get("fullName") or resolved.get("name"):
                        record[field] = resolved
        return data

    async def _absolute_json(self, url: str, params: dict | None = None) -> dict:
        """Use only two known HTTPS ESPN hosts for player leader feeds."""
        if not any(url.startswith(prefix) for prefix in (
            "https://site.web.api.espn.com/apis/common/v3/sports/soccer/",
            f"{API_ROOT}/v2/sports/soccer/",
            "https://sports.core.api.espn.com/v2/sports/soccer/leagues/",
        )):
            raise ProviderError("Unsupported leader API host")
        try:
            async with _REQUEST_LIMIT:
                async with self.session.get(url, params=params,
                    timeout=aiohttp.ClientTimeout(total=6),
                    headers={"Accept": "application/json", "User-Agent": "FootballNews-HA/1.0"}) as response:
                    if response.status != 200:
                        raise ProviderError(f"HTTP {response.status} at leaders")
                    data = await response.json(content_type=None)
                    if not isinstance(data, dict):
                        raise ProviderError("Unsupported leader JSON")
                    return data
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise ProviderError(f"Leader feed failed: {type(err).__name__}") from err

    async def fixtures_month(self, month: str, *, thorough: bool = True) -> list[dict]:
        """Fetch full month only when requested; never during HA startup."""
        if (len(month) != 7 or month[4] != "-" or
            not (month[:4] + month[5:]).isascii() or
            not (month[:4] + month[5:]).isdigit()):
            raise ProviderError("Month must have the YYYY-MM format")
        year, number = int(month[:4]), int(month[5:])
        if not (2020 <= year <= 2100 and 1 <= number <= 12):
            raise ProviderError("Month out of supported range")
        return await self._month_with_fallback(f"{year:04d}{number:02d}", thorough=thorough)
