"""On-demand, multi-league crest resolver regression tests without HA runtime."""
import asyncio
import importlib.util
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import patch

BASE = Path(__file__).resolve().parents[1] / 'custom_components/football_news'
PKG = '_fn_team_badges_fixture'
parent = types.ModuleType(PKG)
parent.__path__ = [str(BASE)]
sys.modules.setdefault(PKG, parent)

# Build the smallest HA Store stand-in: one persistent store per HA instance.
class Store:
    def __init__(self, hass, version, key):
        self.hass, self.key = hass, key
    async def async_load(self):
        return self.hass.storage.get(self.key)
    async def async_save(self, data):
        self.hass.storage[self.key] = data

ha = types.ModuleType('homeassistant')
helpers = types.ModuleType('homeassistant.helpers')
storage = types.ModuleType('homeassistant.helpers.storage')
storage.Store = Store
with patch.dict(sys.modules, {'homeassistant': ha, 'homeassistant.helpers': helpers,
                               'homeassistant.helpers.storage': storage}):
    for module in ('const', 'models', 'team_logos'):
        spec = importlib.util.spec_from_file_location(f'{PKG}.{module}', BASE / f'{module}.py')
        target = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = target
        spec.loader.exec_module(target)
        if module == 'team_logos':
            logos = target


class HASS:
    def __init__(self):
        self.data, self.storage = {}, {}


class TeamLogosTests(unittest.TestCase):
    def test_github_verified_country_svg_and_aliases(self):
        files = [{'type': 'file', 'name': name} for name in
                 ('LOSC Lille.svg', 'RC Lens.svg', 'RC Strasbourg Alsace.svg',
                  'Cheltenham Town.svg', 'Chesterfield.svg')]
        res = logos.from_github_contents(files, 'fra.1', {'lille', 'lens', 'strasbourg'})
        self.assertEqual(set(res), {'lille', 'lens', 'strasbourg'})
        self.assertIn('LOSC%20Lille.svg', res['lille'])
        other = logos.from_github_contents(files, 'eng.4', {'cheltenham', 'chesterfield'})
        self.assertEqual(set(other), {'cheltenham', 'chesterfield'})
        self.assertIn('/england/', other['cheltenham'])

    def test_future_league_code_can_map_by_country_without_registration(self):
        res = logos.from_github_contents([{'type': 'file', 'name': 'Club Brugge.svg'}],
                                         'bel.7', {'club brugge'})
        self.assertIn('club brugge', res)
        self.assertIn('/belgium/', res['club brugge'])
        self.assertEqual(logos.from_github_contents([{'type':'file','name':'Club Brugge.svg'}],
                                                  'ger.1', {'club brugge'})['club brugge'].split('/logos/')[1].split('/')[0], 'germany')

    def test_refuse_untrusted_logos_and_path_traversal(self):
        self.assertEqual(logos.safe_logo_url('https://evil.example/crest.png'), '')
        self.assertEqual(logos.safe_logo_url('http://raw.githubusercontent.com/JoseArroyave/football-logos/main/logos/france/Lille.svg'), '')
        self.assertEqual(logos.safe_logo_url('https://raw.githubusercontent.com/JoseArroyave/football-logos/main/logos/france/../Spain.svg'), '')
        res=logos.from_github_contents([{'type':'file','name':'../Cheat.svg'}, {'type':'dir','name':'Lille.svg'}],
                                      'fra.1', {'cheat','lille'})
        self.assertEqual(res,{})

    def test_source_league_mapping_isolated(self):
        payload={'teams':[
            {'competition':'MSI2026','group':'Ligue 1','team':'Lens','files':['MSI2026/Ligue 1/Lens/lens_small_square.png']},
            {'competition':'MSI2026','group':'Bundesliga','team':'Bayern Munich','files':['MSI2026/Bundesliga/Bayern Munich/bayern_small_square.png']},
        ]}
        self.assertEqual(logos.from_manifest(payload,'ger.1',{'lens'}),{})
        self.assertIn('lens',logos.from_manifest(payload,'fra.1',{'lens'}))

    def test_persist_ha_store_and_second_client_skips_network(self):
        hass=HASS()
        requests=[]
        async def catalog(session):return None
        async def fetch(session,url,params=None,limit=320000):
            requests.append(url)
            if 'api.github.com' in url:
                return [{'type':'file','name':'LOSC Lille.svg'}, {'type':'file','name':'RC Lens.svg'}]
            raise RuntimeError('ESPN blocked')
        async def scenario():
            with patch.object(logos,'_manifest',catalog),patch.object(logos,'_json',fetch):
                first=await logos.resolve_team_logos(hass,'entry_fr','fra.1',['LOSC Lille','RC Lens'],object())
                before=len(requests)
                second=await logos.resolve_team_logos(hass,'entry_fr','fra.1',['RC Lens'],object())
                return first,second,before
        first,second,before=asyncio.run(scenario())
        self.assertEqual(first['found'],2)
        self.assertEqual(second['found'],1)
        self.assertEqual(len(requests),before)
        self.assertEqual(second['source'],'ha_store')
        self.assertEqual(len(hass.storage),1)
        self.assertTrue(all(value.startswith('https://raw.githubusercontent.com/') for value in first['logos'].values()))

    def test_cooldown_and_store_scoped_to_league(self):
        hass=HASS()
        calls=[]
        async def catalog(session):return None
        async def fetch(session,url,params=None,limit=320000):
            calls.append(url)
            raise RuntimeError('unavailable')
        async def scenario():
            with patch.object(logos,'_manifest',catalog),patch.object(logos,'_json',fetch):
                first=await logos.resolve_team_logos(hass,'first','fra.1',['Lille'],object())
                previous=len(calls)
                second=await logos.resolve_team_logos(hass,'first','fra.1',['Lille'],object())
                separate=await logos.resolve_team_logos(hass,'second','ger.1',['Lille'],object())
                return first,second,separate,previous
        first,second,separate,previous=asyncio.run(scenario())
        self.assertEqual(first['found'],0)
        self.assertEqual(second['found'],0)
        self.assertEqual(len(hass.storage),2)
        self.assertGreater(len(calls),previous)
        self.assertEqual(first['source'],'updated')
        self.assertEqual(second['source'],'ha_store')

if __name__=='__main__':unittest.main()
