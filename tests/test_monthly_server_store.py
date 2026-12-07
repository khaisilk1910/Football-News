"""Month storage is per HA config-entry and shared across frontend devices."""
import importlib.util
import sys
import types
import unittest
from pathlib import Path
from test_provider_fallback import provider

modname = '_football_news_provider_fixture.month_cache'
if modname not in sys.modules:
    # Most component unit tests execute without the full Home Assistant app.
    # Supply only the Home Assistant storage import used by this helper.
    for name in ('homeassistant', 'homeassistant.helpers', 'homeassistant.helpers.storage'):
        sys.modules.setdefault(name, types.ModuleType(name))
    sys.modules['homeassistant.helpers.storage'].Store = lambda *args: None
    spec = importlib.util.spec_from_file_location(modname,
        Path(__file__).resolve().parents[1] / 'custom_components' / 'football_news' / 'month_cache.py')
    module = importlib.util.module_from_spec(spec)
    sys.modules[modname] = module
    spec.loader.exec_module(module)
module = sys.modules[modname]


class MemoryStore:
    db = {}
    def __init__(self, hass, version, key):
        self.key = key
    async def async_load(self):
        return self.db.get(self.key)
    async def async_save(self, value):
        self.db[self.key] = value


class Tests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        MemoryStore.db = {}
        self.old_store, module.Store = module.Store, MemoryStore
        self.hass = types.SimpleNamespace(data={})
    async def asyncTearDown(self):
        module.Store = self.old_store

    async def test_first_device_saves_second_reads_same_hass_store(self):
        row = {'id':'fpl-134', 'league':'eng.1', 'source':'fpl_mirror',
               'kickoff':'2026-12-05T12:30:00+00:00', 'state':'pre'}
        await module.save_month(self.hass, 'entry-one', 'eng.1', '2026-12', [row])
        self.assertEqual(await module.read_month(self.hass, 'entry-one', 'eng.1', '2026-12'), [row])
        self.assertEqual(await module.read_month(self.hass, 'entry-two', 'eng.1', '2026-12'), [])
        self.assertEqual(await module.read_month(self.hass, 'entry-one', 'eng.1', '2027-01'), [])

    async def test_cached_live_state_cannot_be_replayed_as_live(self):
        row = {'id':'x', 'league':'eng.1', 'kickoff':'2026-12-05T12:30:00+00:00', 'state':'in'}
        await module.save_month(self.hass, 'entry-one', 'eng.1', '2026-12', [row])
        items = await module.read_month(self.hass, 'entry-one', 'eng.1', '2026-12')
        self.assertEqual(items[0]['state'], 'unknown')
        self.assertNotEqual(items[0]['status'], 'Live')

    async def test_reject_wrong_league_month_schema(self):
        self.assertEqual(module._valid({'schema':1,'month':'2026-12','league':'eng.1',
                          'fixtures':[{'id':'a','league':'esp.1','kickoff':'2026-12-05'}]},
                          'eng.1','2026-12'), [])
        self.assertEqual(module._valid({'schema':2,'month':'2026-12','league':'eng.1',
                          'fixtures':[]},'eng.1','2026-12'), [])


if __name__ == '__main__':
    unittest.main()
