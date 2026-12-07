'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const elements=new Map();
class HTMLElement {
  constructor(){this.isConnected=false;}
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];}};return this.shadowRoot;}
}
const ctx=vm.createContext({HTMLElement,Event,Intl,Date,Set,Map,URL,
 console:{log(){},info(){},debug(){},warn(){},error(){}},
 setTimeout,clearTimeout,document:{hidden:false,addEventListener(){},removeEventListener(){}},
 customElements:{get:id=>elements.get(id),define:(id,cls)=>elements.set(id,cls)}});
vm.runInContext(src,ctx,{filename:'panel.js'});
const Panel=elements.get('football-news-panel');
const leagueRows=Array.from({length:9},(_,i)=>({
 league_code:`league.${i}`,name:`League ${i}`,entry_id:`entry-${i}`,ready:true,
 runtime_loaded:true,attempted:true,errors:[],updated_at:{fixtures:'2026-12-05T00:00:00Z'},
 fixtures:[{id:`event-${i}`,round:10,state:'pre',kickoff:`2026-12-${String(i+10).padStart(2,'0')}T12:00:00Z`,
 home:{name:`Home ${i}`},away:{name:`Away ${i}`}}],standings:[],news:[],
}));
const panel=new Panel();
panel.isConnected=true;
panel.tab='fixtures';
panel.selectedLeague='all';
panel.monthValue='2026-12';
panel.data={leagues:leagueRows,preferences:{clubs:[],matches:[]},language:'vi'};
const fixtures=panel.merged().fixtures;
assert.equal(fixtures.length,9);
assert.ok(panel.fixtureRounds(fixtures).length>=2,'all competitions group by UTC week, not a shared round number');
panel.render();
assert.match(panel.shadowRoot.innerHTML,/event-0|Home 0/,'month cache is visible before WS refresh');
let requests=[];
let failRemote=false;
panel._hass={callWS:async message=>{
 requests.push(message);
 if(message.type!=='football_news/fixtures_month')return {};
 if(failRemote)throw Error('ESPN 503');
 return {month:message.month,league:message.league,source:'ha_store',cached_only:true,
   fixtures:fixtures,total:fixtures.length,errors:[],partial:false};
}};
(async()=>{
 await panel.loadFixturesMonth({cachedOnly:true});
 assert.equal(requests.length,1);
 assert.equal(requests[0].cached_only,true);
 assert.equal(panel.monthData.fixtures.length,9);
 assert.equal(panel.monthData.source,'ha_store');
 failRemote=true;
 await panel.loadFixturesMonth();
 assert.equal(panel.monthData.fixtures.length,9,'failed ESPN request retains HA snapshot');
 assert.equal(panel.monthData.partial,true);
 assert.equal(panel.monthData.error,false,'valid saved matches are not discarded on network failure');
 assert.match(panel.shadowRoot.innerHTML,/ESPN 503/,'source failure disclosed');
 panel.monthValue='2027-01';
 panel.render();
 assert.doesNotMatch(panel.shadowRoot.innerHTML,/Nguồn: HA Store · 2026-12/,'old month must not masquerade as new month');
 console.log('PASS: 9 leagues, correct weekly groups, HA first paint, ESPN fallback, month isolation');
})().catch(error=>{console.error(error);process.exitCode=1;});
