'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
let Panel;
let inserted=false, removed=false, selected=false, copied=false;
class HTMLElement {attachShadow(){this.shadowRoot={addEventListener(){},innerHTML:'',querySelectorAll(){return [];}};return this.shadowRoot;}}
const doc={hidden:false,addEventListener(){},removeEventListener(){},
 body:{appendChild(field){inserted=true;assert.match(field.value,/Football News frontend/);}},
 createElement(){return {value:'',style:{},setAttribute(){},select(){selected=true;},remove(){removed=true;}}},
 execCommand(command){copied=command==='copy';return copied;}};
const ctx=vm.createContext({HTMLElement,URL,Date,Intl,Map,Set,Event,document:doc,setTimeout,clearTimeout,
 console:{info(){},debug(){},warn(){},error(){}},customElements:{get(){return Panel;},define(name,cls){Panel=cls;}}});
vm.runInContext(fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8'),ctx);
(async()=>{
 const panel=new Panel();panel.render=()=>{};
 const item={dataset:{copyDiagnostics:''}};
 const target={closest(selector){return selector.includes('[data-copy-diagnostics]')?item:null;}};
 await panel._click({target});
 assert.ok(inserted&&removed&&selected&&copied,'HTTP LAN clipboard fallback should work');
 assert.ok(panel._diagEvents.some(line=>line.includes('log_copied')));
 console.log('PASS clipboard copy fallback on HTTP LAN');
})().catch(error=>{console.error(error);process.exitCode=1});
