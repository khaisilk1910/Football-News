"""Generic calendar fallback: current and future configured leagues."""
from __future__ import annotations
import asyncio
import sys
import unittest
from unittest.mock import patch
from test_provider_fallback import provider

omd = sys.modules['_football_news_provider_fixture.open_matchday_calendar']

CSV_FIXTURES = '''gw,date,time,home,away
14,2026-12-05,18:30,FC Bayern München,Borussia Dortmund
15,2026-12-19,20:30,RB Leipzig,Bayer Leverkusen
16,2027-01-10,18:30,FC Köln,TSG Hoffenheim
'''
CSV_RESULTS = '''gw,date,time,home,away,ft_home,ft_away,ft_result
13,2026-12-01,19:00,FC Bayern München,Schalke 04,2,1,H
'''
INDEX_SAMPLE = '''| Folder | League | Country | Sources | Goal minutes | Fixture spine |
|---|---|---|---|---|---|
| `GER_1_bundesliga` | Bundesliga | Germany | OpenLigaDB | yes | full season |
| `ESP_1_la-liga` | La Liga | Spain | source | yes | full season |
| `UEFA_1_champions-league` | UEFA Champions League | UEFA | source | yes | full season |
| `AUS_1_a-league` | A-Leagues | Australia | source | no | full season |
'''

class ParseTests(unittest.TestCase):
    def test_bundesliga_kickoff_and_result_are_not_live(self):
        scheduled=omd.parse_csv(CSV_FIXTURES,league='ger.1',month='2026-12')
        finished=omd.parse_csv(CSV_RESULTS,league='ger.1',month='2026-12',finished=True)
        self.assertEqual(len(scheduled),2)
        self.assertEqual(scheduled[0]['kickoff'],'2026-12-05T17:30:00+00:00')
        self.assertEqual(scheduled[0]['source'],'open_matchday')
        self.assertEqual(scheduled[0]['state'],'pre')
        self.assertTrue(scheduled[0]['id'].startswith('omd-'))
        self.assertNotEqual(scheduled[0]['id'],scheduled[0]['home']['id'])
        self.assertEqual(finished[0]['state'],'post')
        self.assertEqual(finished[0]['home']['score'],2)
        self.assertEqual(finished[0]['away']['score'],1)

    def test_invalid_csv_and_unknown_time_not_fabricated(self):
        with self.assertRaises(omd.OpenMatchdayError):
            omd.parse_csv('unexpected,headers\na,b\n',league='ger.1',month='2026-12')
        with self.assertRaises(omd.OpenMatchdayError):
            omd.parse_csv('gw,date,time,home,away\n1,2026-12-09,,One,Two\n',league='ger.1',month='2026-12')
        self.assertEqual(omd.parse_csv('gw,date,time,home,away\n1,2026-11-09,16:00,One,Two\n',
                                       league='ger.1',month='2026-12'), [])

    def test_dynamic_future_league_resolution_and_no_ambiguous_guess(self):
        catalog=omd.parse_catalog(INDEX_SAMPLE)
        with patch.dict(omd.LEAGUES, {'aus.1':'A-Leagues'}):
            self.assertEqual(omd.resolve_folder('aus.1',catalog),'AUS_1_a-league')
        self.assertEqual(omd.resolve_folder('uefa.champions',catalog), 'UEFA_1_champions-league')
        with patch.dict(omd.LEAGUES, {'ger.2':'Bundesliga'}):
            with self.assertRaisesRegex(omd.OpenMatchdayError, 'unsupported'):
                omd.resolve_folder('ger.2',catalog)

    def test_season_calculation_for_summer_winter_and_calendar_year(self):
        self.assertEqual(omd._season('2026-12','ger.1'),'2627')
        self.assertEqual(omd._season('2027-01','uefa.champions'),'2627')
        self.assertEqual(omd._season('2027-09','ger.1'),'2728')
        self.assertEqual(omd._season('2027-01','usa.1'),'2728')

class FetchTests(unittest.IsolatedAsyncioTestCase):
    async def test_independent_loader_for_bundesliga_laliga_champions(self):
        calls=[]
        async def text(session,url,max_bytes):
            calls.append(url)
            return CSV_RESULTS if '/results_' in url else CSV_FIXTURES
        with patch.object(omd,'_text',text):
            for league,folder in (('ger.1','GER_1_bundesliga'),('esp.1','ESP_1_la-liga'),
                                  ('uefa.champions','UEFA_1_champions-league')):
                games=await omd.read_open_matchday_month(object(),league,'2026-12')
                self.assertEqual(len(games),3)
                self.assertTrue(all(g['league']==league for g in games))
                self.assertTrue(any(folder in u for u in calls))

    async def test_future_competition_discovered_by_index(self):
        async def text(session,url,max_bytes):
            return INDEX_SAMPLE if url.endswith('LEAGUE_INDEX.md') else CSV_FIXTURES
        with patch.dict(omd.LEAGUES,{'aus.1':'A-Leagues'}), patch.object(omd,'_text',text):
            with patch.object(omd,'_CATALOG_CACHE',None):
                games=await omd.read_open_matchday_month(object(),'aus.1','2026-12')
                self.assertEqual(len(games),2)
                self.assertEqual(games[0]['league'],'aus.1')

    async def test_provider_403_recovers_any_league_without_rotating_espn(self):
        for league in ('esp.1','ger.1','uefa.champions'):
            obj=provider.FootballProvider(object(),league)
            calls=[]
            async def denied(*args,**kwargs):
                calls.append('espn')
                raise provider.ProviderError('HTTP 403 host=site.api.espn.com')
            async def independent(session, code, month):
                calls.append(('independent',code,month))
                return omd.parse_csv(CSV_FIXTURES,league=code,month=month)
            obj._site_scoreboard=denied
            with patch.object(provider,'read_open_matchday_month',independent):
                rows=await obj.fixtures_month('2026-12')
            self.assertEqual(len(rows),2)
            self.assertEqual(rows[0]['source'],'open_matchday')
            self.assertEqual(calls,['espn',('independent',league,'2026-12')])

    async def test_provider_429_does_not_contact_fallback(self):
        obj=provider.FootballProvider(object(),'ger.1')
        async def denied(*args,**kwargs):
            raise provider.ProviderError('HTTP 429 host=site.api.espn.com')
        obj._site_scoreboard=denied
        with patch.object(provider,'read_open_matchday_month') as fallback:
            with self.assertRaisesRegex(provider.ProviderError,'HTTP 429'):
                await obj.fixtures_month('2026-12')
            fallback.assert_not_called()

    async def test_source_error_preserves_espn_cause(self):
        obj=provider.FootballProvider(object(),'ger.1')
        async def denied(*args,**kwargs):
            raise provider.ProviderError('HTTP 403 host=site.api.espn.com')
        async def failed(*args,**kwargs):
            raise omd.OpenMatchdayError('HTTP 404 at independent calendar')
        obj._site_scoreboard=denied
        with patch.object(provider,'read_open_matchday_month',failed):
            with self.assertRaisesRegex(provider.ProviderError,'ESPN.*HTTP 403.*independent'):
                await obj.fixtures_month('2026-12')

if __name__ == '__main__': unittest.main()
