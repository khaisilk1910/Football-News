"""Live websocket handler tests for 9 leagues, HA persistence and partial outages."""
from __future__ import annotations
import ast
import asyncio
import logging
from pathlib import Path
from types import SimpleNamespace
import unittest

COMPONENT=Path(__file__).resolve().parents[1]/'custom_components'/'football_news'


def handler():
    node=next(node for node in ast.parse((COMPONENT/'__init__.py').read_text()).body
              if isinstance(node,ast.AsyncFunctionDef) and node.name=='ws_live_now')
    node.decorator_list=[]
    namespace={'asyncio':asyncio,'DOMAIN':'football_news',
               '_LOGGER':logging.getLogger('live-ws-test')}
    exec(compile(ast.fix_missing_locations(ast.Module(body=[node],type_ignores=[])),
                 str(COMPONENT/'__init__.py'),'exec'),namespace)
    return namespace


class LiveWebSocketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.ns=handler()
        self.entries=[SimpleNamespace(entry_id=str(i),data={'league':f'league.{i}'})
                      for i in range(9)]
        self.hass=SimpleNamespace(config_entries=SimpleNamespace(async_entries=lambda _:self.entries))
        self.result=None;self.error=None;self.running=0;self.max_running=0;self.calls=[]
        self.con=SimpleNamespace(send_result=lambda _,value:setattr(self,'result',value),
                                 send_error=lambda _,code,message:setattr(self,'error',(code,message)))
        runtimes={}
        for i in range(9):
            code=f'league.{i}'
            async def read(code=code,i=i):
                self.running+=1
                self.max_running=max(self.max_running,self.running)
                self.calls.append(code)
                try:
                    await asyncio.sleep(.001)
                    if i==4:return {'checked':False,'error':'ProviderError: HTTP 503','matches':0}
                    return {'checked':True,'matches':2,'active':1}
                finally:
                    self.running-=1
            runtimes[code]={'coordinator':SimpleNamespace(async_refresh_live_now=read)}
        self.ns['_league_runtime']=lambda _,code:runtimes.get(code)

    async def test_nine_leagues_bounded_and_one_provider_outage_is_partial(self):
        await self.ns['ws_live_now'](self.hass,self.con,{'id':1,'league':'all'})
        self.assertIsNone(self.error)
        self.assertEqual(len(self.calls),9)
        self.assertLessEqual(self.max_running,4)
        self.assertEqual(self.result['total'],9)
        self.assertEqual(self.result['checked'],8)
        self.assertEqual(len(self.result['errors']),1)
        self.assertTrue(self.result['errors'][0].startswith('league.4:'))

    async def test_single_league_and_unknown(self):
        await self.ns['ws_live_now'](self.hass,self.con,{'id':2,'league':'league.5'})
        self.assertEqual(self.calls,['league.5'])
        self.assertEqual(self.result['total'],1)
        await self.ns['ws_live_now'](self.hass,self.con,{'id':3,'league':'missing'})
        self.assertEqual(self.error[0],'not_found')

if __name__=='__main__': unittest.main()
