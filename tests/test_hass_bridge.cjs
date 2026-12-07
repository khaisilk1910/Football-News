'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const panelSource = fs.readFileSync(process.env.FN_PANEL_SOURCE || path.join(__dirname, '../custom_components/football_news/frontend/panel.js'), 'utf8');

function createPanel({preUpgrade = false, hostHass = true, initialHass = undefined} = {}) {
  const events = [];
  const response = {leagues:[],backend_version:'test',recovery_status:{store_pending:false}};
  const connection = {
    sendMessagePromise: async message => { events.push(message.type); return response; },
    subscribeEvents: async () => () => {},
  };
  const hass = {connection,callWS: async message => {events.push(message.type);return response;}};
  const host = {hass:hostHass ? hass : null};
  class HTMLElement {
    constructor() {
      this.isConnected = false;
      if (preUpgrade) Object.defineProperty(this, 'hass', {
        value:initialHass === undefined ? hass : initialHass,
        writable:true, configurable:true, enumerable:true,
      });
    }
    attachShadow() {this.shadowRoot={addEventListener:()=>{},querySelector:()=>null,querySelectorAll:()=>[]};}
    closest(selector) {return selector==='ha-panel-custom'?host:null;}
  }
  const registered = new Map();
  const context = vm.createContext({
    HTMLElement, customElements:{get:tag=>registered.get(tag),define:(tag,cls)=>registered.set(tag,cls)},
    setTimeout,clearTimeout, setInterval:()=>1, clearInterval:()=>{},
    console:{log(){},warn(){},error(){},debug(){},info(){}},
    document:{hidden:false,addEventListener(){},removeEventListener(){}},
    window:{addEventListener(){},removeEventListener(){}},
  });
  vm.runInContext(panelSource,context,{filename:'panel.js'});
  const Panel = registered.get('football-news-panel');
  assert.ok(Panel);
  Panel.prototype.render = function(){};
  const panel = new Panel();
  return {panel,host,hass,events,connection};
}

async function run() {
  {
    const {panel,hass,events} = createPanel({preUpgrade:true});
    panel.recoverHassFromHost();
    assert.equal(panel._hass,hass,'pre-upgrade own .hass must migrate into _hass');
    assert.equal(Object.hasOwn(panel,'hass'),false,'shadowed .hass own property must be removed');
    assert.equal(panel.hass,hass,'getter exposes recovered HA session');
    await panel.request({type:'football_news/data'});
    assert.deepEqual(events,['football_news/data']);
    assert.equal(panel.diagnosticText().includes('hass: true'),true);
  }
  {
    const {panel,hass,events} = createPanel({preUpgrade:true,hostHass:false});
    panel.recoverHassFromHost();
    assert.equal(panel._hass,hass,'pre-upgrade own .hass must restore even without host .hass');
    await panel.request({type:'football_news/data'});
    assert.deepEqual(events,['football_news/data']);
  }
  {
    const {panel,hass,events} = createPanel({preUpgrade:true,hostHass:false,initialHass:null});
    panel.setProperties({hass});
    assert.equal(panel._hass,hass,'setProperties must not be shadowed by own .hass');
    await panel.request({type:'football_news/data'});
    assert.deepEqual(events,['football_news/data']);
  }
  {
    const {panel,hass,events} = createPanel();
    panel.hass=hass;
    assert.equal(panel._hass,hass,'ordinary setter still works');
    await panel.request({type:'football_news/data'});
    assert.deepEqual(events,['football_news/data']);
  }
  {
    const {panel,hass,events} = createPanel({preUpgrade:true});
    panel.isConnected = true;
    panel.connectedCallback();
    await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(panel._hass,hass,'first connectedCallback must deliver HA session');
    assert.equal(events.includes('football_news/data'),true,'first open must send HA Store WS request');
    panel.isConnected = false;
    panel.disconnectedCallback();
  }
  {
    const {panel,hass,connection,host,events} = createPanel({preUpgrade:true});
    panel.isConnected = true;
    panel.connectedCallback();
    await new Promise(resolve=>setTimeout(resolve,0));
    const nextConnection = {...connection};
    const nextHass = {...hass, connection:nextConnection};
    host.hass = nextHass;
    panel.recoverHassFromHost();
    assert.equal(panel._hass,nextHass,'host reconnect refreshes internal HA session');
    assert.equal(panel._observedConnection,nextConnection,'new WebSocket is observed');
    assert.equal(panel.hass,nextHass,'current HA session available through getter');
    panel.isConnected = false;
    panel.disconnectedCallback();
  }
  {
    const {panel,host,hass} = createPanel({hostHass:false});
    panel.setProperties({hass, narrow:true});
    assert.equal(panel._hass,hass,'batch HA injection works even without host recovery');
    assert.equal(panel._narrow,true,'batch keeps normal HA narrow display property');
  }
  console.log('PASS: 7 hass bridge / initial-load regressions');
}
run().catch(err=>{console.error(err);process.exitCode=1;});
