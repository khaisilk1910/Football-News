'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
let Panel;
class HTMLElement {constructor(){this.isConnected=false;}attachShadow(){this.shadowRoot={innerHTML:'',querySelector(){return null;},querySelectorAll(){return [];},addEventListener(){}};return this.shadowRoot;}}
const ctx=vm.createContext({HTMLElement,URL,Date,Intl,Map,Set,Event,
 console:{info(){},debug(){},warn(){},error(){}},setTimeout,clearTimeout,
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 customElements:{get(){return Panel;},define(_,ctor){Panel=ctor;}}});
vm.runInContext(code,ctx,{filename:'panel.js'});
const panel=new Panel();
panel.data={admin:true,leagues:[],preferences:{matches:[],clubs:[]}};
panel.enrichFixture=item=>item;
panel.date=()=>"05-12";
panel.status=()=>"Trực tiếp";
panel.clubStar=()=>"";
panel.prefs=()=>({matches:[],clubs:[]});
const match={id:'live2sport-19',source:'live2sport',league:'eng.1',state:'in',
 kickoff:new Date().toISOString(),observed_at:new Date().toISOString(),
 home:{name:'Chelsea',score:2},away:{name:'Liverpool',score:1},status:"71'"};
const html=panel.matches([match]);
assert.match(html,/Live2Sport/);
assert.match(html,/2 : 1/);
assert.doesNotMatch(html,/data-detail=/,'must not send external game ID to ESPN detail');
assert.doesNotMatch(html,/data-match-star=/,'must not create ESPN notifications from independent ID');
console.log('PASS independent Live cards label score source, no fake ESPN detail/notifications');
