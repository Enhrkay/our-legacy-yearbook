import {bodyOf,callBackend,isAdmin,isReady,send,validPhoto,sameOrigin} from '../lib/backend.js';

// One university logo shared by every M.Tech and Ph.D edition.
// Uploaded once by the coordinator, stored privately in Drive, served on demand.
export default async function handler(req,res){
 if(req.method==='GET'){
  if(!isReady())return res.status(404).end('University logo has not been uploaded.');
  try{
   const img=await callBackend({action:'brandImage'});
   const bytes=Buffer.from(img.base64||'','base64');
   if(bytes.length<200||bytes.length>1550000)throw new Error('Invalid image');
   res.setHeader('Content-Type','image/jpeg');
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Cache-Control','no-store');
   return res.status(200).send(bytes);
  }catch{return res.status(404).end('University logo unavailable.');}
 }
 if(!['POST','DELETE'].includes(req.method))return send(res,405,{ok:false,error:'Method not allowed.'});
 if(!isAdmin(req))return send(res,401,{ok:false,error:'Coordinator access required.'});
 if(!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin.'});
 try{
  if(req.method==='DELETE')return send(res,200,await callBackend({action:'removeBrandLogo'}));
  const b=bodyOf(req);
  if(!validPhoto(b.photoBase64))return send(res,400,{ok:false,error:'Choose a JPG, PNG or WebP image; it will be converted to JPEG below 1.5 MB.'});
  return send(res,200,await callBackend({action:'setBrandLogo',photoBase64:b.photoBase64}));
 }catch{return send(res,502,{ok:false,error:'Unable to update the university logo.'});}
}
