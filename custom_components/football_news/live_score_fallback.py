"""Optional, rate-limited Live2Sport scoreboard fallback when ESPN is unavailable.

This feed is an independent *scoreboard*, not an ESPN match-detail service.
Only use verified match states/scores, retain separate event identities, and
share one request per date across all configured leagues in Home Assistant.
Public API: https://live2sport.com/sports-api.php (personal-use fair-use policy).
"""
from __future__ import annotations

import asyncio
import re
import unicodedata
from datetime import datetime, timezone
from time import monotonic
from zoneinfo import ZoneInfo

import aiohttp

from .const import LEAGUES

_API = "https://live2sport.com/api/v1/matches"
_LOCK = asyncio.Lock()
_CACHE: dict[tuple[int, str], tuple[float, dict | Exception]] = {}
_LAST_CALL = 0.0
_MIN_REQUEST_GAP = 5.1  # Provider requires at least 5s between requests.


class LiveFallbackError(Exception):
    """Independent scoreboard could not be verified."""


def _normalized(value: str) -> str:
    value = unicodedata.normalize("NFKD", str(value or "")).casefold()
    return re.sub(r"[^a-z0-9]+", " ", "".join(ch for ch in value if not unicodedata.combining(ch))).strip()


# Explicit, competition-specific aliases; never conflate Bundesliga 1 / 2,
# the men's/women's leagues or Champions League / Champions League qualifiers.
_ALIASES = {
    "eng.1": ("English Premier League", "Premier League"),
    "eng.2": ("English League Championship", "EFL Championship", "Championship"),
    "eng.3": ("English League One", "EFL League One"),
    "eng.4": ("English League Two", "EFL League Two"),
    "eng.fa": ("English FA Cup", "FA Cup"),
    "eng.league_cup": ("English League Cup", "EFL Cup", "Carabao Cup"),
    "esp.1": ("Spanish LaLiga", "La Liga", "LaLiga", "Spanish Primera Division"),
    "ger.1": ("German Bundesliga", "Bundesliga"),
    "ita.1": ("Italian Serie A", "Serie A"),
    "fra.1": ("French Ligue 1", "Ligue 1"),
    "ned.1": ("Dutch Eredivisie", "Eredivisie"),
    "por.1": ("Portuguese Primeira Liga", "Primeira Liga", "Liga Portugal"),
    "sco.1": ("Scottish Premiership",),
    "sco.2": ("Scottish Championship",),
    "uefa.champions": ("UEFA Champions League", "Champions League"),
    "uefa.europa": ("UEFA Europa League", "Europa League"),
    "uefa.europa.conf": ("UEFA Conference League", "Europa Conference League"),
    "uefa.nations": ("UEFA Nations League", "Nations League"),
    "usa.1": ("Major League Soccer", "MLS"),
    "mex.1": ("Mexican Liga MX", "Liga MX"),
    "bra.1": ("Brazilian Serie A", "Brasileirao"),
    "arg.1": ("Argentine Primera Division", "Liga Profesional Argentina"),
    "fifa.world": ("FIFA World Cup", "World Cup"),
}


def _match_competition(remote: str, league: str) -> bool:
    name = LEAGUES.get(league)
    if not name:  # Unknown league code: never silently substitute the wrong one.
        return False
    candidates = (*_ALIASES.get(league, ()), name)
    return _normalized(remote) in {_normalized(candidate) for candidate in candidates}


def _score_pair(value: object) -> tuple[int, int] | None:
    if not isinstance(value, str):
        return None
    result = re.fullmatch(r"\s*(\d{1,2})\s*[:\-]\s*(\d{1,2})\s*", value)
    return (int(result[1]), int(result[2])) if result else None


def _parse_match(row: dict, league: str, observed_at: str = "") -> dict | None:
    if not isinstance(row, dict) or str(row.get("sport", "soccer")).lower() != "soccer":
        return None
    if not _match_competition(row.get("league", ""), league):
        return None
    identifier = str(row.get("id") or "")
    if not re.fullmatch(r"\d{1,20}", identifier):
        return None
    home, away = row.get("home_team"), row.get("away_team")
    if not isinstance(home, str) or not isinstance(away, str) or not home.strip() or not away.strip():
        return None
    try:
        kickoff_dt = datetime.fromisoformat(str(row.get("kickoff_utc", "")).replace("Z", "+00:00"))
        if kickoff_dt.tzinfo is None:
            return None
        kickoff = kickoff_dt.astimezone(timezone.utc).isoformat()
    except (TypeError, ValueError):
        return None
    state = {"prematch": "pre", "live": "in", "finished": "post",
             "postponed": "pre"}.get(str(row.get("status", "")).lower())
    if not state:
        return None
    scores = row.get("score") if isinstance(row.get("score"), dict) else {}
    # The provider separates real scores from market odds and forecast models.
    pair = _score_pair(scores.get("live") if state == "in" else
                       scores.get("final") if state == "post" else None)
    if state == "in" and not pair:
        # Do not invent a live score; still allow a live match with unknown score.
        pair = None
    status = (scores.get("live_period") if state == "in" else
              "FT" if state == "post" else
              "Postponed" if row.get("status") == "postponed" else "Scheduled")
    return {"id": "live2sport-" + identifier, "league": league, "round": None,
            "name": f"{home.strip()} vs {away.strip()}",
            "kickoff": kickoff, "state": state,
            "status": str(status or "Live")[:80],
            "home": {"id": "", "name": home.strip()[:100], "short_name": home.strip()[:100],
                     "logo": "", "score": pair[0] if pair else None},
            "away": {"id": "", "name": away.strip()[:100], "short_name": away.strip()[:100],
                     "logo": "", "score": pair[1] if pair else None},
            "venue": str(row.get("venue") or "")[:120], "link": "",
            "source": "live2sport", "observed_at": observed_at}


async def _get_daily(session: aiohttp.ClientSession, date: str) -> dict:
    """Single-flight 60s cache shared by all HA leagues; bounded 5s pacing."""
    global _LAST_CALL
    key = (id(session), date)
    value = _CACHE.get(key)
    if value and monotonic() < value[0]:
        if isinstance(value[1], Exception):
            raise value[1]
        return value[1]
    async with _LOCK:
        value = _CACHE.get(key)
        if value and monotonic() < value[0]:
            if isinstance(value[1], Exception):
                raise value[1]
            return value[1]
        delay = _MIN_REQUEST_GAP - (monotonic() - _LAST_CALL)
        if delay > 0:
            await asyncio.sleep(delay)
        _LAST_CALL = monotonic()
        try:
            async with session.get(_API,
                                   params={"sport": "soccer", "date": date, "limit": 250},
                                   headers={"Accept": "application/json"},
                                   timeout=aiohttp.ClientTimeout(total=9)) as response:
                if response.status != 200:
                    raise LiveFallbackError(f"Live2Sport HTTP {response.status}")
                payload = await response.json(content_type=None)
            if not isinstance(payload, dict) or payload.get("ok") is not True or not isinstance(payload.get("matches"), list):
                raise LiveFallbackError("Live2Sport malformed matches response")
            meta = payload.get("meta") or {}
            if isinstance(meta, dict) and meta.get("generated_utc"):
                stamp = datetime.fromisoformat(str(meta["generated_utc"]).replace("Z", "+00:00"))
                if stamp.tzinfo is None or abs((datetime.now(timezone.utc) - stamp).total_seconds()) > 600:
                    raise LiveFallbackError("Live2Sport scoreboard is older than 10 minutes")
            _CACHE[key] = (monotonic() + 60, payload)
            if len(_CACHE) > 20:
                # Prevent a long-running HA process from accumulating days/sessions.
                expired = [item for item, (expiry, _) in _CACHE.items() if monotonic() > expiry]
                for item in expired:
                    _CACHE.pop(item, None)
                while len(_CACHE) > 20:
                    _CACHE.pop(next(iter(_CACHE)))
            return payload
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, TypeError) as exc:
            error = LiveFallbackError(f"Live2Sport network/JSON: {type(exc).__name__}")
            _CACHE[key] = (monotonic() + 60, error)
            raise error from exc
        except LiveFallbackError as exc:
            _CACHE[key] = (monotonic() + 60, exc)
            raise


async def read_live_scores(session: aiohttp.ClientSession, league: str) -> list[dict]:
    """Read one ET scoreboard day, matched by exact competition identity.

    The provider's date is in America/New_York; an event near UTC midnight
    is still on the same ET date, preventing duplicate adjacent-day requests.
    """
    if league not in LEAGUES:
        raise LiveFallbackError(f"Unsupported league mapping {league}")
    date = datetime.now(ZoneInfo("America/New_York")).date().isoformat()
    payload = await _get_daily(session, date)
    observed_at = str((payload.get("meta") or {}).get("generated_utc") or "")
    matches = [_parse_match(row, league, observed_at) for row in payload["matches"]]
    matches = [item for item in matches if item]
    meta = payload.get("meta") or {}
    if (isinstance(meta, dict) and meta.get("total_for_date", 0) > len(payload["matches"])
            and len(payload["matches"]) >= 250 and not matches):
        raise LiveFallbackError("Live2Sport global scoreboard truncated before this league")
    return matches
