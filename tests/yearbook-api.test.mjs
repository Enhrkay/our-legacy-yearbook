import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {editionOf,validEdition,hashToken,createSession,TECHNOLOGY_OPTIONS,validProfile,profileFields} from '../lib/backend.js';
import publicHandler from '../api/public.js';
import submitHandler from '../api/submit.js';
import editHandler from '../api/edit.js';
import adminHandler from '../api/admin.js';

function response(){return {code:0,headers:{},setHeader(k,v){this.headers[k]=v;return this;},status(code){this.code=code;return this;},json(payload){this.data=payload;return this;}};}
const originalFetch=global.fetch;
process.env.APPS_SCRIPT_URL='https://example.com/exec';
process.env.APPS_SCRIPT_SECRET='long-random-secret';
process.env.ADMIN_PASSWORD='some-long-private-password';
process.env.ADMIN_SESSION_SECRET='some-other-very-long-secret';
function interceptBackend(fn){global.fetch=async(_url,options)=>({ok:true,json:async()=>fn(JSON.parse(options.body))});}

 test('edition IDs validate and never confuse PhD with Master’s',()=>{
  assert.ok(validEdition('phd-2025-2026'));assert.ok(validEdition('masters-2026-2027'));
  assert.equal(validEdition('masters-2025-2028'),false);
  assert.equal(editionOf('unknown'),'phd-2025-2026');
 });
 test('public endpoint forwards the selected edition',async()=>{
  let seen;interceptBackend(b=>{seen=b;return {ok:true,edition:b.edition,profiles:[],coverFileId:null};});
  const res=response();await publicHandler({method:'GET',query:{edition:'masters-2025-2026'}},res);
  assert.equal(res.code,200);assert.equal(seen.edition,'masters-2025-2026');assert.equal(seen.secret,process.env.APPS_SCRIPT_SECRET);
 });
 test('submission is tagged only to chosen programme and session',async()=>{
  let seen;interceptBackend(b=>{seen=b;return {ok:true,id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'};});
  const base={method:'POST',headers:{origin:'http://localhost:3000',host:'localhost:3000'},body:{edition:'masters-2025-2026',website:'',startedAt:Date.now()-60000,fullName:'Sample Student',matricNo:'MAT/123',workplace:'University',technologyOption:'Electrical and Electronics Technology',message:'We share a wonderful journey.',consentPublic:true,consentPrint:true,photoBase64:'A'.repeat(2100)}};
  let res=response();await submitHandler(base,res);assert.equal(res.code,200);assert.equal(seen.edition,'masters-2025-2026');
  res=response();await submitHandler({...base,body:{...base.body,edition:'phd-2025-2026'}},res);assert.equal(res.code,200);assert.equal(seen.edition,'phd-2025-2026');
 });
 test('coordinator can issue one-time correction link without storing the token raw',async()=>{
  let seen;interceptBackend(b=>{seen=b;return {ok:true};});
  const token=createSession();const res=response();
  await adminHandler({method:'POST',headers:{cookie:`fut_yearbook_admin=${token}`,host:'localhost:3000',origin:'http://localhost:3000'},body:{action:'createEditLink',id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}},res);
  assert.equal(res.code,200);assert.ok(res.data.token.length>30);assert.equal(seen.action,'createEditLink');assert.equal(seen.editHash,hashToken(res.data.token));assert.ok(!JSON.stringify(seen).includes(res.data.token));
 });
 test('private corrections send a SHA-256 digest, not a link secret, to Apps Script',async()=>{
  let seen;interceptBackend(b=>{seen=b;return {ok:true,profile:{id:b.id}};});
  const raw='SomeVeryLongCorrectionTokenWithRandomness123456789';const res=response();
  await editHandler({method:'GET',query:{id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',token:raw}},res);
  assert.equal(res.code,200);assert.equal(seen.editHash,crypto.createHash('sha256').update(raw).digest('hex'));assert.equal(seen.token,undefined);
 });
 test('admin mutations reject browser cross-origin requests',async()=>{
  const res=response();await adminHandler({method:'POST',headers:{cookie:`fut_yearbook_admin=${createSession()}`,host:'our-site.vercel.app',origin:'https://different.example'},body:{action:'createEdition',edition:'phd-2026-2027'}},res);
  assert.equal(res.code,403);
 });

 test('coordinator assisted submissions are validated, edition-scoped and pending',async()=>{
  let seen;interceptBackend(b=>{seen=b;return {ok:true,id:'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'};});
  const token=createSession();
  const req={method:'POST',headers:{cookie:`fut_yearbook_admin=${token}`,host:'localhost:3000',origin:'http://localhost:3000'},body:{action:'adminCreateProfile',edition:'masters-2026-2027',fullName:'Another Scholar',matricNo:'MTECH/123',email:'scholar@example.com',workplace:'College',technologyOption:'Building Technology',message:'Together we build a better future.',photoBase64:'A'.repeat(2100),consentPublic:true,consentPrint:true}};
  const res=response();await adminHandler(req,res);assert.equal(res.code,200);assert.equal(seen.action,'adminCreateProfile');assert.equal(seen.edition,'masters-2026-2027');assert.equal(seen.fullName,'Another Scholar');
  const missingConsent=response();await adminHandler({...req,body:{...req.body,consentPublic:false}},missingConsent);assert.equal(missingConsent.code,400);
 });

 test('only the five recognized technology options are accepted',()=>{
  assert.equal(TECHNOLOGY_OPTIONS.length,5);
  const profile={fullName:'Scholar Name',matricNo:'AB/123',workplace:'University',technologyOption:'Automobile Technology',message:'My postgraduate journey'};
  assert.equal(validProfile(profile),true);
  assert.equal(validProfile({...profile,technologyOption:''}),false);
  assert.equal(validProfile({...profile,technologyOption:'Other'}),false);
  assert.equal(profileFields(profile).technologyOption,'Automobile Technology');
  assert.equal('researchArea' in profileFields({...profile,researchArea:'Should not be stored'}),false);
  assert.equal(validProfile({...profile,researchArea:undefined}),true);
 });
 test('a submission missing its technology option is rejected',async()=>{
  interceptBackend(()=>({ok:true,id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}));
  const req={method:'POST',headers:{origin:'http://localhost:3000',host:'localhost:3000'},body:{edition:'phd-2025-2026',website:'',startedAt:Date.now()-60000,fullName:'Sample Student',matricNo:'MAT/123',workplace:'University',message:'A meaningful class journey',consentPublic:true,consentPrint:true,photoBase64:'A'.repeat(2100)}};
  const res=response();await submitHandler(req,res);assert.equal(res.code,400);
 });

// v3.3: University logo can only be changed with authenticated admin session.
import logoHandler from '../api/crest.js';
function imageResponse(){return {code:0,headers:{},payload:null,setHeader(k,v){this.headers[k]=v;return this;},status(n){this.code=n;return this;},json(d){this.data=d;return this;},send(d){this.payload=d;return this;},end(d){this.payload=d;return this;}};}

test('logo upload is admin-only, same-origin, and uses private Apps Script storage',async()=>{
 let seen;interceptBackend(b=>{seen=b;return {ok:true,logoFileId:'logo-id-123456789'};});
 const body={photoBase64:'A'.repeat(2100)};
 let res=imageResponse();await logoHandler({method:'POST',headers:{host:'localhost:3000',origin:'http://localhost:3000'},body},res);assert.equal(res.code,401);
 res=imageResponse();await logoHandler({method:'POST',headers:{host:'localhost:3000',origin:'https://attacker.example',cookie:`fut_yearbook_admin=${createSession()}`},body},res);assert.equal(res.code,403);
 res=imageResponse();await logoHandler({method:'POST',headers:{host:'localhost:3000',origin:'http://localhost:3000',cookie:`fut_yearbook_admin=${createSession()}`},body},res);
 assert.equal(res.code,200);assert.equal(seen.action,'setBrandLogo');assert.equal(seen.photoBase64,body.photoBase64);
});

test('public logo request returns the stored private Google Drive image without external host',async()=>{
 let seen;interceptBackend(b=>{seen=b;return {ok:true,base64:Buffer.from('Z'.repeat(300)).toString('base64')};});
 const res=imageResponse();await logoHandler({method:'GET',headers:{},query:{}},res);
 assert.equal(res.code,200);assert.equal(seen.action,'brandImage');assert.equal(res.headers['Content-Type'],'image/jpeg');assert.equal(res.headers['Cache-Control'],'no-store');
});

test('coordinator can remove uploaded logo but a stranger cannot',async()=>{
 let seen;interceptBackend(b=>{seen=b;return {ok:true,logoFileId:null};});
 let res=imageResponse();await logoHandler({method:'DELETE',headers:{host:'localhost:3000',origin:'http://localhost:3000'}},res);assert.equal(res.code,401);
 res=imageResponse();await logoHandler({method:'DELETE',headers:{host:'localhost:3000',origin:'http://localhost:3000',cookie:`fut_yearbook_admin=${createSession()}`}},res);
 assert.equal(res.code,200);assert.equal(seen.action,'removeBrandLogo');
});

// The new contact directory is deliberately opt-in; existing records stay private.
test('phone and print-directory consent remain optional and default to false',()=>{
 const p=profileFields({fullName:'A Scholar',matricNo:'FUT/123',phone:'+234 800 123 4567',email:'scholar@example.org',workplace:'University',technologyOption:'Metalwork Technology',message:'Our legacy'});
 assert.equal(p.phone,'+234 800 123 4567');assert.equal(p.shareContact,false);assert.equal(p.shareMatric,false);
 assert.equal(profileFields({...p,shareContact:'on',shareMatric:'on'}).shareContact,true);
 assert.equal(profileFields({...p,shareContact:'on',shareMatric:'on'}).shareMatric,true);
 assert.equal(profileFields({...p,shareContact:false,shareMatric:false}).shareMatric,false);
});
test('public Google Apps Script mapping only releases contact and matric after affirmative consent',async()=>{
 const fs=await import('node:fs'); const source=fs.readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8');
 assert.match(source,/phone:r\.shareContact==='true'\?/);
 assert.match(source,/email:r\.shareContact==='true'\?/);
 assert.match(source,/matricNo:r\.shareMatric==='true'\?/);
 assert.match(source,/YB_FIELDS=.*'phone','shareContact','shareMatric'/);
});

test('coordinator may save per-edition editorial text and allowed image shapes',async()=>{
 let seen;interceptBackend(b=>{seen=b;return {ok:true};});
 const req={method:'POST',headers:{cookie:`fut_yearbook_admin=${createSession()}`,host:'localhost:3000',origin:'http://localhost:3000'},body:{
  action:'editionSettings',edition:'masters-2026-2027',title:'Our Legacy',subtitle:'M.Tech Yearbook',open:true,published:true,
  openingHeading:'Our unforgettable scholarly journey',openingText:'An academic adventure worth commemorating.',
  closingHeading:'Till we meet again',closingText:'From research to impact.',portraitShape:'circle',coverShape:'arch'
 }};
 const res=response();await adminHandler(req,res);assert.equal(res.code,200);
 assert.equal(seen.edition,'masters-2026-2027');assert.equal(seen.openingHeading,req.body.openingHeading);
 assert.equal(seen.openingText,req.body.openingText);assert.equal(seen.portraitShape,'circle');assert.equal(seen.coverShape,'arch');
});
test('unsupported photo shapes cannot be saved',async()=>{
 const req={method:'POST',headers:{cookie:`fut_yearbook_admin=${createSession()}`,host:'localhost:3000',origin:'http://localhost:3000'},body:{action:'editionSettings',edition:'phd-2025-2026',portraitShape:'javascript:alert(1)',coverShape:'classic'}};
 const res=response();await adminHandler(req,res);assert.equal(res.code,400);
});
