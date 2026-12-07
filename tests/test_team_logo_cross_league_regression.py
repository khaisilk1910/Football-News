"""Regressions for missing cup crests and HA Store cache isolation."""
import asyncio
import unittest
from unittest.mock import patch

from test_team_logo_ha_store import HASS, logos


class CrossLeagueLogos(unittest.TestCase):
    def test_same_team_aliases_match_between_api_and_catalog(self):
        self.assertEqual(logos.name_key('AS Roma'), logos.name_key('Roma'))
        self.assertEqual(logos.name_key('Wimborne Town'), logos.name_key('Wimborne'))
        self.assertEqual(logos.name_key('Sporting Clube de Portugal'), logos.name_key('Sporting CP'))
        self.assertEqual(logos.name_key('Brighton & Hove Albion'), logos.name_key('Brighton and Hove Albion'))

    def test_global_cup_catalog_requires_unique_and_complete_source(self):
        url = 'https://raw.githubusercontent.com/JoseArroyave/football-logos/refs/heads/main/logos/italy/Roma.svg'
        payload = {'truncated': False, 'tree': [
            {'type':'blob','path':'logos/italy/Roma.svg'},
            {'type':'blob','path':'logos/portugal/Sporting CP.svg'},
            {'type':'blob','path':'logos/england/Wimborne Town.svg'},
        ]}
        found = logos.from_github_tree(payload,'uefa.champions',{'roma','sporting cp'})
        self.assertEqual(found['roma'],url)
        self.assertIn('/portugal/',found['sporting cp'])
        self.assertEqual(logos.from_github_tree(payload,'ita.1',{'roma'}),{})
        self.assertEqual(logos.from_github_tree({**payload,'truncated':True},'uefa.champions',{'roma'}),{})
        ambiguous={**payload,'tree':payload['tree'] + [{'type':'blob','path':'logos/england/Roma.svg'}]}
        self.assertNotIn('roma', logos.from_github_tree(ambiguous,'uefa.champions',{'roma'}))
        self.assertEqual(logos.from_github_tree(payload,'uefa.champions',{'different club'}),{})

    def test_newly_visible_clubs_are_not_blocked_by_other_teams_cooldown(self):
        h=HASS()
        calls=[]
        tree={'truncated':False,'tree':[
            {'type':'blob','path':'logos/italy/Roma.svg'},
            {'type':'blob','path':'logos/portugal/Sporting CP.svg'}]}
        async def manifest(session):return None
        async def global_tree(session):
            calls.append('tree')
            return tree
        async def scenario():
            with patch.object(logos,'_manifest',manifest),patch.object(logos,'_global_tree',global_tree):
                a=await logos.resolve_team_logos(h,'same','uefa.champions',['Roma'],object())
                b=await logos.resolve_team_logos(h,'same','uefa.champions',['Sporting CP'],object())
                c=await logos.resolve_team_logos(h,'same','uefa.champions',['Roma','Sporting CP'],object())
                return a,b,c
        a,b,c=asyncio.run(scenario())
        self.assertEqual((a['found'],b['found'],c['found']),(1,1,2))
        self.assertEqual(c['source'],'ha_store')
        self.assertEqual(len(calls),2)
        self.assertEqual(len(h.storage),1)

    def test_same_entry_leagues_physically_isolated_and_legacy_migrated(self):
        h=HASS()
        old=logos._storage_key('entry')
        crest='https://a.espncdn.com/i/teamlogos/soccer/500/47.png'
        h.storage[old]={'schema':1,'league':'ita.1','logos':{'roma':crest},'checked':123}
        async def manifest(session):return None
        async def fetch(session,url,params=None,limit=320000):raise RuntimeError('offline')
        async def scenario():
            with patch.object(logos,'_manifest',manifest),patch.object(logos,'_json',fetch):
                first=await logos.resolve_team_logos(h,'entry','ita.1',['AS Roma'],object())
                second=await logos.resolve_team_logos(h,'entry','eng.fa',['Wimborne'],object())
                repeat=await logos.resolve_team_logos(h,'entry','ita.1',['Roma'],object())
                return first,second,repeat
        first,second,repeat=asyncio.run(scenario())
        self.assertEqual(first['logos']['roma'],crest)
        self.assertEqual(repeat['logos']['roma'],crest)
        self.assertNotIn('roma',second['logos'])
        self.assertIn(logos._storage_key('entry','ita.1'),h.storage)
        self.assertIn(logos._storage_key('entry','eng.fa'),h.storage)
        self.assertIn(old,h.storage) # migration leaves the old file unchanged

    def test_invalid_or_duplicate_logo_never_assigned(self):
        saved='https://a.espncdn.com/i/teamlogos/soccer/500/91.png'
        self.assertEqual(logos.safe_logo_url('https://evil.example/roma.svg'),'')
        pairs={}
        logos._offer(pairs,'Roma',saved)
        logos._offer(pairs,'AS Roma','https://a.espncdn.com/i/teamlogos/soccer/500/92.png')
        self.assertNotIn('roma',logos._flatten(pairs))


if __name__=='__main__': unittest.main()
