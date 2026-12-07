"""On-demand, league-scoped club crest discovery with a shared HA Store index.

This does not run at HA startup.  Never derive logo URLs from team names or
synthetic fixture IDs.  Source URLs are validated, names are matched exactly
(after conservative normalization), and ambiguous matches are discarded.
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import logging
import re
from time import monotonic
import unicodedata
from urllib.parse import urlsplit

import aiohttp
from homeassistant.helpers.storage import Store

from .const import DOMAIN, LEAGUES
from .models import normalize_teams

_LOGGER = logging.getLogger(__name__)
_MANIFEST = 'https://raw.githubusercontent.com/frertommy/team-logos/main/manifest.json'
_ESPN_TEAMS = 'https://site.web.api.espn.com/apis/site/v2/sports/soccer/{}/teams'
_SPORTSDB = 'https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php'
_GITHUB_CONTENTS = 'https://api.github.com/repos/JoseArroyave/football-logos/contents/logos/{}'
_GITHUB_TREE = 'https://api.github.com/repos/JoseArroyave/football-logos/git/trees/main'
_MANIFEST_CACHE: tuple[float, dict | None] | None = None
_MANIFEST_LOCK: asyncio.Lock | None = None
_TREE_CACHE: tuple[float, dict | None] | None = None
_TREE_LOCK: asyncio.Lock | None = None
_STORE_VERSION = 1
# Independent SVG crest library (4,700+ clubs). Only request one verified
# country folder per visible league, never crawl all GitHub directories.
_COUNTRY_DIRS = {
    'eng':'england', 'esp':'spain', 'ger':'germany', 'ita':'italy',
    'fra':'france', 'ned':'netherlands', 'por':'portugal',
    'sco':'scotland', 'irl':'ireland', 'wal':'wales',
    'usa':'united-states', 'mex':'mexico', 'bra':'brazil',
    'arg':'argentina', 'bel':'belgium', 'tur':'turkey',
    'den':'denmark', 'nor':'norway', 'swe':'sweden',
    'aut':'austria', 'sui':'switzerland', 'pol':'poland',
    'cze':'czech-republic', 'gre':'greece', 'jpn':'japan',
    'kor':'south-korea', 'chn':'china', 'aus':'australia',
    'uru':'uruguay', 'col':'colombia', 'chi':'chile',
}

# Distinguish competitions with similar names, e.g. Bundesliga and Bundesliga 2.
_MANIFEST_GROUPS = {
    'eng.1': 'Premier League', 'esp.1': 'La Liga',
    'ger.1': 'Bundesliga', 'ita.1': 'Serie A',
    'fra.1': 'Ligue 1', 'por.1': 'Liga Portugal',
}
# TheSportsDB's V1 team-list free tier is capped at ten per query. It is a
# supplementary source, NOT a guarantee of complete club coverage.
_DB_LEAGUES = {
    'eng.1':'English Premier League', 'esp.1':'Spanish La Liga',
    'ger.1':'German Bundesliga', 'ita.1':'Italian Serie A',
    'fra.1':'French Ligue 1', 'por.1':'Portuguese Primeira Liga',
    'uefa.champions':'UEFA Champions League',
}
_ALIASES = {
    'man utd':'manchester united', 'man united':'manchester united',
    'man city':'manchester city', 'nottm forest':'nottingham forest',
    'spurs':'tottenham hotspur', 'inter milan':'internazionale',
    'inter':'internazionale', 'bayern munchen':'bayern munich',
    'b dortmund':'borussia dortmund', 'paris':'paris saint germain',
    'psg':'paris saint germain', 'atleti':'atletico madrid',
    'atletico de madrid':'atletico madrid', 'barca':'barcelona',
    'fc barcelona':'barcelona', 'bodo glimt':'bodo glimt',
    'losc lille':'lille', 'rc lens':'lens', 'rc strasbourg alsace':'strasbourg',
    'rc strasbourg':'strasbourg', 'estac troyes':'troyes',
    'angers sco':'angers', 'as monaco':'monaco', 'fc lorient':'lorient',
    'cheltenham town':'cheltenham', 'barrow afc':'barrow',
    'havre athletic club':'le havre', 'le havre ac':'le havre',
    'viking fk':'viking', 'ajax amsterdam':'ajax',
    # Verified short-name variants from international/cup and lower-division feeds.
    'as roma':'roma', 'roma':'roma',
    'sporting clube de portugal':'sporting cp', 'sporting lisbon':'sporting cp',
    'wimborne town':'wimborne', 'wimborne':'wimborne',
    'brighton and hove albion':'brighton hove albion',
}


def name_key(name: object) -> str:
    if not isinstance(name, str):
        return ''
    value = unicodedata.normalize('NFKD', name).casefold()
    value = ''.join(ch for ch in value if not unicodedata.combining(ch))
    value = value.replace('&', ' and ')
    value = re.sub(r'[^a-z0-9]+', ' ', value).strip()
    value = re.sub(r'^(?:afc|fc|sc|ac|cf)\s+', '', value)
    value = re.sub(r'\s+(?:afc|fc|sc|ac|cf|fk)$', '', value)
    return _ALIASES.get(value, value)[:110]


def safe_logo_url(raw: object) -> str:
    if not isinstance(raw, str) or len(raw) > 900:
        return ''
    try:
        parts = urlsplit(raw)
        host, path = (parts.hostname or '').lower(), parts.path
        if parts.scheme != 'https' or parts.username or parts.password or parts.port or parts.fragment or parts.query:
            return ''
        if host == 'espncdn.com' or host.endswith('.espncdn.com'):
            if re.fullmatch(r'/i/teamlogos/soccer/(?:500|500-dark|600|500w|500h)/[0-9]{1,12}\.png', path):
                return raw
        if host == 'raw.githubusercontent.com':
            if path.startswith('/frertommy/team-logos/main/MSI2026/') and path.endswith('_small_square.png'):
                return raw
            from urllib.parse import unquote
            decoded=unquote(path)
            if re.fullmatch(r'/JoseArroyave/football-logos/(?:main|refs/heads/main)/logos/[a-z-]{2,30}/[^/]{1,130}\.svg', decoded):
                if '..' not in decoded and '\\' not in decoded:
                    return raw
        if host in {'www.thesportsdb.com', 'thesportsdb.com', 'r2.thesportsdb.com'}:
            if re.fullmatch(r'/images/media/team/(?:badge|logo)/[a-zA-Z0-9_-]{5,120}\.(?:png|jpg|webp)', path):
                return raw
    except ValueError:
        pass
    return ''


def _offer(index: dict[str, set[str]], name: object, url: object) -> None:
    key, validated = name_key(name), safe_logo_url(url)
    if key and validated:
        index.setdefault(key, set()).add(validated)


def _flatten(index: dict[str, set[str]]) -> dict[str, str]:
    # Ambiguous identities must not return an arbitrary team's badge.
    return {key: next(iter(urls)) for key, urls in index.items() if len(urls) == 1}


def from_manifest(payload: object, league: str, requested: set[str]) -> dict[str, str]:
    if not isinstance(payload, dict) or not isinstance(payload.get('teams'), list):
        return {}
    group = _MANIFEST_GROUPS.get(league)
    by_key: dict[str, set[str]] = {}
    # UEFA cups may include clubs from multiple domestic leagues. For a
    # newly configured league, use a globally *unique exact* team name only;
    # never infer a competition by a similar/partial name.
    for row in payload['teams'][:400]:
        if not isinstance(row, dict) or row.get('competition') != 'MSI2026':
            continue
        if group and row.get('group') != group:
            continue
        paths = row.get('files') or []
        if not isinstance(paths, list):
            continue
        path = next((p for p in paths if isinstance(p, str) and p.endswith('_small_square.png')
                     and p.startswith('MSI2026/') and '..' not in p and '\\' not in p), '')
        if not path:
            continue
        # Encode spaces/diacritics safely for the GitHub raw-content host.
        from urllib.parse import quote
        url = 'https://raw.githubusercontent.com/frertommy/team-logos/main/' + quote(path, safe='/')
        for name in (row.get('team'), row.get('matched_as')):
            if name_key(name) in requested:
                _offer(by_key, name, url)
    return _flatten(by_key)



def from_github_contents(payload: object, league: str, requested: set[str]) -> dict[str, str]:
    """Use only filenames returned by the repository country-directory API.

    A similar-looking team in another country is never an acceptable match.
    For a new league, the league code's known country prefix is enough: no
    manually maintained list of league names or club IDs is required.
    """
    country = _COUNTRY_DIRS.get(league.split('.')[0])
    if not country or not isinstance(payload, list):
        return {}
    from urllib.parse import quote
    discovered: dict[str, set[str]] = {}
    for row in payload[:1000]:
        if not isinstance(row, dict) or row.get('type') != 'file':
            continue
        filename = row.get('name', '')
        if not isinstance(filename, str) or not filename.lower().endswith('.svg') or len(filename)>110:
            continue
        if '/' in filename or '\\' in filename or '..' in filename or filename.startswith('.'):
            continue
        url = ('https://raw.githubusercontent.com/JoseArroyave/football-logos/'
               'refs/heads/main/logos/' + country + '/' + quote(filename))
        key = name_key(filename[:-4])
        if key in requested:
            _offer(discovered, filename[:-4], url)
    return _flatten(discovered)


def from_github_tree(payload: object, league: str, requested: set[str]) -> dict[str, str]:
    """Find globally *unique* exact crests for cross-border UEFA/FIFA cups.

    The public Git tree returns folder provenance for every file. Reject a
    truncated tree rather than guessing whether a club name is unique.
    A domestic league continues using its country directory, never this index.
    """
    if league.split('.')[0] in _COUNTRY_DIRS or not isinstance(payload, dict) or payload.get('truncated') is not False:
        return {}
    rows = payload.get('tree')
    if not isinstance(rows, list) or len(rows) > 16000:
        return {}
    from urllib.parse import quote
    discovered: dict[str, set[str]] = {}
    for row in rows:
        if not isinstance(row, dict) or row.get('type') != 'blob':
            continue
        path = row.get('path')
        if not isinstance(path, str) or not re.fullmatch(r'logos/[a-z-]{2,30}/[^/]{1,110}\.svg', path):
            continue
        filename = path.rsplit('/', 1)[-1]
        if filename.startswith('.') or '..' in filename or '\\' in filename:
            continue
        team = filename[:-4]
        key = name_key(team)
        if key in requested:
            url = 'https://raw.githubusercontent.com/JoseArroyave/football-logos/refs/heads/main/' + quote(path, safe='/')
            _offer(discovered, team, url)
    return _flatten(discovered)


def from_espn(payload: object) -> dict[str, str]:
    result: dict[str, set[str]] = {}
    for team in normalize_teams(payload if isinstance(payload, dict) else {}):
        _offer(result, team.get('name'), team.get('logo'))
        _offer(result, team.get('short_name'), team.get('logo'))
    return _flatten(result)


def from_sportsdb(payload: object, league: str, requested: set[str]) -> dict[str, str]:
    if not isinstance(payload, dict) or not isinstance(payload.get('teams'), list):
        return {}
    result: dict[str, set[str]] = {}
    for row in payload['teams'][:20]:
        if not isinstance(row, dict) or row.get('strSport') not in ('Soccer', 'Football'):
            continue
        _offer(result, row.get('strTeam'), row.get('strBadge'))
        _offer(result, row.get('strTeamShort'), row.get('strBadge'))
        _offer(result, row.get('strAlternate'), row.get('strBadge'))
    return {k: v for k, v in _flatten(result).items() if k in requested}


async def _json(session, url: str, params: dict | None = None, limit: int = 320000):
    # Fixed HTTPS URLs only; redirects forbidden, small strict response cap.
    async with session.get(url, params=params, allow_redirects=False,
                           headers={'Accept': 'application/json'},
                           timeout=aiohttp.ClientTimeout(total=5.5)) as response:
        if response.status != 200:
            raise RuntimeError(f'HTTP {response.status}')
        if response.content_length and response.content_length > limit:
            raise RuntimeError('oversized response')
        body = await response.content.read(limit+1)
        if len(body) > limit:
            raise RuntimeError('oversized response')
    import json
    return json.loads(body)


async def _manifest(session):
    global _MANIFEST_CACHE, _MANIFEST_LOCK
    if _MANIFEST_CACHE and monotonic() < _MANIFEST_CACHE[0]:
        return _MANIFEST_CACHE[1]
    if _MANIFEST_LOCK is None:
        _MANIFEST_LOCK = asyncio.Lock()
    async with _MANIFEST_LOCK:
        if _MANIFEST_CACHE and monotonic() < _MANIFEST_CACHE[0]:
            return _MANIFEST_CACHE[1]
        try:
            payload = await _json(session, _MANIFEST)
            if not isinstance(payload, dict) or not isinstance(payload.get('teams'), list):
                raise ValueError('invalid manifest')
            _MANIFEST_CACHE = (monotonic()+86400, payload)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, RuntimeError) as err:
            _LOGGER.info('Football News logo catalog unavailable source=github reason=%s', type(err).__name__)
            _MANIFEST_CACHE = (monotonic()+1800, None)
        return _MANIFEST_CACHE[1]


async def _global_tree(session):
    """One bounded GitHub tree request for cross-country cups, cached for 24h."""
    global _TREE_CACHE, _TREE_LOCK
    if _TREE_CACHE and monotonic() < _TREE_CACHE[0]:
        return _TREE_CACHE[1]
    if _TREE_LOCK is None:
        _TREE_LOCK = asyncio.Lock()
    async with _TREE_LOCK:
        if _TREE_CACHE and monotonic() < _TREE_CACHE[0]:
            return _TREE_CACHE[1]
        try:
            payload = await _json(session, _GITHUB_TREE, {'recursive':'1'}, limit=2400000)
            if not isinstance(payload, dict) or payload.get('truncated') is not False:
                raise ValueError('incomplete Git tree')
            _TREE_CACHE = (monotonic()+86400, payload)
        except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, RuntimeError) as err:
            _LOGGER.info('Football News global crest catalog unavailable cause=%s', type(err).__name__)
            _TREE_CACHE = (monotonic()+1800, None)
        return _TREE_CACHE[1]


def _storage_key(entry_id: str, league: str = '') -> str:
    # Separate physical records even if a future configuration supports more
    # than one league in a config entry. Older one-league records are migrated.
    base = f'{DOMAIN}_team_logos_{entry_id}'
    return base + '_' + re.sub(r'[^a-z0-9_.-]', '_', league.lower()) if league else base


def _normal_names(names: list[str]) -> set[str]:
    return {name_key(name) for name in names[:250] if isinstance(name, str) and len(name) <= 100 and name_key(name)}


async def resolve_team_logos(hass, entry_id: str, league: str, names: list[str],
                             session, known: list[dict] | None = None) -> dict:
    """Serve HA Store first, lazily refresh once per six hours per league.

    Concurrent devices share one lock and one stored mapping. Existing badges
    are never discarded after a provider error; unknown teams remain neutral.
    """
    nameset = _normal_names(names)
    key = _storage_key(entry_id, league)
    locks = hass.data.setdefault(DOMAIN, {}).setdefault('team_logo_locks', {})
    async with locks.setdefault(key, asyncio.Lock()):
        store = Store(hass, _STORE_VERSION, key)
        try:
            doc = await store.async_load()
        except Exception as err:
            _LOGGER.warning('Football News logo HA Store read error league=%s type=%s',league,type(err).__name__)
            doc = None
        if doc is None:
            # Previous versions kept one HA Store record per config entry.
            # Only migrate if that record explicitly identifies this league.
            try:
                old = await Store(hass, _STORE_VERSION, _storage_key(entry_id)).async_load()
                if isinstance(old, dict) and old.get('schema') == 1 and old.get('league') == league:
                    doc = old
            except Exception as err:
                _LOGGER.info('Football News legacy crest store unreadable league=%s cause=%s', league, type(err).__name__)
        valid = isinstance(doc, dict) and doc.get('schema') == 1 and doc.get('league') == league
        saved = doc.get('logos', {}) if valid and isinstance(doc.get('logos'), dict) else {}
        saved_index: dict[str, set[str]] = {}
        for k,v in saved.items():
            if isinstance(k,str) and len(k) <= 110:
                # A new alias table must not silently drop legacy stored logos.
                # Competing URLs for the same canonical name stay unresolved.
                _offer(saved_index, k, v)
        logos = _flatten(saved_index)
        # Coordinator's existing verified badges are a valuable offline source.
        known_index: dict[str,set[str]] = {}
        for row in (known or [])[:450]:
            if isinstance(row, dict):
                _offer(known_index, row.get('name'), row.get('logo'))
                _offer(known_index, row.get('short_name'), row.get('logo'))
        for alias, logo in _flatten(known_index).items():
            logos.setdefault(alias, logo)
        checked = float(doc.get('checked', 0)) if valid else 0
        tried_raw = doc.get('tried', {}) if valid else {}
        tried = ({k:float(v) for k,v in tried_raw.items()
                  if isinstance(k,str) and k == name_key(k) and isinstance(v,(int,float)) and 0 < v < 1e12}
                 if isinstance(tried_raw,dict) else {})
        now = datetime.now(timezone.utc).timestamp()
        # The six-hour cooldown applies to individual *missing teams*, not the
        # whole league. Newly seen clubs must be eligible immediately.
        remaining = {n for n in nameset - set(logos) if now - tried.get(n,0) > 21600}
        should_fetch = bool(remaining)
        sources = []
        if should_fetch:
            attempted = set(remaining)
            # Independent public catalog first: ESPN API is often HTTP 403.
            manifest = await _manifest(session)
            if manifest:
                found = from_manifest(manifest, league, remaining)
                logos.update({k:v for k,v in found.items() if k in remaining})
                if found: sources.append('github_manifest')
            remaining = attempted - set(logos)
            country=_COUNTRY_DIRS.get(league.split('.')[0])
            if remaining and country:
                try:
                    data = await _json(session, _GITHUB_CONTENTS.format(country), limit=650000)
                    found = from_github_contents(data, league, remaining)
                    logos.update({k:v for k,v in found.items() if k in remaining})
                    if found: sources.append('github_country_logos')
                except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, RuntimeError) as err:
                    _LOGGER.info('Football News logo lookup GitHub country=%s cause=%s', country, type(err).__name__)
            # UEFA/FIFA club competitions span countries. One globally unique
            # catalog entry is required; never guess the country from a name.
            remaining = attempted - set(logos)
            if remaining and not country and league.startswith(('uefa.','fifa.')):
                tree = await _global_tree(session)
                if tree:
                    found = from_github_tree(tree, league, remaining)
                    logos.update({k:v for k,v in found.items() if k in remaining})
                    if found: sources.append('github_global_verified')
            remaining = attempted - set(logos)
            if remaining:
                try:
                    data = await _json(session, _ESPN_TEAMS.format(league), {'limit':100})
                    for k,v in from_espn(data).items():
                        if k in nameset: logos.setdefault(k, v)
                    sources.append('espn_team_directory')
                except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, RuntimeError) as err:
                    _LOGGER.info('Football News logo lookup ESPN league=%s cause=%s',league,type(err).__name__)
            remaining = attempted - set(logos)
            if remaining:
                try:
                    league_name = _DB_LEAGUES.get(league) or LEAGUES.get(league, league)
                    data = await _json(session, _SPORTSDB, {'l':league_name.replace(' ','_')}, 200000)
                    for k,v in from_sportsdb(data,league,remaining).items():
                        logos.setdefault(k,v)
                    sources.append('thesportsdb')
                except (aiohttp.ClientError, asyncio.TimeoutError, ValueError, RuntimeError) as err:
                    _LOGGER.info('Football News logo lookup TheSportsDB league=%s cause=%s',league,type(err).__name__)
            # A network failure must never remove previously known logos.
            for n in attempted - set(logos):
                tried[n] = now
            for n in attempted & set(logos):
                tried.pop(n, None)
        if should_fetch or logos != saved or (valid and 'tried' not in doc) or doc is None:
            try:
                await store.async_save({'schema':1,'league':league,'checked':now if should_fetch else checked,
                                        'logos':dict(list(sorted(logos.items()))[:900]),
                                        'tried':dict(list(sorted(tried.items()))[-900:])})
            except Exception as err:
                _LOGGER.warning('Football News logo HA Store write error league=%s cause=%s',league,type(err).__name__)
        present = len(nameset & set(logos))
        _LOGGER.info('Football News team logos league=%s found=%d/%d cached=%s updated=%s sources=%s',
                     league,present,len(nameset),bool(valid),should_fetch,','.join(sources) or 'ha_store')
        # Return only team names used by this league/view. No cross-league bleed.
        return {'league':league,'logos':{key:logos[key] for key in sorted(nameset & set(logos))},
                'found':present,'total':len(nameset),'source': 'updated' if should_fetch else 'ha_store',
                'missing':[key for key in sorted(nameset - set(logos))][:45]}
