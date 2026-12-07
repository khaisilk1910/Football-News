/* Server-owned HA Store crest URLs accepted and isolated by competition. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const registered=new Map();
class HTMLElement {
  constructor(){this.isConnected=true;}
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;}};return this.shadowRoot;}
}
const ctx={HTMLElement,Event,Intl,Date,Map,Set,URL,console,
  document:{hidden:false},customElements:{get:k=>registered.get(k),define:(k,v)=>registered.set(k,v)},
  localStorage:{getItem(){return null},setItem(){}},sessionStorage:{getItem(){return null},setItem(){}}};
vm.runInNewContext(src,ctx,{filename:'panel.js'});
const p=new (registered.get('football-news-panel'))();
p.data={language:'vi',admin:false,preferences:{clubs:[],matches:[]},leagues:[
  {league_code:'fra.1',name:'Ligue 1',fixtures:[],standings:[]},
  {league_code:'ger.1',name:'Bundesliga',fixtures:[],standings:[]},
  {league_code:'bel.7',name:'Belgian league added later',fixtures:[],standings:[]}
]};
p.locale='vi';p.selectedLeague='fra.1';p.tab='fixtures';
p._hass={};p._logoPending=new Set(); p.render=()=>{};p.diagnostic=()=>{};
const logo='https://raw.githubusercontent.com/JoseArroyave/football-logos/refs/heads/main/logos/france/LOSC%20Lille.svg';
const lg2='https://raw.githubusercontent.com/JoseArroyave/football-logos/refs/heads/main/logos/belgium/Club%20Brugge.svg';
let calls=[];
p.request=async msg=>{
 calls.push(msg);
 if(msg.league==='fra.1')return {league:'fra.1',logos:{lille:logo},found:1,total:2,source:'updated'};
 if(msg.league==='bel.7')return {league:'bel.7',logos:{'club brugge':lg2},found:1,total:1,source:'ha_store'};
 return {league:msg.league,logos:{},found:0,total:1,source:'ha_store'};
};
const lille={id:'omd-1',name:'LOSC Lille',short_name:'Lille',logo:''};
const lens={id:'omd-2',name:'RC Lens',short_name:'Lens',logo:''};
const fixture={id:'omd-game',league:'fra.1',league_name:'Ligue 1',home:lille,away:lens,state:'pre',kickoff:'2026-12-06T15:00:00Z'};
await p.loadTeamLogos('fra.1',[fixture]);
assert.equal(calls.length,1);
assert.equal(p.resolveFixtureTeam('fra.1',lille).logo,logo);
assert.match(p.matches([fixture]),/LOSC%20Lille\.svg/);
assert.equal(p.resolveFixtureTeam('ger.1',lille).logo,'','no cross-league crest');
p.selectedLeague='bel.7';
const belgian={name:'Club Brugge',logo:''};
await p.loadTeamLogos('bel.7',[{home:belgian,away:{name:'Other'}}]);
assert.equal(p.resolveFixtureTeam('bel.7',belgian).logo,lg2);
assert.equal(p.resolveFixtureTeam('fra.1',{name:'Club Brugge'}).logo,'');
p.logoCache['fra.1'].logos.lens='https://evil.example/logo.svg';
assert.equal(p.resolveFixtureTeam('fra.1',lens).logo,'','reject external crest');
console.log('HA Store logos: independent multi-league discovery, SVG allowlist, alias and league isolation: PASS');
