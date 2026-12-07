"""ESPN 403: independent FPL snapshot used only for scheduled Premier League fixtures."""
import asyncio
import unittest
from unittest.mock import patch
from test_provider_fallback import provider
import sys
fpl = sys.modules['_football_news_provider_fixture.fpl_calendar']
parse_fpl_fixtures, FPLCalendarError = fpl.parse_fpl_fixtures, fpl.FPLCalendarError


SAMPLE = ('id,gw,kickoff_utc,home,away,home_fdr,away_fdr,finished,home_score,away_score\n'
          + ''.join(f'{i},{i%38+1},2026-12-05T12:30:00Z,CHE,LIV,4,4,False,,\n'
                    if i == 134 else
                    f'{i},{i%38+1},2026-08-21T19:00:00Z,ARS,COV,4,4,True,3,0\n'
                    for i in range(1, 381)))


class CalendarMirrorTests(unittest.IsolatedAsyncioTestCase):
    async def test_denied_espn_premier_league_uses_independent_calendar(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        calls = []
        async def denied(*_, **__):
            calls.append('ESPN')
            raise provider.ProviderError('HTTP 403 host=site.api.espn.com dates=202612')
        async def source(session, month):
            calls.append('FPL')
            self.assertEqual(month, '2026-12')
            return parse_fpl_fixtures(SAMPLE, month=month)
        obj._site_scoreboard = denied
        with patch.object(provider, 'read_fpl_month', source):
            matches = await obj.fixtures_month('2026-12')
            self.assertEqual(len(matches), 1)
            self.assertEqual(matches[0]['kickoff'], '2026-12-05T12:30:00+00:00')
            self.assertEqual(matches[0]['state'], 'pre')
            self.assertEqual(matches[0]['source'], 'fpl_mirror')
            self.assertEqual(calls, ['ESPN', 'FPL'])
            # cooldown for ESPN, separate single-flight FPL cache
            again = await obj.fixtures_month('2026-12')
            self.assertEqual(again, matches)
            self.assertEqual(calls, ['ESPN', 'FPL'])

    async def test_espn_403_other_competition_is_not_mislabeled(self):
        obj = provider.FootballProvider(object(), 'esp.1')
        async def denied(*_, **__):
            raise provider.ProviderError('HTTP 403 host=site.api.espn.com dates=202612')
        obj._site_scoreboard = denied
        async def independent(session,league,month):
            return [{'id':'omd-demo','source':'open_matchday','league':league,'kickoff':'2026-12-10T11:00:00+00:00'}]
        with patch.object(provider, 'read_fpl_month') as read, \
             patch.object(provider, 'read_open_matchday_month', independent):
            games = await obj.fixtures_month('2026-12')
            self.assertEqual(games[0]['source'], 'open_matchday')
            read.assert_not_called()

    async def test_valid_empty_espn_does_not_fetch_mirror(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        async def no_matches(*_, **__):
            return {'events': []}
        obj._site_scoreboard = no_matches
        async def independent(session, league, month):
            self.assertEqual(month, '2026-07')
            return []
        with patch.object(provider, 'read_fpl_month') as read, \
             patch.object(provider, 'read_open_matchday_month', independent):
            self.assertEqual(await obj.fixtures_month('2026-07', thorough=False), [])
            read.assert_not_called()

    async def test_mirror_outage_reports_both_and_does_not_invent(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        async def denied(*_, **__):
            raise provider.ProviderError('HTTP 403 host=site.api.espn.com')
        async def failed(*_):
            raise FPLCalendarError('FPL mirror returned HTTP 404')
        obj._site_scoreboard = denied
        async def also_failed(*args):
            from test_provider_fallback import provider as p
            raise p.OpenMatchdayError('open-matchday returned HTTP 404')
        with patch.object(provider, 'read_fpl_month', failed), \
             patch.object(provider, 'read_open_matchday_month', also_failed):
            with self.assertRaisesRegex(provider.ProviderError, 'independent'):
                await obj.fixtures_month('2026-12')

    async def test_mirror_not_used_as_live_scoreboard(self):
        obj = provider.FootballProvider(object(), 'eng.1')
        async def denied(*_, **__):
            raise provider.ProviderError('HTTP 403 host=site.api.espn.com')
        obj._site_scoreboard = denied
        with patch.object(provider, 'read_fpl_month') as read:
            with self.assertRaisesRegex(provider.ProviderError, 'HTTP 403'):
                await obj.matchday_scoreboard('20261205')
            read.assert_not_called()


class CSVNormalizerTests(unittest.TestCase):
    def test_rejects_partial_and_invalid_csv(self):
        with self.assertRaisesRegex(FPLCalendarError, 'required columns'):
            parse_fpl_fixtures('a,b,c\n1,2,3\n', month='2026-12')
        with self.assertRaisesRegex(FPLCalendarError, 'incomplete'):
            parse_fpl_fixtures(SAMPLE[:220], month='2026-12')

    def test_fixture_ids_are_not_espn_ids(self):
        games = parse_fpl_fixtures(SAMPLE, month='2026-12')
        self.assertEqual(games[0]['id'], 'fpl-134')
        self.assertEqual(games[0]['home']['id'], 'fpl-CHE')
        self.assertIsNone(games[0]['home']['score'])
        self.assertEqual(len(games), 1)


if __name__ == '__main__':
    unittest.main()
