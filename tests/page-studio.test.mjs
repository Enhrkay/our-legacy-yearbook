import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import adminHandler from '../api/admin.js';
import {createSession} from '../lib/backend.js';

const src=readFileSync(new URL('../assets/page-order.js',import.meta.url),'utf8');
const scope={window:{}};vm.runInNewContext(src,scope);
const {build,validSlot}=scope.window.OurLegacyPageOrder;
const p1={id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'};
const p2={id:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'};
const page=(id,placement,sortOrder=1)=>({id,placement,sortOrder,published:true,pageType:'leadership'});

test('coordinator pages interleave with cover, opening, named scholars and closing',()=>{
 const sequence=build([p1,p2],[page('first','afterCover'),page('leadership','afterOpening'),page('between','afterScholar:'+p1.id),page('end','afterClosing')]);
 assert.equal(JSON.stringify(sequence.map(s=>s.kind==='custom'?s.page.id:s.kind)),JSON.stringify(['cover','first','opening','leadership','scholar','between','scholar','closing','end']));
});
test('unpublished drafts and invalid placements never enter the public book',()=>{
 const output=build([p1],[{...page('draft','afterCover'),published:false},page('bad','script:alert(1)'),page('good','beforeClosing')]);
 assert.equal(JSON.stringify(output.map(x=>x.kind==='custom'?x.page.id:x.kind)),JSON.stringify(['cover','opening','scholar','good','closing']));
 assert.equal(validSlot('afterScholar:'+p1.id),true);
 assert.equal(validSlot('afterScholar:..'),false);
});
test('multiple pages with the same placement retain coordinator-selected order',()=>{
 const result=build([],[page('last','afterOpening',4),page('first','afterOpening',1)]).filter(x=>x.kind==='custom');
 assert.equal(result.map(x=>x.page.id).join(','),'first,last');
});
test('book, print and PDF all use the same page ordering helper',()=>{
 const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
 const pdf=readFileSync(new URL('../assets/pdf-export.js',import.meta.url),'utf8');
 assert.match(app,/window\.OurLegacyPageOrder\.build\(ps,state\.pages\)/);
 assert.match(app,/window\.OurLegacyPageOrder\.build\(state\.profiles,state\.pages\)/);
 assert.match(pdf,/window\.OurLegacyPageOrder\.build\(approved,customPages\)/);
 assert.match(app,/function renderAlbumCustom\(/);
 assert.match(pdf,/function pageLeadership\(/);
 assert.match(pdf,/function pageEditorial\(/);
});
const originalFetch=global.fetch;
process.env.APPS_SCRIPT_URL='https://example.test/exec';
process.env.APPS_SCRIPT_SECRET='long-secret';
process.env.ADMIN_PASSWORD='coordinator-password';
process.env.ADMIN_SESSION_SECRET='long-coordinator-session-secret';
const headers=()=>({cookie:'fut_yearbook_admin='+createSession(),origin:'http://localhost:3000',host:'localhost:3000'});
const res=()=>({code:0,setHeader(){return this;},status(c){this.code=c;return this;},json(v){this.data=v;return this;}});
test('page creation requires the coordinator cookie and rejects unsafe placement',async()=>{
 const base={method:'POST',body:{action:'savePage',edition:'phd-2025-2026',pageType:'leadership',title:'Academic Leadership',placement:'afterOpening'}};
 let r=res();await adminHandler({...base,headers:{origin:'http://localhost:3000',host:'localhost:3000'}},r);assert.equal(r.code,401);
 r=res();await adminHandler({...base,headers:headers(),body:{...base.body,placement:'javascript:alert(1)'}},r);assert.equal(r.code,400);
});
test('coordinator may create and publish a leadership page for one edition',async()=>{
 let payload;
 global.fetch=async(_url,opt)=>({ok:true,json:async()=>{payload=JSON.parse(opt.body);return {ok:true,id:'cccccccc-cccc-cccc-cccc-cccccccccccc'};}});
 try{
  const r=res();await adminHandler({method:'POST',headers:headers(),body:{action:'savePage',edition:'masters-2025-2026',pageType:'leadership',title:'  Academic Leadership  ',placement:'afterOpening',published:true,deanName:'The Dean',deanRole:'Dean of SSTE',hodName:'Department Head',pgName:'PG Coordinator'}},r);
  assert.equal(r.code,200);assert.equal(payload.action,'savePage');assert.equal(payload.edition,'masters-2025-2026');assert.equal(payload.title,'Academic Leadership');assert.equal(payload.published,true);
  assert.ok(!('photoBase64' in payload));
 }finally{global.fetch=originalFetch;}
});
test('image uploads are isolated behind admin authentication and constrained to valid slots',async()=>{
 const b={action:'setPagePhoto',edition:'phd-2025-2026',id:'cccccccc-cccc-cccc-cccc-cccccccccccc',slot:'matricNo',photoBase64:'A'.repeat(2400)};
 const r=res();await adminHandler({method:'POST',headers:headers(),body:b},r);assert.equal(r.code,400);
});
test('Apps Script has additive YearbookPages sheet and edition-limited image permissions',()=>{
 const gs=readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8');
 new vm.Script(gs);
 assert.match(gs,/const YB_PAGES='YearbookPages'/);
 assert.match(gs,/p\.editionKey===q\.edition/);
 assert.match(gs,/ybEdition_\(q\.edition\)\.published==='true'/);
 assert.match(gs,/function ybSetPagePhoto_/);
 assert.match(gs,/function initialiseYearbook\(\)\{ybSheet_\(\);ybEditionSheet_\(\);ybPagesSheet_\(\)/);
});
