import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import accessHandler from '../api/book-access.js';
import adminHandler from '../api/admin.js';
import {createSession,createMemberSession,readMemberSession,memberCookie,hashToken} from '../lib/backend.js';

process.env.APPS_SCRIPT_URL='https://example.com/exec';
process.env.APPS_SCRIPT_SECRET='a-unique-backend-secret';
process.env.ADMIN_PASSWORD='strong-coordinator-password';
process.env.ADMIN_SESSION_SECRET='a-distinct-and-long-cookie-signing-secret';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const phd='phd-2025-2026';
const masters='masters-2025-2026';
const rawCode=crypto.randomBytes(36).toString('base64url');
function mockBackend(fn){global.fetch=async(_url,options)=>({ok:true,json:async()=>fn(JSON.parse(options.body))});}
function response(){return {code:null,headers:{},setHeader(k,v){this.headers[k]=v;return this;},status(n){this.code=n;return this;},json(data){this.data=data;return this;}};}
function req(method='GET',query={edition:phd},body={},headers={}){return {method,query,body,headers:{host:'yearbook.local',origin:'http://yearbook.local',...headers}};}

 test('unverified visitor cannot download a complete yearbook',async()=>{
  let accessed=false;mockBackend(()=>{accessed=true;return {ok:true};});
  const res=response();await accessHandler(req(),res);
  assert.equal(res.code,403);assert.equal(res.data.ok,false);assert.equal(accessed,false);
 });
 test('invitation generation requires coordinator and stores only SHA-256 hash',async()=>{
  let saved;mockBackend(x=>{saved=x;return {ok:true};});
  const input=req('POST',{}, {action:'issueBookAccess',edition:phd,id});
  let res=response();await adminHandler(input,res);assert.equal(res.code,401);
  res=response();await adminHandler({...input,headers:{...input.headers,cookie:`fut_yearbook_admin=${createSession()}`}},res);
  assert.equal(res.code,200);assert.equal(saved.action,'issueBookAccess');assert.equal(saved.edition,phd);
  assert.equal(saved.bookAccessHash,hashToken(res.data.token));assert.ok(!JSON.stringify(saved).includes(res.data.token));
  assert.ok(res.data.token.length>40);
 });
 test('cross-origin redemption fails',async()=>{
  mockBackend(()=>({ok:true,version:1,epoch:0}));const res=response();
  await accessHandler(req('POST',{}, {edition:phd,id,token:rawCode},{origin:'https://other-site.example'}),res);
  assert.equal(res.code,403);
 });
 test('redeeming one invitation sets an HttpOnly session without storing raw invitation',async()=>{
  let seen;mockBackend(p=>{seen=p;return {ok:true,version:12,epoch:4};});
  const res=response();await accessHandler(req('POST',{}, {edition:phd,id,token:rawCode}),res);
  assert.equal(res.code,200);assert.equal(seen.action,'redeemBookAccess');assert.equal(seen.bookAccessHash,hashToken(rawCode));
  assert.equal(seen.token,undefined);const cookie=res.headers['Set-Cookie'];
  assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert.ok(!cookie.includes(rawCode));
  const payload=readMemberSession({headers:{cookie}});assert.equal(payload.edition,phd);assert.equal(payload.id,id);
  assert.equal(payload.version,12);assert.equal(payload.epoch,4);
 });
 test('correct verified classmate session is checked by Google backend each request',async()=>{
  let seen;mockBackend(p=>{seen=p;return {ok:true,allowed:true};});
  const session=createMemberSession({edition:phd,id,version:3,epoch:2});
  const res=response();await accessHandler(req('GET',{edition:phd},{},{cookie:`${memberCookie}=${session}`}),res);
  assert.equal(res.code,200);assert.equal(res.data.authorized,true);
  assert.equal(seen.action,'bookAccessStatus');assert.equal(seen.id,id);assert.equal(seen.version,3);assert.equal(seen.epoch,2);
 });
 test('classmate from another programme cannot access this class album',async()=>{
  let called=false;mockBackend(()=>{called=true;return {ok:true};});
  const session=createMemberSession({edition:phd,id,version:1,epoch:0});
  const res=response();await accessHandler(req('GET',{edition:masters},{},{cookie:`${memberCookie}=${session}`}),res);
  assert.equal(res.code,403);assert.equal(called,false);
 });
 test('tampered member session fails signature verification',async()=>{
  const session=createMemberSession({edition:phd,id,version:0,epoch:0});
  const [payload,signature]=session.split('.');const forged=`${payload}.${signature.slice(0,-1)}${signature.endsWith('A')?'B':'A'}`;
  assert.equal(readMemberSession({headers:{cookie:`${memberCookie}=${forged}`}}),null);
 });
 test('revoked or paused access is rejected when private backend denies status',async()=>{
  mockBackend(()=>({ok:false,error:'BOOK_ACCESS_REVOKED'}));
  const session=createMemberSession({edition:phd,id,version:0,epoch:0});const res=response();
  await accessHandler(req('GET',{edition:phd},{},{cookie:`${memberCookie}=${session}`}),res);
  assert.equal(res.code,403);
 });
 test('coordinator can revoke a scholar without sharing their own login',async()=>{
  let saved;mockBackend(p=>{saved=p;return {ok:true};});
  const res=response();await adminHandler(req('POST',{}, {action:'revokeBookAccess',edition:phd,id},{cookie:`fut_yearbook_admin=${createSession()}`}),res);
  assert.equal(res.code,200);assert.equal(saved.action,'revokeBookAccess');
 });
 test('coordinator can export independent of classmate session',async()=>{
  let seen;mockBackend(p=>{seen=p;return {ok:true,allowed:true};});
  const res=response();await accessHandler(req('GET',{edition:phd},{},{cookie:`fut_yearbook_admin=${createSession()}`}),res);
  assert.equal(res.code,200);assert.equal(res.data.admin,true);assert.equal(seen.admin,true);
 });
 test('server routes, script schema and client export checks are present',()=>{
  const script=fs.readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8');
  const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
  const pdf=fs.readFileSync(new URL('../assets/pdf-export.js',import.meta.url),'utf8');
  assert.match(script,/bookAccessHash/);assert.match(script,/bookAccessVersion/);assert.match(script,/bookAccessEpoch/);
  assert.match(script,/function ybRedeemBook_/);assert.match(script,/function ybBookStatus_/);assert.match(script,/ybRevokeBookRow_/);
  assert.match(app,/route==='\/print'/);assert.match(app,/renderPrintLock/);assert.match(app,/bookAccessStatus\(\)/);
  assert.match(pdf,/\/api\/book-access\?edition=/);
  assert.match(pdf,/async function downloadSingle/);
 });
