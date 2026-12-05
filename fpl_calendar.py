"""On-demand, read-only Premier League fixture fallback from a published FPL snapshot.

The original ESPN IDs, stats, event timeline and live data are NOT available from
this CSV. This module must never present its schedule as a live-score provider.
"""
from __future__ import annotations

import csv
import io
import logging
from datetime import datetime, timezone

import aiohttp

_LOGGER = logging.getLogger(__name__)
FPL_FIXTURES_URL = (
    "https://raw.githubusercontent.com/footydeano/fpl-data/main/data/current/fixtures.csv"
)
FPL_SOURCE = "fpl_mirror"
_MAX_BYTES = 150000

# Abbreviations in the published FPL snapshot. These are display labels, NOT
# ESPN team identifiers. The Home Assistant UI must not mix their IDs with ESPN.
_TEAM_NAMES = {
    "ARS": "Arsenal", "AVL": "Aston Villa", "BOU": "Bournemouth",
    "BRE": "Brentford", "BHA": "Brighton & Hove Albion",
    "CHE": "Chelsea", "COV": "Coventry City", "CRY": "Crystal Palace",
    "EVE": "Everton", "FUL": "Fulham", "HUL": "Hull City",
    "IPS": "Ipswich Town", "LEE": "Leeds United", "LIV": "Liverpool",
    "MCI": "Manchester City", "MUN": "Manchester United",
    "NEW": "Newcastle United", "NFO": "Nottingham Forest",
    "TOT": "Tottenham Hotspur", "SUN": "Sunderland",
}
_REQUIRED = {"id", "gw", "kickoff_utc", "home", "away", "finished", "home_score", "away_score"}


class FPLCalendarError(Exception):
    """Missing, invalid or unreachable independent calendar snapshot."""


def _parse_score(value: str) -> int | None:
    if not value:
        return None
    try:
        number = int(value)
        return number if 0 <= number <= 99 else None
    except (ValueError, TypeError):
        return None


def parse_fpl_fixtures(csv_text: str, *, month: str) -> list[dict]:
    """Validate CSV and return exactly the requested calendar month.

    Treat invalid rows as invalid, not as an empty month. Finished scores are
    represented as final; an upcoming match is never guessed to be Live based
    only on its start time.
    """
    if len(csv_text.encode("utf-8")) > _MAX_BYTES:
        raise FPLCalendarError("FPL calendar snapshot exceeds size limit")
    try:
        datetime.strptime(month, "%Y-%m")
    except ValueError as err:
        raise FPLCalendarError("Invalid FPL calendar month") from err
    reader = csv.DictReader(io.StringIO(csv_text))
    if not reader.fieldnames or not _REQUIRED.issubset(reader.fieldnames):
        raise FPLCalendarError("FPL calendar missing required columns")
    results = []
    seen_ids = set()
    row_count = 0
    valid_count = 0
    for row in reader:
        row_count += 1
        if row_count > 420:
            raise FPLCalendarError("FPL calendar has unexpected number of events")
        match_id = (row.get("id") or "").strip()
        home = (row.get("home") or "").strip()
        away = (row.get("away") or "").strip()
        timestamp = (row.get("kickoff_utc") or "").strip()
        if not match_id.isdigit() or home not in _TEAM_NAMES or away not in _TEAM_NAMES or home == away:
            continue
        try:
            kickoff = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        except ValueError:
            continue
        if kickoff.tzinfo is None:
            continue
        kickoff = kickoff.astimezone(timezone.utc)
        valid_count += 1
        if kickoff.strftime("%Y-%m") != month:
            continue
        if match_id in seen_ids:
            raise FPLCalendarError("Duplicate FPL fixture id")
        seen_ids.add(match_id)
        completed = (row.get("finished") or "").strip().lower() == "true"
        home_score = _parse_score((row.get("home_score") or "").strip()) if completed else None
        away_score = _parse_score((row.get("away_score") or "").strip()) if completed else None
        try:
            round_number = int((row.get("gw") or "").strip())
        except ValueError:
            round_number = None
        if round_number is not None and not 1 <= round_number <= 38:
            round_number = None
        results.append({
            "id": "fpl-" + match_id,
            "league": "eng.1",
            "source": FPL_SOURCE,
            "round": round_number,
            "name": f"{_TEAM_NAMES[home]} vs {_TEAM_NAMES[away]}",
            "kickoff": kickoff.isoformat(),
            "state": "post" if completed and home_score is not None and away_score is not None else "pre",
            "status": "FT (FPL snapshot)" if completed and home_score is not None and away_score is not None else "Scheduled (FPL snapshot)",
            "home": {"id": "fpl-" + home, "name": _TEAM_NAMES[home],
                     "short_name": home, "logo": "", "score": home_score},
            "away": {"id": "fpl-" + away, "name": _TEAM_NAMES[away],
                     "short_name": away, "logo": "", "score": away_score},
            "venue": "", "link": "",
        })
    if valid_count < 100:
        # An incomplete season dump cannot be used to assert a full month.
        raise FPLCalendarError(f"FPL fixture snapshot incomplete ({valid_count} valid entries)")
    return sorted(results, key=lambda game: game["kickoff"])


async def read_fpl_month(session: aiohttp.ClientSession, month: str) -> list[dict]:
    """Request the exact published HTTPS CSV, with bounded time and payload."""
    try:
        async with session.get(FPL_FIXTURES_URL, timeout=aiohttp.ClientTimeout(total=10),
                               allow_redirects=False) as response:
            if response.status != 200:
                raise FPLCalendarError(f"FPL mirror returned HTTP {response.status}")
            if response.content_length is not None and response.content_length > _MAX_BYTES:
                raise FPLCalendarError("FPL mirror response too large")
            payload = await response.read()
            if len(payload) > _MAX_BYTES:
                raise FPLCalendarError("FPL mirror response exceeds size limit")
            text = payload.decode("utf-8-sig")
    except (aiohttp.ClientError, TimeoutError, UnicodeError) as err:
        raise FPLCalendarError(f"FPL mirror network: {type(err).__name__}") from err
    return parse_fpl_fixtures(text, month=month)
