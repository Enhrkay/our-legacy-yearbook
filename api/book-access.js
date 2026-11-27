import {bodyOf,callBackend,isAdmin,isReady,send,sameOrigin,validEdition,validProfileId,validToken,hashToken,createMemberSession,readMemberSession,memberCookieHeader} from '../lib/backend.js';
export default async function handler(req,res){
 if(!['GET','POST','DELETE'].includes(req.method))return send(res,405,{ok:false,error:'Method not allowed.'});
 const edition=req.method==='GET'?req.query?.edition:bodyOf(req).edition;
 if(req.method!=='DELETE'&&!validEdition(edition))return send(res,400,{ok:false,error:'Choose a valid yearbook edition.'});
 if(req.method!=='GET'&&!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin.'});
 if(!isReady()){
  if(req.method==='GET')return send(res,200,{ok:true,authorized:true,demo:true});
  return send(res,503,{ok:false,error:'Classmate verification is not connected yet.'});
 }
 if(req.method==='DELETE'){
  res.setHeader('Set-Cookie',memberCookieHeader(req,'',true));
  return send(res,200,{ok:true});
 }
 try{
  if(req.method==='POST'){
   const b=bodyOf(req);
   if(!validProfileId(b.id)||!validToken(b.token))return send(res,400,{ok:false,error:'This private classmate link is incomplete.'});
   const result=await callBackend({action:'redeemBookAccess',edition,id:b.id,bookAccessHash:hashToken(b.token)});
   const signed=createMemberSession({edition,id:b.id,version:result.version,epoch:result.epoch});
   res.setHeader('Set-Cookie',memberCookieHeader(req,signed));
   return send(res,200,{ok:true,authorized:true,edition});
  }
  if(isAdmin(req)){
   await callBackend({action:'bookAccessStatus',edition,admin:true});
   return send(res,200,{ok:true,authorized:true,admin:true,edition});
  }
  const session=readMemberSession(req);
  if(!session||session.edition!==edition)return send(res,403,{ok:false,error:'Verified classmate access is required for the complete book.'});
  await callBackend({action:'bookAccessStatus',edition,id:session.id,version:session.version,epoch:session.epoch});
  return send(res,200,{ok:true,authorized:true,edition});
 }catch(e){return send(res,403,{ok:false,error:req.method==='POST'?'This access link has expired, been used or been revoked. Please request a new link from your coordinator.':'Full-book access is unavailable. Ask your coordinator for a new invitation.'});}
}
