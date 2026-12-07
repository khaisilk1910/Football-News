"""Regressions for real CDN ESPN fallback and diagnosis of first failure."""
from __future__ import annotations

import unittest
from test_provider_fallback import provider, fixture


class Reply:
    def __init__(self, payload, status=200):
        self.payload, self.status = payload, status

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return False

    async def json(self, **_):
        return self.payload


class Session:
    def __init__(self, payload):
        self.payload = payload
        self.requests = []

    def get(self, url, **kwargs):
        self.requests.append((url, kwargs))
        return Reply(self.payload)


class ESPNCDNFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_cdn_normalizes_real_espn_envelope(self):
        session = Session({'content': {'sbData': {
            'events': [fixture('from-cdn', '2026-12-05T12:00:00Z')]}}})
        obj = provider.FootballProvider(session, 'eng.1')
        result = await obj._cdn_scoreboard('20261205')
        self.assertEqual(result['events'][0]['id'], 'from-cdn')
        self.assertEqual(session.requests[0][0], 'https://cdn.espn.com/core/eng.1/scoreboard')
        self.assertEqual(session.requests[0][1]['params'], {'xhr': 1, 'date': '20261205'})
        self.assertNotIn('User-Agent', session.requests[0][1]['headers'])

    async def test_cdn_bad_envelope_not_treated_as_real_empty_calendar(self):
        obj = provider.FootballProvider(Session({'content': {'sbData': {}}}), 'eng.1')
        with self.assertRaisesRegex(provider.ProviderError, 'missing content.sbData.events'):
            await obj._cdn_scoreboard('20261205')

    async def test_daily_live_recovers_via_cdn_when_site_hosts_fail(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        site_calls, cdn_calls = [], []
        async def broken(dates, limit, *, alternate=False):
            site_calls.append((dates, alternate))
            raise provider.ProviderError('HTTP 500 endpoint=scoreboard')
        async def cdn(day):
            cdn_calls.append(day)
            return {'events': [fixture('live-cdn', '2026-12-05T12:00:00Z')]}
        obj._site_scoreboard = broken
        obj._cdn_scoreboard = cdn
        games = await obj.matchday_scoreboard('20261205')
        self.assertEqual([x['id'] for x in games], ['live-cdn'])
        self.assertEqual(site_calls, [('20261205', False), ('20261205', True)])
        self.assertEqual(cdn_calls, ['20261205'])
        # After ESPN CDN succeeds, do not retry two failed Site hosts daily.
        await obj.matchday_scoreboard('20261206')
        self.assertEqual(len(site_calls), 2)

    async def test_month_recovered_from_cdn_daily_after_both_month_routes_fail(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        dates, cdn_calls = [], []
        async def broken(dates_value, limit, *, alternate=False):
            dates.append((dates_value, alternate))
            raise provider.ProviderError('HTTP 500 scoreboard')
        async def cdn(day):
            cdn_calls.append(day)
            return {'events': [fixture('dec-match', '2026-12-06T12:00:00Z')]
                    if day == '20261206' else []}
        obj._site_scoreboard = broken
        obj._cdn_scoreboard = cdn
        games = await obj.fixtures_month('2026-12')
        self.assertEqual([x['id'] for x in games], ['dec-match'])
        self.assertEqual(len(set(cdn_calls)), 31)
        # Month/year and first three days can test Site, but subsequent CDN
        # successes should bypass repeated failed primary/alternate requests.
        self.assertLessEqual(len(dates), 9)

    async def test_month_year_empty_can_recover_cdn_fixture_without_site_day_scan(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        site_calls = []
        cdn_days = []
        async def site(day, limit, *, alternate=False):
            site_calls.append((day, alternate))
            return {'events': []}
        async def cdn(day):
            cdn_days.append(day)
            return {'events': [fixture('dec7', '2026-12-07T20:00:00Z')]
                    if day == '20261207' else []}
        obj._site_scoreboard = site
        obj._cdn_scoreboard = cdn
        games = await obj.fixtures_month('2026-12')
        self.assertEqual([x['id'] for x in games], ['dec7'])
        self.assertEqual(len(cdn_days), 31)
        self.assertEqual(site_calls, [('202612', False), ('2026', False),
                                      ('202612', True)])

    async def test_dont_avoid_espn_403_or_429_by_switching_hosts(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        cdn_calls = []
        async def denied(*_, **__):
            raise provider.ProviderError('HTTP 403 access denied')
        async def cdn(day):
            cdn_calls.append(day)
            return {'events': []}
        obj._site_scoreboard = denied
        obj._cdn_scoreboard = cdn
        with self.assertRaisesRegex(provider.ProviderError, 'HTTP 403'):
            await obj.matchday_scoreboard('20261205')
        self.assertFalse(cdn_calls)

    async def test_cooldown_propagates_first_real_error_with_retry(self):
        obj = provider.FootballProvider(None, 'eng.1')
        calls = []
        async def unavailable():
            calls.append(1)
            raise provider.ProviderError('HTTP 400 host=site.api.espn.com dates=202612')
        with self.assertRaisesRegex(provider.ProviderError, 'HTTP 400'):
            await obj.cached('month:202612:verified', 60, unavailable)
        with self.assertRaisesRegex(provider.ProviderError,
                                    r'retry in [0-9]+s; previous failure: HTTP 400'):
            await obj.cached('month:202612:verified', 60, unavailable)
        self.assertEqual(len(calls), 1)


if __name__ == '__main__':
    unittest.main()
