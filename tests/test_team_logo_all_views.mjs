import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const elements=new Map();
class HTMLElement {constructor(){this.isConnected=true;} attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;}};return this.shadowRoot;}}
const ctx={HTMLElement,Event,Date,Intl,Map,Set,URL,console,
 document:{hidden:false},customElements:{get:n=>elements.get(n),define:(n,cls)=>elements.set(n,cls)}};
vm.runInNewContext(source,ctx);
const panel=new (elements.get('football-news-panel'))();
panel._hass={};panel.locale='vi';panel.tab='overview';panel.selectedLeague='all';panel.diagnostic=()=>{};panel.render=()=>{};
const crest=n=>`https://a.espncdn.com/i/teamlogos/soccer/500/${n}.png`;
const leagues=Array.from({length:12},(_,n)=>({league_code:`test.${n}`,name:`League ${n}`,fixtures:[],standings:[]}));
panel.data={language:'vi',preferences:{clubs:[],matches:[]},leagues};
const incoming=leagues.map((row,i)=>({league:row.league_code,home:{name:`Alpha ${i}`},away:{name:`Beta ${i}`},id:`match-${i}`,state:'pre',kickoff:'2026-12-09T21:00:00Z'}));
const requested=[];
panel.request=async msg=>{requested.push(msg.league);return {league:msg.league,logos:{},found:0,total:2,source:'ha_store'};};
await panel.loadVisibleTeamLogos(incoming);
assert.equal(requested.length,12,'more than nine configured competitions must be checked');
assert.equal(new Set(requested).size,12,'no repeated requests per competition');
panel.logoCache={'uefa.champions':{logos:{roma:crest('123')},checkedAt:Date.now(),requested:new Set(['roma'])}};
panel.selectedLeague='uefa.champions';
const upcoming={id:'e-1',league:'uefa.champions',home:{name:'Roma'},away:{name:'Sporting CP'},kickoff:'2026-12-09T21:00:00Z',state:'pre'};
assert.match(panel.previewGames([upcoming]),/\/500\/123\.png/,'overview fixtures use same crest resolver');
assert.match(panel.previewFixture(upcoming),/\/500\/123\.png/,'favourite preview uses same crest resolver');
assert.match(panel.matches([upcoming]),/\/500\/123\.png/,'fixture/live/results cards use same crest resolver');
assert.match(panel.matches([upcoming]),/fn-badge-image-fallback/,'missing independent crest uses neutral graphic');
assert.equal(panel.resolveFixtureTeam('uefa.champions',{name:'Roma',logo:'https://bad.example/x.png'}).logo,crest('123'));
console.log('All configured leagues, overview, fixtures, live, results, safe fallback: PASS');
