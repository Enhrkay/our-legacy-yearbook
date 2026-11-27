import {bodyOf,callBackend,isReady,send,validEdition,profileFields,validProfile,validPhoto,validPhone,sameOrigin} from '../lib/backend.js';
export default async function handler(req,res){
 if(req.method!=='POST')return send(res,405,{ok:false,error:'Method not allowed'});
 if(!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin'});
 if(!isReady())return send(res,503,{ok:false,error:'Submissions are not connected yet. Contact the coordinator.'});
 const b=bodyOf(req);
 if(b.website)return send(res,400,{ok:false,error:'Submission blocked'});
 if(!Number.isFinite(Number(b.startedAt))||Date.now()-Number(b.startedAt)<1500)return send(res,400,{ok:false,error:'Please review your details first.'});
 if(!validEdition(b.edition))return send(res,400,{ok:false,error:'Please choose an edition.'});
 const fields=profileFields(b);
 if(!validProfile(fields)||!validPhone(fields.phone)||b.consentPublic!==true||b.consentPrint!==true)return send(res,400,{ok:false,error:'Complete the required fields and publication consent.'});
 if(!validPhoto(b.photoBase64))return send(res,400,{ok:false,error:'Choose a JPG, PNG or WEBP portrait under 1.5 MB.'});
 try{const r=await callBackend({action:'submit',edition:b.edition,...fields,photoBase64:b.photoBase64,consentPublic:true,consentPrint:true});return send(res,200,{ok:true,id:r.id,message:'Your page has been sent to the coordinator.'});}
 catch(e){return send(res,502,{ok:false,error:e.message==='DUPLICATE_MATRIC'?'This matric number already has a page in this edition. Ask your coordinator for a correction link.':e.message==='EDITION_CLOSED'?'This edition is not accepting submissions.':'Could not submit your page. Please try again.'});}
}
