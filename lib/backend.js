import crypto from 'node:crypto';

export const DEFAULT_EDITION = 'phd-2025-2026';
export const adminCookie = 'fut_yearbook_admin';
export const isReady = () => Boolean(process.env.APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET && !process.env.APPS_SCRIPT_URL.includes('REPLACE_ME'));
export const validEdition = value => typeof value === 'string' && /^(phd|masters)-20\d\d-20\d\d$/.test(value) && Number(value.slice(-4))===Number(value.slice(-9,-5))+1;
export const editionOf = value => validEdition(value) ? value : DEFAULT_EDITION;

export function send(res, code, data) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(code).json(data);
}
export async function callBackend(payload) {
  if (!isReady()) throw new Error('BACKEND_NOT_CONFIGURED');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(process.env.APPS_SCRIPT_URL, {
      method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({...payload,secret:process.env.APPS_SCRIPT_SECRET}),
      redirect:'follow', cache:'no-store', signal:controller.signal
    });
    if (!response.ok) throw new Error('BACKEND_HTTP_'+response.status);
    const result = await response.json();
    if (!result?.ok) throw new Error(result?.error || 'BACKEND_ERROR');
    return result;
  } finally {clearTimeout(timer);}
}
export function bodyOf(req) {
  const value=req.body;
  if (typeof value==='string') {try {return JSON.parse(value);} catch{return {};}}
  return value && typeof value==='object'?value:{};
}
export function sameOrigin(req) {
  const origin=req.headers.origin;
  if (!origin) return true; // non-browser clients may omit Origin; admin auth still required.
  try {const host=req.headers['x-forwarded-host'] || req.headers.host;
    return new URL(origin).host === host && ['https:','http:'].includes(new URL(origin).protocol);
  } catch{return false;}
}
function secretKey(){return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || '';}
function sign(data){return crypto.createHmac('sha256',secretKey()).update(data).digest('base64url');}
export function createSession(){const payload=Buffer.from(JSON.stringify({exp:Date.now()+8*60*60*1000})).toString('base64url');return `${payload}.${sign(payload)}`;}
export function isAdmin(req){
  if (!process.env.ADMIN_PASSWORD || !secretKey()) return false;
  const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(c=>c.startsWith(adminCookie+'='))?.slice(adminCookie.length+1);
  if(!token)return false;
  const [payload,sig]=token.split('.');
  if(!payload||!sig||sig.length!==43)return false;
  if(!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(sign(payload))))return false;
  try{return JSON.parse(Buffer.from(payload,'base64url').toString()).exp>Date.now();}catch{return false;}
}
export function matchesPassword(input){const actual=process.env.ADMIN_PASSWORD||'';if(typeof input!=='string'||!actual||input.length!==actual.length)return false;return crypto.timingSafeEqual(Buffer.from(input),Buffer.from(actual));}
export function cookieHeader(req,token,expire=false){const secure=(req.headers['x-forwarded-proto']==='https')||process.env.VERCEL==='1';return `${adminCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${expire?'0':'28800'}${secure?'; Secure':''}`;}
export function hashToken(token){return crypto.createHash('sha256').update(token).digest('hex');}
export function validToken(v){return typeof v==='string' && /^[a-zA-Z0-9_-]{30,100}$/.test(v);}
export function validPhoto(v){return typeof v==='string'&&/^[a-zA-Z0-9+/=]+$/.test(v)&&v.length>=2000&&v.length<=2100000;}
export const trim=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export const validProfileId=v=>typeof v==='string'&&/^[a-zA-Z0-9-]{12,60}$/.test(v);
export const TECHNOLOGY_OPTIONS = Object.freeze(['Electrical and Electronics Technology','Automobile Technology','Building Technology','Woodwork Technology','Metalwork Technology']);
export function profileFields(b){return {fullName:trim(b.fullName,100),matricNo:trim(b.matricNo,60),email:trim(b.email,140),phone:trim(b.phone,35),workplace:trim(b.workplace,140),technologyOption:trim(b.technologyOption,70),message:trim(b.message,600),shareContact:b.shareContact===true||b.shareContact==='on'||b.shareContact==='true',shareMatric:b.shareMatric===true||b.shareMatric==='on'||b.shareMatric==='true'};}
export function validProfile(p){return Boolean(p.fullName&&p.matricNo&&p.workplace&&TECHNOLOGY_OPTIONS.includes(p.technologyOption)&&p.message);}

// Publication of contact details requires separate affirmative consent.
export const validPhone = v => !v || /^[+()0-9 .-]{7,35}$/.test(v);

// A verified-classmate session contains only an edition, profile identifier, revision and expiry.
// One-time invite tokens are SHA-256 hashed before storage; they are never kept in the browser cookie.
export const memberCookie='fut_yearbook_member';
function memberHmac(value){return crypto.createHmac('sha256',secretKey()).update('verified-classmate:'+value).digest('base64url');}
export function createMemberSession({edition,id,version,epoch}){
 if(!validEdition(edition)||!validProfileId(id))throw new Error('INVALID_MEMBER_SESSION');
 const payload=Buffer.from(JSON.stringify({edition,id,version:Number(version)||0,epoch:Number(epoch)||0,exp:Date.now()+7*24*3600*1000})).toString('base64url');
 return `${payload}.${memberHmac(payload)}`;
}
export function readMemberSession(req){
 if(!secretKey())return null;
 const raw=(req.headers?.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(memberCookie+'='))?.slice(memberCookie.length+1);
 if(!raw||raw.length>900)return null;
 const [payload,signature,...extra]=raw.split('.');if(!payload||!signature||extra.length)return null;
 const expected=memberHmac(payload),a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;
 try{const p=JSON.parse(Buffer.from(payload,'base64url').toString());if(!validEdition(p.edition)||!validProfileId(p.id)||!Number.isFinite(p.exp)||p.exp<=Date.now()||p.exp>Date.now()+7*24*3600*1000+60000)return null;
 if(!Number.isSafeInteger(p.version)||p.version<0||!Number.isSafeInteger(p.epoch)||p.epoch<0)return null;return p;}catch{return null;}
}
export function memberCookieHeader(req,token,clear=false){
 const secure=req.headers?.['x-forwarded-proto']==='https'||process.env.VERCEL==='1';
 return `${memberCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear?'0':'604800'}${secure?'; Secure':''}`;
}
