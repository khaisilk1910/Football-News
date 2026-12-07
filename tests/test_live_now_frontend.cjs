'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
let Panel;
class HTMLElement {constructor(){this.isConnected=false;}attachShadow(){this.shadowRoot={innerHTML:'',querySelector(){return null;},querySelectorAll(){return [];},addEventListener(){}};return this.shadowRoot;}}
const ctx=vm.createContext({HTMLElement,URL,Date,Intl,Map,Set,Event,
 console:{info(){},debug(){},warn(){},error(){}},setTimeout,clearTimeout,
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 customElements:{get(){return Panel;},define(name,ctor){Panel=ctor;}}});
vm.runInContext(source,ctx,{filename:'panel.js'});
(async()=>{
 const panel=new Panel();
 panel.isConnected=true;
 panel.tab='live';
 panel.selectedLeague='eng.1';
 panel.data={leagues:[{league_code:'eng.1',fixtures:[],attempted:true,errors:[]}],preferences:{clubs:[],matches:[]}};
 panel._hass={callWS:()=>{}};
 let reloads=0, messages=[];
 panel.load=async()=>{reloads++};
 panel.render=()=>{};
 panel.request=async msg=>{messages.push(msg);return {league:'eng.1',checked:1,total:1,errors:[]}};
 await panel.loadLiveNow();
 assert.equal(messages.length,1);
 assert.equal(messages[0].type,'football_news/live_now');
 assert.equal(messages[0].league,'eng.1');
 assert.equal(reloads,1);
 await panel.loadLiveNow();
 assert.equal(messages.length,1,'fast repeat must not flood provider');
 await panel.loadLiveNow({force:true});
 assert.equal(messages.length,2);
 panel.request=async()=>{throw Error('ESPN 429')};
 await panel.loadLiveNow({force:true});
 assert.match(panel._liveError,/ESPN 429/);
 assert.equal(reloads,2,'failure does not replace last shared HA snapshot');
 console.log('PASS Live view triggers HA-owned probe, throttles, preserves cache');
})().catch(err=>{console.error(err);process.exitCode=1});
