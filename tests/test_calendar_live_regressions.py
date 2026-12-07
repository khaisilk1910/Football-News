"""Calendar year fallback and active Live discovery, without real ESPN/HA."""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from test_provider_fallback import provider, fixture
from test_disk_cache import FakeStore, MockProvider, coordinator_module


class CalendarFallbackTests(unittest.IsolatedAsyncioTestCase):
    async def test_month_failure_uses_year_calendar_without_cross_month_matches(self):
        obj=provider.FootballProvider(None,'eng.1')
        calls=[]
        async def read(path,params=None):
            calls.append((params['dates'],params['limit']))
            if params['dates']=='202612':
                raise provider.ProviderError('HTTP 400 at scoreboard')
            if params['dates']=='2026':
                return {'events':[fixture('november','2026-11-25T19:00:00Z'),
                                  fixture('december','2026-12-06T19:00:00Z')]}
            raise AssertionError('unexpected ESPN request')
        obj._json=read
        rows=await obj.fixtures_month('2026-12')
        self.assertEqual([row['id'] for row in rows],['december'])
        self.assertEqual(calls,[('202612',500),('2026',1000)])
        self.assertEqual((await obj.fixtures_month('2026-12')),rows)
        self.assertEqual(len(calls),2)

    async def test_no_year_fallback_when_rate_limited(self):
        obj=provider.FootballProvider(None,'eng.1')
        calls=[]
        async def read(path,params=None):
            calls.append(params['dates'])
            raise provider.ProviderError('HTTP 429 at scoreboard')
        obj._json=read
        with self.assertRaisesRegex(provider.ProviderError,'429'):
            await obj.fixtures_month('2026-12')
        self.assertEqual(calls,['202612'])

    async def test_year_and_month_fail_do_not_pretend_empty_is_success(self):
        obj=provider.FootballProvider(None,'eng.1')
        async def read(path,params=None):
            raise provider.ProviderError(f'HTTP 500 for {params["dates"]}')
        obj._json=read
        with self.assertRaisesRegex(provider.ProviderError,'calendar unavailable'):
            await obj.fixtures_month('2026-12')

    async def test_year_fallback_filters_before_400_game_cap(self):
        obj=provider.FootballProvider(None,'eng.1')
        async def read(path,params=None):
            if params['dates']=='202612':
                raise provider.ProviderError('HTTP 400 at scoreboard')
            return {'events':[fixture(str(i),'2026-02-15T12:00:00Z') for i in range(510)] +
                              [fixture('dec','2026-12-06T12:00:00Z')]}
        obj._json=read
        rows=await obj.fixtures_month('2026-12')
        self.assertEqual([row['id'] for row in rows],['dec'])


class LiveDiscoveryTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        FakeStore.documents.clear()
        self.hass=SimpleNamespace(
            async_create_task=lambda coro:asyncio.create_task(coro),
            bus=SimpleNamespace(async_fire=lambda *args:None))

    def make(self,obj):
        return coordinator_module.FootballNewsCoordinator(
            self.hass,SimpleNamespace(entry_id='discovery-live', options={}),obj)

    async def test_idle_calendar_failure_still_discovers_new_live_match(self):
        now=datetime.now(timezone.utc)
        class Provider(MockProvider):
            def __init__(self):
                super().__init__()
                self.days=[]
            async def fixtures(self):
                raise RuntimeError('month broken')
            async def live_fixtures(self,days):
                self.days.extend(days)
                return [{'id':'today-live','state':'in','kickoff':now.isoformat(),
                         'home':{'score':1},'away':{'score':0}}]
        obj=Provider()
        co=self.make(obj)
        result=await co._async_update_data()
        self.assertEqual(result['fixtures'][0]['id'],'today-live')
        self.assertEqual(result['refresh_policy']['mode'],'live')
        self.assertEqual(co.update_interval.total_seconds(),20)
        self.assertIn(now.strftime('%Y%m%d'),obj.days)

    async def test_explicit_live_check_persists_to_shared_ha_store(self):
        now=datetime.now(timezone.utc)
        class Provider(MockProvider):
            async def live_fixtures(self,days):
                return [{'id':'new','state':'in','kickoff':now.isoformat(),
                         'home':{'score':2},'away':{'score':1}}]
        co=self.make(Provider())
        first=await co.async_refresh_live_now()
        second=await co.async_refresh_live_now()
        self.assertTrue(first['checked'])
        self.assertEqual(first['active'],1)
        self.assertTrue(second['cached'])
        self.assertTrue(co.data['fixtures'][0]['state']=='in')
        self.assertTrue(FakeStore.documents)

    async def test_explicit_live_failure_retains_saved_matches(self):
        class Provider(MockProvider):
            async def live_fixtures(self,days):
                raise RuntimeError('ESPN offline')
        co=self.make(Provider())
        co._data['fixtures']=[{'id':'known', 'state':'post','kickoff':'2026-12-04T20:00:00Z'}]
        status=await co.async_refresh_live_now()
        self.assertFalse(status['checked'])
        self.assertEqual(co._data['fixtures'][0]['id'],'known')

    async def test_two_empty_espn_refreshes_cannot_erase_saved_schedule(self):
        class Provider(MockProvider):
            async def fixtures(self):
                return []
            async def live_fixtures(self, days):
                return []
        co=self.make(Provider())
        saved={'id':'persisted','state':'pre',
               'kickoff':'2026-12-14T15:00:00+00:00',
               'home':{'name':'Team One'},'away':{'name':'Team Two'}}
        co._data['fixtures']=[saved]
        for _ in range(2):
            result=await co._async_update_data()
            self.assertIn('persisted',[g['id'] for g in result['fixtures']])
            self.assertTrue(any('empty calendar' in str(e) for e in result.get('errors',[])))

    async def test_grace_does_not_query_espn_on_ha_startup(self):
        class Provider(MockProvider):
            def __init__(self):
                super().__init__();self.calls_to_days=0
            async def live_fixtures(self,days):
                self.calls_to_days+=1
                return []
        obj=Provider()
        co=self.make(obj)
        co.begin_cache_first_window(120)
        await co._async_update_data()
        self.assertEqual(obj.calls_to_days,0)
        self.assertEqual(obj.calls,0)

if __name__=='__main__': unittest.main()
