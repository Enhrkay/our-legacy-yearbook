import {callBackend,isAdmin,send,editionOf,validProfileId,validToken,hashToken} from '../lib/backend.js';
export default async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{ok:false,error:'Method not allowed'});
 const id=String(req.query.id||'');
 if(!/^[a-zA-Z0-9_-]{10,100}$/.test(id))return send(res,400,{ok:false,error:'Invalid image.'});
 const edition=editionOf(req.query.edition),admin=isAdmin(req);
 const token=validToken(req.query.token)?hashToken(req.query.token):'';
 const profileId=validProfileId(req.query.profileId)?req.query.profileId:'';
 try{
  const r=await callBackend({action:'getImage',fileId:id,edition,admin,editHash:token,profileId});
  const bytes=Buffer.from(r.base64||'','base64');
  if(bytes.length<10||bytes.length>2500000)return send(res,404,{ok:false,error:'Photo unavailable'});
  res.setHeader('Content-Type','image/jpeg');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','private, no-store');
  return res.status(200).send(bytes);
 }catch{return send(res,404,{ok:false,error:'Photo unavailable'});}
}
