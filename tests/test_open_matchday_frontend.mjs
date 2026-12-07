import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('custom_components/football_news/frontend/panel.js','utf8');
const elements=new Map();
class NodeMock {
 attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){},querySelector(){return null;}};return this.shadowRoot;}
 dispatchEvent(){return true;}
}
vm.runInNewContext(source,{
 HTMLElement:NodeMock,Event,Date,Intl,Map,Set,URL,console,
 customElements:{get:k=>elements.get(k),define:(k,v)=>elements.set(k,v)},
 document:{hidden:false,addEventListener(){},removeEventListener(){}},
 window:{addEventListener(){},removeEventListener(){}},
 setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){}
});
const panel=new (elements.get('football-news-panel'))();
const soon=new Date(Date.now()+86400000).toISOString();
const german={id:'omd-cf6',league:'ger.1',source:'open_matchday',state:'pre',kickoff:soon,
 home:{id:'omd-fcbayernmunchen',name:'FC Bayern München',short_name:'FC Bayern München',logo:''},
 away:{id:'omd-rbleipzig',name:'RB Leipzig',short_name:'RB Leipzig',logo:''}};
const idLogo='https://a.espncdn.com/i/teamlogos/soccer/500/132.png';
const idLogo2='https://a.espncdn.com/i/teamlogos/soccer/500/1159.png';
panel.data={admin:true,language:'vi',preferences:{clubs:[{id:'132',name:'Bayern Munich',league:'ger.1'}]},
 leagues:[{league_code:'ger.1',name:'Bundesliga',fixtures:[],
 standings:[{id:'132',name:'Bayern Munich',logo:idLogo},
            {id:'1159',name:'Leipzig',logo:idLogo2}]}]};
panel.locale='vi';panel.selectedLeague='ger.1';panel.tab='fixtures';
const html=panel.matches([german]);
assert.match(html,/500\/132\.png/,'Bayern crest resolved within Bundesliga');
assert.match(html,/500\/1159\.png/,'Leipzig crest resolved within Bundesliga');
assert.doesNotMatch(html,/data-detail="omd-/,'not an ESPN match ID');
assert.doesNotMatch(html,/data-match-star="omd-/,'cannot configure live notifications for mirror fixture');
assert.match(html,/Lịch dự phòng/,'independent schedule visibly labelled');
const star=panel.clubStar(german,german.home);
assert.match(star,/data-club="132"/,'synthetic team mapped to native ESPN favourite');
const noNative=panel.clubStar(german,german.away);
assert.match(noNative,/data-club="1159"/,'native ID resolved from same-league standings');
const fav=panel.previewFavouriteNext([german],[{id:'132',name:'Bayern Munich'}],'ger.1');
assert.match(fav,/favourite-next-fixture/);
assert.doesNotMatch(fav,/data-detail="omd-/,'overview does not open ESPN details with mirror id');
console.log('Open-matchday source, logos, favourite matching, non-ESPN safety: PASS');
