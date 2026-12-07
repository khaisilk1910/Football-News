"""Regression tests for the real monthly websocket handler (no HA installation)."""
from __future__ import annotations

import asyncio
import ast
import logging
from pathlib import Path
from types import SimpleNamespace, MappingProxyType
import unittest

from test_cold_start_cache import Snapshot

BASE = Path(__file__).resolve().parents[1] / 'custom_components' / 'football_news'
CODES = tuple(f'league.{i}' for i in range(9))
MONTH = '2026-12'


def fixture(code, date='2026-12-14T18:00:00+00:00'):
    return {'id': 'same-event-id', 'kickoff': date, 'state': 'pre',
            'home': {'name': code + ' Home'}, 'away': {'name': code + ' Away'}}


def handler():
    tree = ast.parse((BASE / '__init__.py').read_text(encoding='utf-8'))
    node = next(n for n in tree.body if isinstance(n, ast.AsyncFunctionDef)
                and n.name == 'ws_fixtures_month')
    node.decorator_list = []
    namespace = dict(asyncio=asyncio, DOMAIN='football_news',
                     LEAGUES={code: code for code in CODES},
                     ProviderError=type('ProviderError', (Exception,), {}),
                     runtime_for_entry=Snapshot.runtime_for_entry,
                     competition_snapshot=Snapshot.competition_snapshot,
                     async_store_first_snapshot=None,
                     read_calendar_month=None, save_calendar_month=None,
                     _LOGGER=logging.getLogger('fn-calendar-test'))
    exec(compile(ast.fix_missing_locations(ast.Module(body=[node], type_ignores=[])),
                 str(BASE / '__init__.py'), 'exec'), namespace)
    return namespace


class MonthCalendarHandlerTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.entries = [SimpleNamespace(entry_id=str(i),
                          data=MappingProxyType({'league': code}),
                          state='loaded', options={}) for i, code in enumerate(CODES)]
        self.persisted = {str(i): {
            'fixtures': [fixture(code),fixture(code, '2027-01-02T12:00:00+00:00')],
            'updated_at': {'fixtures': '2026-12-05T00:00:00+00:00'},
            'cache_info': {'type':'disk', 'restored_datasets':['fixtures']},
        } for i, code in enumerate(CODES)}
        self.runtime = {}
        self.hass = SimpleNamespace(config_entries=SimpleNamespace(async_entries=lambda _:self.entries),
            data={'football_news':{'entries':self.runtime}})
        self.con = SimpleNamespace(user=None, result=None, error=None,
            send_result=lambda _,value: setattr(self.con,'result',value),
            send_error=lambda _,code,message:setattr(self.con,'error',(code,message)))
        self.ns = handler()
        self.reads = 0

        async def read(_hass, configured):
            self.reads += 1
            self.assertEqual(len(configured),len(self.entries))
            return self.entries, self.persisted, {'store_restored':9,'store_errors':0}
        self.ns['async_store_first_snapshot'] = read
        async def empty_month(*args):
            return []
        async def skip_save(*args):
            return None
        self.ns['read_calendar_month'] = empty_month
        self.ns['save_calendar_month'] = skip_save

    async def test_nine_leagues_load_from_real_shared_disk_without_espn(self):
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':1,'league':'all','month':MONTH,'cached_only':True})
        data=self.con.result
        self.assertIsNone(self.con.error)
        self.assertEqual(data['source'],'ha_store')
        self.assertEqual(data['configured_leagues'],9)
        self.assertEqual(data['total'],9)
        self.assertEqual(len(data['fixtures']),9)
        self.assertEqual(len({row['league'] for row in data['fixtures']}),9)
        self.assertTrue(all(row['kickoff'].startswith(MONTH) for row in data['fixtures']))
        self.assertEqual(self.reads,1)

    async def test_nine_leagues_refresh_bounded_and_one_failure_keeps_saved(self):
        current = 0
        max_parallel = 0
        calls = []
        for index,code in enumerate(CODES):
            async def read(month, code=code, index=index):
                nonlocal current,max_parallel
                calls.append((code, month))
                current += 1
                max_parallel = max(max_parallel,current)
                try:
                    await asyncio.sleep(0.002)
                    if index==4:
                        raise RuntimeError('espn offline')
                    row=fixture(code,'2026-12-19T12:00:00+00:00')
                    row['id']=f'fresh-{code}'
                    return [row]
                finally:
                    current -= 1
            provider=SimpleNamespace(fixtures_month=read)
            coordinator=SimpleNamespace(provider=provider,data={})
            self.runtime[str(index)]={'entry':self.entries[index],'coordinator':coordinator}
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':2,'league':'all','month':MONTH})
        data=self.con.result
        self.assertIsNone(self.con.error)
        self.assertEqual(len(calls),9)
        self.assertLessEqual(max_parallel,4)
        self.assertEqual(data['source'],'mixed')
        self.assertEqual(data['fresh_leagues'],8)
        self.assertEqual(data['cached_leagues'],1)
        self.assertEqual(data['total'],9)
        self.assertTrue(data['partial'])
        self.assertEqual(len(data['errors']),1)
        self.assertTrue(any(f['league']=='league.4' and f['id']=='same-event-id'
                            for f in data['fixtures']))

    async def test_missing_runtime_still_displays_ha_store_calendar(self):
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':3,'league':'all','month':MONTH})
        self.assertEqual(self.con.result['total'],9)
        self.assertTrue(self.con.result['partial'])
        self.assertEqual(len(self.con.result['errors']),9)

    async def test_no_saved_calendar_and_no_runtime_is_explicit_failure(self):
        self.persisted = {}
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':4,'league':'all','month':MONTH})
        self.assertIsNone(self.con.result)
        self.assertEqual(self.con.error[0],'provider_error')

    async def test_invalid_month_is_rejected_before_reading_store(self):
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':5,'league':'all','month':'2026-13'})
        self.assertEqual(self.con.error[0],'invalid')
        self.assertEqual(self.reads,0)

    async def test_cold_entry_recovers_a_single_league(self):
        await self.ns['ws_fixtures_month'](self.hass,self.con,
            {'id':6,'league':'league.3','month':MONTH,'cached_only':True})
        self.assertEqual(self.con.result['total'],1)
        self.assertEqual(self.con.result['fixtures'][0]['league'],'league.3')

if __name__=='__main__': unittest.main()
