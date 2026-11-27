import {bodyOf,callBackend,send,validProfileId,validToken,hashToken,profileFields,validProfile,validPhoto,validPhone,sameOrigin} from '../lib/backend.js';
export default async function handler(req,res){
 if(!['GET','POST'].includes(req.method))return send(res,405,{ok:false,error:'Method not allowed'});
 const b=req.method==='POST'?bodyOf(req):req.query;
 if(!validProfileId(b.id)||!validToken(b.token))return send(res,400,{ok:false,error:'Invalid or incomplete correction link.'});
 try{
  if(req.method==='GET')return send(res,200,await callBackend({action:'editRead',id:b.id,editHash:hashToken(b.token)}));
  if(!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin.'});
  const fields=profileFields(b);
  if(!validProfile(fields)||!validPhone(fields.phone))return send(res,400,{ok:false,error:'Complete all required details.'});
  if(b.photoBase64&&!validPhoto(b.photoBase64))return send(res,400,{ok:false,error:'Choose a smaller JPG portrait.'});
  return send(res,200,await callBackend({action:'editSubmit',id:b.id,editHash:hashToken(b.token),...fields,photoBase64:b.photoBase64||''}));
 }catch(e){return send(res,e.message==='EDIT_LINK_EXPIRED'?403:502,{ok:false,error:e.message==='EDIT_LINK_EXPIRED'?'This correction link has expired or was already used. Ask your coordinator for a new one.':'Could not retrieve or update this page. Check with your coordinator.'});}
}
