"""Lazy, server-side Home Assistant Store cache for explicitly viewed calendar months.

The cache belongs to Home Assistant, never to a browser or to global RAM. It
is accessed only by the month WebSocket handler, not during HA startup.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)


def _key(entry_id: str, month: str) -> str:
    return f"{DOMAIN}_calendar_{entry_id}_{month.replace('-', '')}"


def _valid(document: object, league: str, month: str) -> list[dict]:
    if (not isinstance(document, dict) or document.get('league') != league or
            document.get('month') != month or document.get('schema') != 1):
        return []
    fixtures = document.get('fixtures')
    if not isinstance(fixtures, list) or len(fixtures) > 400:
        return []
    return [{**item, "state": "unknown", "status": "Cached — awaiting live update"}
            if item.get('state') == 'in' else dict(item)
            for item in fixtures
            if isinstance(item, dict) and isinstance(item.get('id'), str)
            and isinstance(item.get('kickoff'), str) and item['kickoff'].startswith(month)
            and item.get('league') == league]


async def read_month(hass, entry_id: str, league: str, month: str) -> list[dict]:
    try:
        document = await Store(hass, 1, _key(entry_id, month)).async_load()
        return _valid(document, league, month)
    except Exception as err:
        _LOGGER.warning("Football News monthly HA Store read failed league=%s month=%s cause=%s",
                        league, month, type(err).__name__)
        return []


async def save_month(hass, entry_id: str, league: str, month: str,
                     fixtures: list[dict]) -> None:
    rows = _valid({'schema': 1, 'league': league, 'month': month,
                   'fixtures': fixtures}, league, month)
    if not rows:
        return
    key = _key(entry_id, month)
    # Two simultaneously open browsers may request the same month. Serialize
    # writes by HA Store key; don't ever serialize upstream HTTP on this lock.
    locks = hass.data.setdefault(DOMAIN, {}).setdefault('month_store_write_locks', {})
    async with locks.setdefault(key, asyncio.Lock()):
        try:
            await Store(hass, 1, key).async_save({
                'schema': 1, 'league': league, 'month': month,
                'saved_at': datetime.now(timezone.utc).isoformat(),
                'fixtures': rows[:400],
            })
        except Exception as err:
            _LOGGER.warning("Football News monthly HA Store write failed league=%s month=%s cause=%s",
                            league, month, type(err).__name__)
