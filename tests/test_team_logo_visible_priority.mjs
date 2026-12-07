import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const registry=new Map();
class Element { constructor(){this.isConnected=true;} attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;}};return this.shadowRoot;} }
const ctx={HTMLElement:Element,Event,Intl,Date,Map,Set,URL,console,
 document:{hidden:false},customElements:{get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)}};
vm.runInNewContext(src,ctx);
const p=new (registry.get('football-news-panel'))();
p.selectedLeague='uefa.champions';p.tab='fixtures';p.locale='vi';p._hass={};
p.diagnostic=()=>{};p.render=()=>{};
const old=Array.from({length:100},(_,i)=>({home:{name:`Old home ${i}`},away:{name:`Old away ${i}`}}));
p.data={language:'vi',admin:false,preferences:{clubs:[],matches:[]},leagues:[{
 league_code:'uefa.champions',name:'Champions League',standings:[],fixtures:old}]};
let wanted=[];
const url='https://raw.githubusercontent.com/JoseArroyave/football-logos/refs/heads/main/logos/italy/Roma.svg';
p.request=async msg=>{wanted=msg.names;return {league:msg.league,logos:{roma:url},found:1,total:2,source:'ha_store'};};
const match={id:'omd-x',league:'uefa.champions',home:{name:'Roma',logo:''},away:{name:'Sporting CP',logo:''},state:'pre',kickoff:'2026-12-09T03:00:00Z'};
await p.loadTeamLogos('uefa.champions',[match]);
assert.ok(wanted.includes('Roma') && wanted.includes('Sporting CP'),'prioritize currently viewed clubs');
assert.equal(p.resolveFixtureTeam('uefa.champions',{name:'AS Roma'}).logo,url,'backend and frontend aliases agree');
assert.equal(p.resolveFixtureTeam('eng.fa',{name:'Roma'}).logo,'','no cross-league contamination');
assert.equal(p.resolveFixtureTeam('uefa.champions',{name:'Roma',logo:'https://evil.example/fake.png'}).logo,url,'unsafe direct logo discarded');
assert.match(p.matches([match]),/\/italy\/Roma.svg/);
assert.match(p.matches([match]),/fn-badge-image-fallback/,'missing verified logo clearly shown as a neutral symbol');
console.log('Visible club priority, aliases, safety, international cup and neutral badge: PASS');
