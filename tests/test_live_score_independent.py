"""Independent Live scoreboard regression tests, with no external network."""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from test_provider_fallback import provider
from test_disk_cache import FakeStore, coordinator_module, MockProvider
from _football_news_provider_fixture import live_score_fallback as alt
import importlib
adaptive_mod=importlib.import_module("_football_news_provider_fixture.adaptive")


def event(league='English Premier League', status='live', score='2:1', id=900001):
    return {'id': id, 'sport': 'soccer', 'league': league,
            'home_team': 'Chelsea', 'away_team': 'Liverpool',
            'kickoff_utc': '2026-12-05T12:30:00Z',
            'status': status,
            'score': {'live': score if status=='live' else None,
                      'final': score if status=='finished' else None,
                      'live_period': "2nd Half - 71'"},
            'venue': 'Stamford Bridge'}


class ParseLiveTests(unittest.TestCase):
    def test_live_score_and_period_preserved(self):
        item=alt._parse_match(event(), 'eng.1')
        self.assertEqual(item['state'], 'in')
        self.assertEqual(item['home']['score'], 2)
        self.assertEqual(item['away']['score'], 1)
        self.assertEqual(item['source'], 'live2sport')
        self.assertEqual(item['id'], 'live2sport-900001')
        self.assertIn("71'", item['status'])

    def test_final_and_pre_do_not_create_fictitious_score(self):
        done=alt._parse_match(event(status='finished',score='3:0'), 'eng.1')
        self.assertEqual((done['state'],done['away']['score']), ('post',0))
        pre=alt._parse_match(event(status='prematch',score='4:3'), 'eng.1')
        self.assertEqual((pre['state'],pre['home']['score']), ('pre',None))

    def test_rejects_cross_league_similar_names(self):
        self.assertIsNone(alt._parse_match(event('2. Bundesliga'), 'ger.1'))
        self.assertIsNone(alt._parse_match(event('UEFA Champions League Women'), 'uefa.champions'))
        self.assertIsNone(alt._parse_match(event('English League Championship'), 'eng.1'))

    def test_dynamic_known_league_matching(self):
        self.assertIsNotNone(alt._parse_match(event('German Bundesliga'), 'ger.1'))
        self.assertIsNotNone(alt._parse_match(event('Spanish LaLiga'), 'esp.1'))
        self.assertIsNotNone(alt._parse_match(event('UEFA Champions League'), 'uefa.champions'))
        self.assertIsNone(alt._parse_match(event(), 'new.abc'))

    def test_malformed_match_not_treated_as_live(self):
        for key, value in [('status','unknown'),('kickoff_utc','bad'),('id','xxx'),('home_team','')]:
            row=event();row[key]=value
            self.assertIsNone(alt._parse_match(row,'eng.1'))
        no_score=alt._parse_match(event(score=''), 'eng.1')
        self.assertEqual(no_score['state'],'in')
        self.assertIsNone(no_score['home']['score'])

    def test_non_esports_rejected(self):
        row=event(); row['sport']='basketball'
        self.assertIsNone(alt._parse_match(row,'eng.1'))


class ProviderFailoverTests(unittest.IsolatedAsyncioTestCase):
    async def test_espn_403_uses_real_score_fallback(self):
        obj=provider.FootballProvider(object(), 'eng.1')
        async def blocked(day):
            raise provider.ProviderError('HTTP 403 site.api.espn.com')
        async def backup(session, league):
            self.assertEqual(league,'eng.1')
            return [alt._parse_match(event(),'eng.1')]
        obj.matchday_scoreboard=blocked
        with patch.object(provider,'read_live_scores',backup):
            rows=await obj.live_fixtures(('20261205','20261206'))
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['state'],'in')

    async def test_slow_espn_does_not_block_independent_live(self):
        obj=provider.FootballProvider(object(), 'eng.1')
        async def blocking(day):
            await asyncio.sleep(30)
        async def backup(session,league):
            return [alt._parse_match(event(),'eng.1')]
        obj.matchday_scoreboard=blocking
        async def short_wait(awaitable,timeout):
            self.assertEqual(timeout,5.5)
            raise asyncio.TimeoutError()
        # Mock the bounded wait only, not a real 5.5s sleep.
        with patch.object(provider.asyncio,'wait_for',short_wait), patch.object(provider,'read_live_scores',backup):
            rows=await obj.live_fixtures(('20261205','20261206'))
        self.assertEqual(rows[0]['state'],'in')

    async def test_verified_espn_nonempty_skips_fallback(self):
        obj=provider.FootballProvider(object(),'eng.1')
        async def good(day): return [{'id':'123','state':'in'}]
        async def unused(*args): self.fail('fallback should not be fetched')
        obj.matchday_scoreboard=good
        with patch.object(provider,'read_live_scores',unused):
            self.assertEqual(len(await obj.live_fixtures(('20261205',))),1)

    async def test_two_failed_providers_preserve_clear_diagnostic(self):
        obj=provider.FootballProvider(object(),'eng.1')
        async def blocked(day): raise provider.ProviderError('HTTP 403')
        async def failed(*args): raise alt.LiveFallbackError('Live2Sport HTTP 503')
        obj.matchday_scoreboard=blocked
        with patch.object(provider,'read_live_scores',failed):
            with self.assertRaisesRegex(provider.ProviderError, 'Live2Sport HTTP 503'):
                await obj.live_fixtures(('20261205','20261206'))

    async def test_no_session_retains_original_espn_failure(self):
        obj=provider.FootballProvider(None,'eng.1')
        async def blocked(day): raise provider.ProviderError('HTTP 403')
        obj.matchday_scoreboard=blocked
        with self.assertRaisesRegex(provider.ProviderError,'HTTP 403'):
            await obj.live_fixtures(('20261205',))


class MultiLeagueSharedCacheTests(unittest.IsolatedAsyncioTestCase):
    async def test_independent_feed_matches_multiple_leagues_without_extra_request(self):
        payload={'ok':True,'matches':[event(),event('German Bundesliga',id=2),
                   event('Spanish LaLiga',id=3),event('UEFA Champions League',id=4)],
                 'meta':{'total_for_date':4}}
        fake_session=object()
        with patch.object(alt,'_get_daily',return_value=payload) as fetch:
            for league in ('eng.1','ger.1','esp.1','uefa.champions'):
                rows=await alt.read_live_scores(fake_session,league)
                self.assertEqual(len(rows),1)
            self.assertEqual(fetch.await_count,4)  # each calls shared backend cache method

    async def test_reconcile_calendar_and_livescore_without_duplicates(self):
        kickoff='2026-12-05T12:30:00+00:00'
        stored={'id':'fpl-123','league':'eng.1','kickoff':kickoff,'state':'pre',
                'home':{'id':'fpl-CHE','name':'Chelsea FC','logo':'https://example.org/che.png'},
                'away':{'id':'fpl-LIV','name':'Liverpool','logo':'https://example.org/liv.png'}}
        scored=alt._parse_match(event(),'eng.1')
        rows=adaptive_mod.merge_fixtures([stored],[scored])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['state'],'in')
        self.assertEqual(rows[0]['home']['logo'],stored['home']['logo'])
        self.assertEqual(rows[0]['home']['score'],2)
        self.assertEqual(rows[0]['source'],'live2sport')

    async def test_stale_prematch_does_not_override_existing_live_result(self):
        current=alt._parse_match(event(),'eng.1')
        prematch=alt._parse_match(event(status='prematch'), 'eng.1')
        rows=adaptive_mod.merge_fixtures([current],[prematch])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['state'],'in')

if __name__=='__main__': unittest.main()

class ScoreboardTransportTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        alt._CACHE.clear()
        alt._LAST_CALL=0.0
        class Response:
            status=200
            async def __aenter__(self): return self
            async def __aexit__(self,*args): return None
            async def json(self,**kwargs):
                return {'ok':True, 'matches':[event(),event('German Bundesliga',id=9)],
                        'meta': {'generated_utc':datetime.now(timezone.utc).isoformat(),
                                 'total_for_date':2}}
        class FakeSession:
            def __init__(self): self.calls=0
            def get(self,url,**kwargs):
                self.calls+=1
                assert url=='https://live2sport.com/api/v1/matches'
                assert kwargs['params']['limit']==250
                return Response()
        self.fake=FakeSession()

    async def test_one_request_is_shared_across_leagues(self):
        results=await asyncio.gather(
            alt.read_live_scores(self.fake,'eng.1'),
            alt.read_live_scores(self.fake,'ger.1'),
            alt.read_live_scores(self.fake,'eng.1'))
        self.assertEqual([len(x) for x in results],[1,1,1])
        self.assertEqual(self.fake.calls,1)
        self.assertTrue(results[0][0]['observed_at'])

    async def test_cache_hit_preserves_scores_until_next_refresh(self):
        first=await alt.read_live_scores(self.fake,'eng.1')
        second=await alt.read_live_scores(self.fake,'eng.1')
        self.assertEqual(first,second)
        self.assertEqual(self.fake.calls,1)

    async def test_unknown_new_competition_does_not_hit_network(self):
        with self.assertRaisesRegex(alt.LiveFallbackError,'Unsupported league mapping'):
            await alt.read_live_scores(self.fake,'arbitrary.new')
        self.assertEqual(self.fake.calls,0)
