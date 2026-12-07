"""ESPN 2026 calendar route and response regression tests (no network)."""
from __future__ import annotations

import asyncio
import unittest

from test_provider_fallback import provider, fixture


class FakeResponse:
    def __init__(self, status=200, payload=None):
        self.status = status
        self.payload = payload if payload is not None else {"events": []}
    async def __aenter__(self):
        return self
    async def __aexit__(self, *_):
        return False
    async def json(self, **_):
        return self.payload


class FakeSession:
    def __init__(self, status=200, payload=None):
        self.status=status
        self.payload=payload
        self.calls=[]
    def get(self, url, **kwargs):
        self.calls.append((url, kwargs))
        return FakeResponse(self.status, self.payload)


class ESPN2026Tests(unittest.IsolatedAsyncioTestCase):
    async def test_site_url_does_not_send_custom_user_agent(self):
        session=FakeSession(payload={'events':[fixture('a','2026-12-06T12:00:00Z')]})
        obj=provider.FootballProvider(session,'eng.1')
        data=await obj._site_scoreboard('202612',500)
        self.assertEqual(len(data['events']),1)
        self.assertEqual(session.calls[0][0],
            'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard')
        self.assertEqual(session.calls[0][1]['params'],{'dates':'202612','limit':500})
        self.assertNotIn('User-Agent',session.calls[0][1]['headers'])

    async def test_espn_http_error_has_status_host_and_message(self):
        session=FakeSession(status=400,payload={'code':400,'message':'Failed to get events endpoint.'})
        obj=provider.FootballProvider(session,'eng.1')
        with self.assertRaisesRegex(provider.ProviderError,'HTTP 400.*Failed to get events endpoint'):
            await obj._site_scoreboard('202612',500)

    async def test_month_200_empty_recovers_from_year(self):
        obj=provider.FootballProvider(None,'eng.1')
        queries=[]
        async def fake(path,params=None):
            queries.append(params['dates'])
            if params['dates']=='202612':
                return {'events':[]}
            return {'events':[fixture('real','2026-12-05T15:00:00Z')]}
        obj._json=fake
        matches=await obj.fixtures_month('2026-12')
        self.assertEqual([m['id'] for m in matches],['real'])
        self.assertEqual(queries,['202612','2026'])

    async def test_month_year_fail_and_alternate_site_works(self):
        obj=provider.FootballProvider(object(),'eng.1')
        paths=[]
        async def fake(path,params=None):
            raise provider.ProviderError('HTTP 400 primary scoreboard')
        async def alt(url, params):
            paths.append((url,params['dates']))
            return {'events':[fixture('alt','2026-12-05T15:00:00Z')]}
        obj._json=fake
        obj._json_url=alt
        matches=await obj.fixtures_month('2026-12')
        self.assertEqual([m['id'] for m in matches],['alt'])
        self.assertEqual(len(paths),1)
        self.assertEqual(paths[0][1],'202612')
        self.assertIn('site.web.api.espn.com',paths[0][0])

    async def test_day_fallback_fetches_entire_calendar_only_on_demand(self):
        obj=provider.FootballProvider(None,'eng.1')
        queries=[]
        async def fake(path,params=None):
            queries.append(params['dates'])
            if len(params['dates']) < 8:
                raise provider.ProviderError('HTTP 500 upstream')
            if params['dates']=='20261226':
                return {'events':[fixture('dec26','2026-12-26T15:00:00Z')]}
            return {'events': []}
        obj._json=fake
        matches=await obj.fixtures_month('2026-12')
        self.assertEqual([m['id'] for m in matches], ['dec26'])
        self.assertEqual(len([q for q in queries if len(q)==8]),31)
        self.assertNotIn('-', ''.join(queries))

    async def test_background_month_must_not_scan_daily(self):
        obj=provider.FootballProvider(None,'eng.1')
        calls=[]
        async def fake(path,params=None):
            calls.append(params['dates'])
            raise provider.ProviderError('HTTP 500 upstream')
        obj._json=fake
        with self.assertRaises(provider.ProviderError):
            await obj.fixtures_month('2026-12',thorough=False)
        self.assertEqual(calls,['202612','2026'])

    async def test_access_denial_never_attempts_host_or_day_fallback(self):
        obj=provider.FootballProvider(object(),'eng.1')
        calls=[]
        async def fake(path,params=None):
            calls.append(params['dates'])
            raise provider.ProviderError('HTTP 429 ESPN rate limit')
        obj._json=fake
        with self.assertRaisesRegex(provider.ProviderError, '429'):
            await obj.fixtures_month('2026-12')
        self.assertEqual(calls,['202612'])

    async def test_daily_failures_are_not_a_complete_calendar(self):
        obj=provider.FootballProvider(None,'eng.1')
        async def fake(path,params=None):
            if len(params['dates']) < 8:
                return {'events':[]}
            if params['dates']=='20261205':
                raise provider.ProviderError('HTTP 500 one date')
            return {'events':[]}
        obj._json=fake
        with self.assertRaisesRegex(provider.ProviderError,'daily calendar incomplete'):
            await obj.fixtures_month('2026-12')

    async def test_live_day_can_use_alternate_espn_host(self):
        obj=provider.FootballProvider(object(),'eng.1')
        async def fake(path,params=None):
            raise provider.ProviderError('HTTP 500 primary')
        async def alt(url,params):
            return {'events':[fixture('now','2026-12-05T15:00:00Z')]}
        obj._json=fake
        obj._json_url=alt
        matches=await obj.matchday_scoreboard('20261205')
        self.assertEqual([r['id'] for r in matches],['now'])


if __name__ == '__main__':
    unittest.main()
