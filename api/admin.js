import crypto from 'node:crypto';
import {bodyOf,callBackend,isAdmin,send,sameOrigin,validEdition,validProfileId,profileFields,validProfile,validPhoto,validPhone,trim,hashToken} from '../lib/backend.js';
export default async function handler(req,res){
 if(!isAdmin(req))return send(res,401,{ok:false,error:'Coordinator sign-in required.'});
 try{
  if(req.method==='GET')return send(res,200,await callBackend({action:'adminList'}));
  if(req.method!=='POST')return send(res,405,{ok:false,error:'Method not allowed'});
  if(!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin'});
  const b=bodyOf(req),action=String(b.action||'setStatus');
  if(action==='createEdition'){
   if(!validEdition(b.edition))return send(res,400,{ok:false,error:'Enter a valid degree and two-year session.'});
   return send(res,200,await callBackend({action,edition:b.edition,title:trim(b.title,80)||'Our Legacy',subtitle:trim(b.subtitle,150)||'The Class Yearbook'}));
  }
  if(action==='adminCreateProfile'){
   if(!validEdition(b.edition))return send(res,400,{ok:false,error:'Choose a valid edition.'});
   const fields=profileFields(b);
   if(!validProfile(fields)||!validPhone(fields.phone)||!validPhoto(b.photoBase64)||b.consentPublic!==true||b.consentPrint!==true)return send(res,400,{ok:false,error:'Complete every required detail, include a valid portrait, and confirm consent.'});
   return send(res,200,await callBackend({action,edition:b.edition,...fields,photoBase64:b.photoBase64,consentPublic:true,consentPrint:true}));
  }
  if(action==='issueBookAccess'){
   if(!validProfileId(b.id)||!validEdition(b.edition))return send(res,400,{ok:false,error:'Select an approved scholar and edition.'});
   const token=crypto.randomBytes(36).toString('base64url');
   await callBackend({action:'issueBookAccess',id:b.id,edition:b.edition,bookAccessHash:hashToken(token),bookAccessUntil:new Date(Date.now()+7*24*3600*1000).toISOString()});
   return send(res,200,{ok:true,id:b.id,edition:b.edition,token,expiresInDays:7});
  }
  if(action==='revokeBookAccess'){
   if(!validProfileId(b.id)||!validEdition(b.edition))return send(res,400,{ok:false,error:'Invalid scholar or edition.'});
   return send(res,200,await callBackend({action:'revokeBookAccess',id:b.id,edition:b.edition}));
  }
  if(action==='editionSettings'){
   const textFields={heroHeadline:110,heroDescription:360,introQuote:220,introHeading:110,introText:550,openingHeading:140,openingText:700,closingHeading:110,closingText:240};
   const changes={};
   for(const [key,max] of Object.entries(textFields))changes[key]=trim(b[key],max);
   for(const key of ['portraitShape','coverShape']){
     if(!['classic','rounded','circle','arch'].includes(b[key]))return send(res,400,{ok:false,error:'Choose a supported photograph frame.'});
     changes[key]=b[key];
   }

   if(!validEdition(b.edition))return send(res,400,{ok:false,error:'Invalid edition.'});
   return send(res,200,await callBackend({action,edition:b.edition,title:trim(b.title,80),subtitle:trim(b.subtitle,150),open:b.open===true,published:b.published===true,bookDownloadEnabled:b.bookDownloadEnabled===true,...changes}));
  }
  if(!validProfileId(b.id))return send(res,400,{ok:false,error:'Invalid profile identifier.'});
  if(action==='setStatus'){
   if(!['approved','rejected','pending'].includes(b.status))return send(res,400,{ok:false,error:'Invalid status.'});
   return send(res,200,await callBackend({action,id:b.id,status:b.status}));
  }
  if(action==='updateProfile'){
   const fields=profileFields(b);
   if(!validProfile(fields)||!validPhone(fields.phone))return send(res,400,{ok:false,error:'Every required profile field must be completed.'});
   if(b.photoBase64&&!validPhoto(b.photoBase64))return send(res,400,{ok:false,error:'Invalid JPG portrait.'});
   return send(res,200,await callBackend({action,id:b.id,...fields,photoBase64:b.photoBase64||''}));
  }
  if(action==='createEditLink'){
   const token=crypto.randomBytes(30).toString('base64url');
   await callBackend({action,id:b.id,editHash:hashToken(token),editUntil:new Date(Date.now()+7*24*3600*1000).toISOString()});
   return send(res,200,{ok:true,id:b.id,token,expiresInDays:7});
  }
  if(action==='deleteProfile')return send(res,200,await callBackend({action,id:b.id}));
  if(action==='moveProfile')return send(res,200,await callBackend({action,id:b.id,direction:b.direction==='up'?'up':'down'}));
  return send(res,400,{ok:false,error:'Unknown administrator action.'});
 }catch(e){return send(res,502,{ok:false,error:e.message==='EDITION_EXISTS'?'This edition already exists.':'Could not apply this change to the yearbook.'});}
}
