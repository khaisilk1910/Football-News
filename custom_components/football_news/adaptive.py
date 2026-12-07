"""Pure scheduling decisions for ESPN soccer feeds.

The coordinator makes one decision per configured competition, independent of
how many dashboards are open. All timestamps are UTC and are supplied by ESPN.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import re
import unicodedata


@dataclass(frozen=True)
class RefreshPlan:
    mode: str
    seconds: int
    days: tuple[str, ...] = ()


def _kickoff(value: object) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed.astimezone(timezone.utc)
    except ValueError:
        return None


def refresh_plan(fixtures: list[dict], now: datetime | None = None,
                 live_seconds: int = 20) -> RefreshPlan:
    """Choose bounded polling and targeted scoreboard days.

    The fast path is used only for a live / imminent / recently finished match.
    Pre-match holds a fast watch after kickoff if ESPN hasn't switched to Live.
    Only relevant UTC dates are fetched, including a match spanning midnight.
    """
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    live_seconds = live_seconds if live_seconds in (15, 20, 30, 45, 60) else 20
    mode, interval = "idle", 300
    focus: set[str] = set()
    for match in fixtures:
        if not isinstance(match, dict):
            continue
        state = match.get("state")
        kickoff = _kickoff(match.get("kickoff"))
        minutes = (kickoff - now).total_seconds() / 60 if kickoff else None
        if state == "in" and (minutes is None or minutes >= -360):
            # A stuck upstream 'in' flag must not trigger rapid polling forever.
            mode, interval = "live", live_seconds
            # If ESPN omitted kickoff, search UTC today and yesterday. A game
            # crossing midnight can still be indexed under the prior day.
            if kickoff:
                focus.add(kickoff.strftime("%Y%m%d"))
            else:
                focus.update((now.strftime("%Y%m%d"),
                              (now - timedelta(days=1)).strftime("%Y%m%d")))
        elif state == "pre" and minutes is not None and -180 <= minutes <= 180:
            if minutes <= 10:
                candidate = ("kickoff", 30)
            elif minutes <= 60:
                candidate = ("warmup", 60)
            else:
                candidate = ("upcoming", 150)
            if mode != "live" and candidate[1] < interval:
                mode, interval = candidate
            if -180 <= minutes <= 65:
                focus.add(kickoff.strftime("%Y%m%d"))
        elif state == "post" and minutes is not None and -240 <= minutes <= 0:
            if mode not in ("live", "kickoff") and interval > 60:
                mode, interval = "settling", 60
            focus.add(kickoff.strftime("%Y%m%d"))
    # ESPN day queries can use a competition/local date, not UTC. For a match
    # at 00:00-05:59 UTC, also check the preceding day where ESPN may index it.
    for match in fixtures:
        if not isinstance(match, dict) or match.get("state") not in ("in", "pre", "post"):
            continue
        kickoff = _kickoff(match.get("kickoff"))
        if kickoff and kickoff.strftime("%Y%m%d") in focus and kickoff.hour < 6:
            focus.add((kickoff - timedelta(days=1)).strftime("%Y%m%d"))
    # At worst three match days per league per tick. Do not fan out over weeks.
    return RefreshPlan(mode, interval, tuple(sorted(focus)[:3]))


def _team_key(name: object) -> str:
    """Only use the key for same-league, same-day fixture reconciliation."""
    text = unicodedata.normalize("NFKD", str(name or "")).casefold()
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return " ".join(token for token in re.findall(r"[a-z0-9]+", text)
                    if token not in {"fc", "cf", "afc", "sc"})


def _same_match(first: dict, second: dict) -> bool:
    if first.get("league") != second.get("league"):
        return False
    a, b = _kickoff(first.get("kickoff")), _kickoff(second.get("kickoff"))
    if not a or not b or abs((a - b).total_seconds()) > 12 * 3600:
        return False
    home1, away1 = (first.get("home") or {}), (first.get("away") or {})
    home2, away2 = (second.get("home") or {}), (second.get("away") or {})
    keys = [_team_key(item.get("name")) for item in (home1, away1, home2, away2)]
    return all(keys) and keys[0] == keys[2] and keys[1] == keys[3]


def merge_fixtures(calendar: list[dict], day_updates: list[dict]) -> list[dict]:
    """Live updates override same-game calendar rows without duplicate IDs.

    ESPN and independent sources use different event IDs. Match them only when
    league, both team names AND kickoff time agree; otherwise show separately.
    Preserve known team crests from a calendar when the scoreboard has none.
    A calendar-only or older pre-match row must not downgrade a verified score.
    """
    merged = {str(item["id"]): item for item in calendar
              if isinstance(item, dict) and item.get("id")}
    for item in day_updates:
        if not isinstance(item, dict) or not item.get("id"):
            continue
        item = dict(item)
        if item.get("source") == "live2sport":
            for ident, old in list(merged.items()):
                if not _same_match(old, item):
                    continue
                if old.get("state") in ("post", "in") and item.get("state") == "pre":
                    item = None
                    break
                # Do not erase existing ESPN/FPL logos and known club IDs.
                for side in ("home", "away"):
                    new_team, old_team = dict(item.get(side) or {}), old.get(side) or {}
                    for field in ("logo", "id", "short_name"):
                        if not new_team.get(field) and old_team.get(field):
                            new_team[field] = old_team[field]
                    item[side] = new_team
                merged.pop(ident, None)
        if item is not None:
            merged[str(item["id"])] = item
    return sorted(merged.values(), key=lambda row: row.get("kickoff") or "")[:400]
