import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const elements=new Map();
class NodeMock {
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;}};return this.shadowRoot;}
  dispatchEvent(){return true;}
}
const ctx={HTMLElement:NodeMock,Event,Date,Intl,Map,Set,URL,console,
 customElements:{get:n=>elements.get(n),define:(n,c)=>elements.set(n,c)},
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 window:{addEventListener(){},removeEventListener(){}},
 setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}};
vm.runInNewContext(code,ctx);
const Panel=elements.get('football-news-panel');
const current=new Date();
const month=(n=0)=>{const d=new Date(current.getFullYear(),current.getMonth()+n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
const kickoff=(n=0,day=10)=>new Date(current.getFullYear(),current.getMonth()+n,day,12,30).toISOString();
const teams=[
 {id:'363',name:'Chelsea',short_name:'CHE',logo:'https://a.espncdn.com/i/teamlogos/soccer/500/363.png'},
 {id:'364',name:'Liverpool',short_name:'LIV',logo:'https://a.espncdn.com/i/teamlogos/soccer/500/364.png'},
 {id:'360',name:'Manchester United',short_name:'MUN',logo:'https://a.espncdn.com/i/teamlogos/soccer/500/360.png'},
];
const fav=[{id:'363',name:'Chelsea',league:'eng.1'}, {id:'364',name:'Liverpool',league:'eng.1'}];
const make=(suffix,offset,day,home='CHE',away='LIV')=>({
 id:`fpl-${suffix}`,league:'eng.1',source:'fpl_mirror',state:'pre',kickoff:kickoff(offset,day),
 home:{id:`fpl-${home}`,name:home==='CHE'?'Chelsea':'Manchester United',short_name:home,logo:''},
 away:{id:`fpl-${away}`,name:away==='LIV'?'Liverpool':'Chelsea',short_name:away,logo:''}
});
const monthData={
 [month(0)]:[make('now',0,current.getDate()+2<=28?current.getDate()+2:28)],
 [month(1)]:[make('next',1,10,'MUN','LIV')],
};
const requests=[];
const server=async cmd=>{requests.push(cmd);if(cmd.type==='football_news/fixtures_month')return {
  league:cmd.league,month:cmd.month,fixtures:monthData[cmd.month]||[],source:'ha_store_fpl',errors:[]};
  return {leaders:[]};
};
function app(league='eng.1'){
 const p=new Panel();p.data={language:'vi',admin:true,
  preferences:{clubs:fav},leagues:[
   {league_code:'eng.1',name:'Premier League',fixtures:[],standings:teams,news:[]},
   {league_code:'esp.1',name:'LaLiga',fixtures:[],standings:[{id:'900',name:'Chelsea',logo:'https://example.com/foreign.png'}],news:[]},
  ]};p.locale='vi';p.selectedLeague=league;p.tab='overview';p.isConnected=true;
 p._hass={callWS:server};return p;
}
const p=app();
assert.match(p.overviewCards(p.merged()),/Đang kiểm tra lịch HA Store/,'show hydration instead of falsely claiming no favourite fixtures');
await p.loadOverviewCalendar();
assert.equal(requests.filter(x=>x.type==='football_news/fixtures_month').length,2,'only selected league and two HA Store months');
assert.ok(requests.every(x=>x.cached_only===true),'never contact ESPN when months are saved');
const html=p.overviewCards(p.merged());
assert.ok(html.includes('Chelsea')&&html.includes('Liverpool'));
assert.ok(html.includes('https://a.espncdn.com/i/teamlogos/soccer/500/363.png'));
assert.ok(html.includes('https://a.espncdn.com/i/teamlogos/soccer/500/364.png'));
assert.doesNotMatch(html,/foreign\.png/,'no logos are borrowed from other competitions');
assert.ok(html.includes('favourite-next-fixture'),'FPL club name is associated with stored ESPN favourite ID');
assert.doesNotMatch(html,/data-detail="fpl-/,'FPL match ID never triggers ESPN match detail');
const fixtureHtml=p.matches([monthData[month(0)][0]]);
assert.match(fixtureHtml,/500\/363\.png/,'full fixture card uses the real Chelsea crest');
assert.match(fixtureHtml,/500\/364\.png/,'full fixture card uses the real Liverpool crest');
assert.doesNotMatch(fixtureHtml,/data-detail="fpl-/);
assert.match(p.clubStar(monthData[month(0)][0],monthData[month(0)][0].home),/data-club="363"/,'FPL star uses actual saved ESPN ID');
await p.loadOverviewCalendar();
assert.equal(requests.length,2,'repeat renders do not repeat HA Store I/O');
const second=app();await second.loadOverviewCalendar();
assert.match(second.overviewCards(second.merged()),/500\/364\.png/,'a second device independently reads the shared HA Store');
assert.equal(requests.length,4);
const pOther=app('esp.1');await pOther.loadOverviewCalendar();
assert.equal(requests.length,8,'invalid league months are retried only once on demand');
assert.doesNotMatch(pOther.overviewCards(pOther.merged()),/fpl-next/,'FPL matches cannot leak into LaLiga');
assert.doesNotMatch(pOther.overviewCards(pOther.merged()),/fpl-now/,'wrong-competition fixtures are ignored');
// When only next month's cache contains matches, the current month can be
// filled on demand while the next month is still restored from HA Store.
const remote=[];
const missing=app();missing.overviewMonthCache={};missing.request=async cmd=>{remote.push(cmd);if(cmd.cached_only)return {fixtures:[],source:'none'};return {fixtures:[make('new',0,25)],source:'fpl_mirror'};};
await missing.loadOverviewCalendar();
assert.equal(remote.length,4);
assert.equal(remote.filter(x=>x.cached_only===true).length,2);
assert.match(missing.overviewCards(missing.merged()),/Chelsea/,'on-demand fallback fills the overview when HA Store has no month');
console.log('Overview HA Store favourites + FPL IDs + same-league badges: PASS');
