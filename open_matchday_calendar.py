"""Lazy independent monthly fixtures for supported leagues (NOT a Live feed).

The public open-matchday CSV catalog is refreshed daily, has incomplete cup
coverage and uses a fixed UTC+1 kickoff convention (even in summer). Each
request is for an explicit selected month, never at HA startup. New league
entries can resolve automatically by their unambiguous display names in the
remote index; ambiguous names are not guessed.

Noncommercial informational use; attribution: https://github.com/oladeeayo/open-matchday
"""
from __future__ import annotations

import asyncio
import csv
from datetime import datetime, timedelta, timezone
import hashlib
import io
import logging
import re
from time import monotonic
import unicodedata

import aiohttp
from .const import LEAGUES

_LOGGER = logging.getLogger(__name__)
SOURCE = 'open_matchday'
ROOT = 'https://raw.githubusercontent.com/oladeeayo/open-matchday/master'
INDEX = ROOT + '/LEAGUE_INDEX.md'
MAX_INDEX_BYTES = 50000
MAX_CSV_BYTES = 340000
# Explicit league codes take priority: names such as "Premier League" and
# "Bundesliga" are not unique across the world.
FOLDERS = {
    'eng.1':'ENG_1_premier-league', 'eng.2':'ENG_2_championship',
    'eng.3':'ENG_3_league-one', 'eng.4':'ENG_4_league-two',
    'eng.fa':'ENG_CUP_fa-cup', 'eng.league_cup':'ENG_CUP_efl-cup',
    'esp.1':'ESP_1_la-liga', 'ger.1':'GER_1_bundesliga',
    'ita.1':'ITA_1_serie-a', 'fra.1':'FRA_1_ligue-1',
    'ned.1':'NED_1_eredivisie', 'por.1':'POR_1_primeira-liga',
    'sco.1':'SCO_1_premiership', 'sco.2':'SCO_2_championship',
    'usa.1':'USA_1_mls', 'wal.1':'WAL_1_cymru-premier',
    'mex.1':'MEX_1_liga-mx', 'bra.1':'BRA_1_serie-a',
    'arg.1':'ARG_1_liga-profesional',
    'uefa.champions':'UEFA_1_champions-league',
    'uefa.europa':'UEFA_1_europa-league',
    'uefa.europa.conf':'UEFA_1_conference-league',
}
# ESPN "irl.1" has no unambiguous counterpart in this 2026/27 index.
_COUNTRY = {
    'eng':'England','esp':'Spain','ger':'Germany','ita':'Italy',
    'fra':'France','ned':'Netherlands','por':'Portugal','sco':'Scotland',
    'usa':'United States','irl':'Ireland','wal':'Wales','mex':'Mexico',
    'bra':'Brazil','arg':'Argentina','uefa':'UEFA','fifa':'International',
    'aus':'Australia','jpn':'Japan','chn':'China','sau':'Saudi Arabia',
}
_CATALOG_CACHE: tuple[float, list[tuple[str,str,str]]] | None = None
_CATALOG_LOCK: asyncio.Lock | None = None


class OpenMatchdayError(Exception):
    """An independent calendar source could not be used safely."""


def _key(text: str) -> str:
    text = unicodedata.normalize('NFKD', text).casefold()
    return ''.join(ch for ch in text if ch.isascii() and ch.isalnum())


def parse_catalog(text: str) -> list[tuple[str, str, str]]:
    catalog = []
    for line in text.splitlines():
        if not line.startswith('| `'):
            continue
        parts = [part.strip().strip('`') for part in line.strip().strip('|').split('|')]
        if len(parts) < 3:
            continue
        folder, name, country = parts[:3]
        if not re.fullmatch(r'[A-Z]{2,5}_(?:[A-Z0-9]+)_[a-z0-9-]{2,65}', folder):
            continue
        if not name or not country or len(name) > 120:
            continue
        catalog.append((folder, name, country))
    if not catalog:
        raise OpenMatchdayError('independent calendar registry is empty or invalid')
    return catalog


def resolve_folder(league: str, catalog: list[tuple[str,str,str]]) -> str:
    if league in FOLDERS:
        return FOLDERS[league]
    # A later release may add an ESPN league without changing this adapter.
    # Read the remote registry by *unambiguous name and country*. Do NOT pick
    # arbitrary first matches when multiple countries share the same title.
    display = LEAGUES.get(league, '')
    if not display:
        raise OpenMatchdayError(f'league not registered: {league}')
    country = _COUNTRY.get(league.split('.')[0], '')
    tier = league.rsplit('.', 1)[-1]
    matched = [(folder, name, origin) for folder,name,origin in catalog
               if _key(name) == _key(display) and
               (not country or _key(origin) == _key(country)) and
               (not tier.isdigit() or folder.split('_', 2)[1] == tier)]
    if len(matched) != 1:
        raise OpenMatchdayError(f'unsupported or ambiguous competition: {league} ({display})')
    return matched[0][0]


async def _text(session: aiohttp.ClientSession, url: str, max_bytes: int) -> str:
    if not url.startswith(ROOT + '/'):
        raise OpenMatchdayError('calendar URL not allowed')
    try:
        async with session.get(url, timeout=aiohttp.ClientTimeout(total=10),
                               allow_redirects=False, headers={'Accept': 'text/plain'}) as response:
            if response.status != 200:
                raise OpenMatchdayError(f'HTTP {response.status} at independent calendar')
            if response.content_length and response.content_length > max_bytes:
                raise OpenMatchdayError('independent calendar response too large')
            # Bound streaming even when Content-Length is absent.
            data = await response.content.read(max_bytes + 1)
            if len(data) > max_bytes:
                raise OpenMatchdayError('independent calendar payload exceeds limit')
            return data.decode('utf-8-sig')
    except (aiohttp.ClientError, TimeoutError, UnicodeError) as err:
        raise OpenMatchdayError(f'independent calendar request: {type(err).__name__}') from err


async def _catalog(session) -> list[tuple[str, str, str]]:
    global _CATALOG_CACHE, _CATALOG_LOCK
    if _CATALOG_CACHE and monotonic() - _CATALOG_CACHE[0] < 21600:
        return _CATALOG_CACHE[1]
    if _CATALOG_LOCK is None:
        _CATALOG_LOCK = asyncio.Lock()
    async with _CATALOG_LOCK:
        if _CATALOG_CACHE and monotonic() - _CATALOG_CACHE[0] < 21600:
            return _CATALOG_CACHE[1]
        registry = parse_catalog(await _text(session, INDEX, MAX_INDEX_BYTES))
        _CATALOG_CACHE = (monotonic(), registry)
        return registry


def _season(month: str, league: str) -> str:
    year, mm = int(month[:4]), int(month[5:])
    calendar_year = league in {'usa.1','bra.1','arg.1','mex.1','irl.1'}
    start = year if calendar_year or mm >= 7 else year - 1
    return f'{start % 100:02d}{(start + 1) % 100:02d}'


def _int_or_none(value: str) -> int | None:
    if value is None or not str(value).strip():
        return None
    try:
        v = int(value)
    except (ValueError, TypeError):
        return None
    return v if 0 <= v <= 99 else None


def parse_csv(csv_text: str, *, league: str, month: str, finished: bool = False) -> list[dict]:
    """Parse only a requested month, never silently create missing kickoff times.

    Source times are fixed UTC+1, NOT timezone-aware local times. We preserve
    the true declared convention and explicitly label the resulting schedule
    as approximate when a seasonal offset would normally apply.
    """
    try:
        datetime.strptime(month, '%Y-%m')
        if len(month) != 7:
            raise ValueError()
    except ValueError as err:
        raise OpenMatchdayError('invalid calendar month') from err
    if len(csv_text.encode('utf-8')) > MAX_CSV_BYTES:
        raise OpenMatchdayError('independent calendar payload too large')
    reader = csv.DictReader(io.StringIO(csv_text))
    required = {'gw','date','time','home','away'}
    if not reader.fieldnames or not required.issubset(reader.fieldnames):
        raise OpenMatchdayError('independent calendar missing CSV columns')
    if finished and not {'ft_home','ft_away'}.issubset(reader.fieldnames):
        raise OpenMatchdayError('independent results missing scores')
    found = {}
    valid = 0
    for idx,row in enumerate(reader):
        if idx >= 3500:
            raise OpenMatchdayError('independent calendar has too many events')
        date_text, t = (row.get('date') or '').strip(), (row.get('time') or '').strip()
        home, away = (row.get('home') or '').strip(), (row.get('away') or '').strip()
        if not (home and away and _key(home) != _key(away) and
                len(home) < 120 and len(away) < 120):
            continue
        if not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', date_text):
            continue
        if not re.fullmatch(r'[0-9]{2}:[0-9]{2}', t):
            # Unknown kickoff is not displayed as an invented precise time.
            continue
        try:
            kickoff = datetime.strptime(date_text + ' ' + t, '%Y-%m-%d %H:%M')
        except ValueError:
            continue
        valid += 1
        if date_text[:7] != month:
            continue
        home_score = _int_or_none(row.get('ft_home')) if finished else None
        away_score = _int_or_none(row.get('ft_away')) if finished else None
        done = bool(finished and home_score is not None and away_score is not None)
        # Fixed CET-1 (UTC+1) per the dataset's data dictionary; DO NOT use
        # Europe's actual summer DST which the source explicitly omits.
        kickoff = (kickoff - timedelta(hours=1)).replace(tzinfo=timezone.utc)
        match_key = '|'.join([league,date_text,_key(home),_key(away)])
        suffix = hashlib.sha256(match_key.encode('utf-8')).hexdigest()[:20]
        round_no = _int_or_none(row.get('gw'))
        identity = f'omd-{suffix}'
        found[identity] = {
            'id': identity, 'league': league, 'source': SOURCE,
            'round': round_no if round_no and round_no <= 100 else None,
            'name': f'{home} vs {away}', 'kickoff': kickoff.isoformat(),
            'state': 'post' if done else 'pre',
            'status': 'Final (daily snapshot)' if done else 'Scheduled (daily snapshot; time may be approximate)',
            'home': {'id': f'omd-{_key(home)[:45]}', 'name': home,
                     'short_name': home, 'logo': '', 'score': home_score if done else None},
            'away': {'id': f'omd-{_key(away)[:45]}', 'name': away,
                     'short_name': away, 'logo': '', 'score': away_score if done else None},
            'venue': '', 'link': '',
        }
    if not valid:
        raise OpenMatchdayError('independent calendar has no parseable matches')
    return sorted(found.values(), key=lambda item: item['kickoff'])


async def read_open_matchday_month(session: aiohttp.ClientSession, league: str, month: str) -> list[dict]:
    if not re.fullmatch(r'[0-9]{4}-(0[1-9]|1[0-2])', month):
        raise OpenMatchdayError('invalid month')
    folder = FOLDERS.get(league)
    if not folder:
        folder = resolve_folder(league, await _catalog(session))
    if not re.fullmatch(r'[A-Z]{2,5}_[A-Z0-9]+_[a-z0-9-]{2,65}', folder):
        raise OpenMatchdayError('unsafe competition folder')
    season = _season(month, league)
    async def read_kind(kind):
        url = f'{ROOT}/data/{folder}/{kind}_{season}.csv'
        try:
            raw = await _text(session, url, MAX_CSV_BYTES)
            return parse_csv(raw, league=league, month=month,
                             finished=(kind == 'results'))
        except OpenMatchdayError as err:
            return err

    # Fetch both snapshots concurrently, bounded by HA's WS calendar
    # semaphore. This prevents the 18s "all leagues" budget from spending
    # 10s on fixtures PLUS 10s on results within each competition.
    read = await asyncio.gather(read_kind('fixtures'), read_kind('results'))
    failures = [str(item) for item in read if isinstance(item, OpenMatchdayError)]
    parts = [item for item in read if isinstance(item, list)]
    if len(failures) == 2:
        raise OpenMatchdayError('; '.join(failures)[:240])
    # Results override the equivalent upcoming fixture, using a stable key.
    merged = {game['id']: game for batch in parts for game in batch}
    return sorted(merged.values(), key=lambda item: item['kickoff'])
