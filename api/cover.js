import {bodyOf,callBackend,isAdmin,send,validEdition,validPhoto,sameOrigin} from '../lib/backend.js';
export default async function handler(req,res){
 if(req.method!=='POST')return send(res,405,{ok:false,error:'Method not allowed'});
 if(!isAdmin(req))return send(res,401,{ok:false,error:'Coordinator access required.'});
 if(!sameOrigin(req))return send(res,403,{ok:false,error:'Invalid request origin.'});
 const b=bodyOf(req);
 if(!validEdition(b.edition)||!validPhoto(b.photoBase64))return send(res,400,{ok:false,error:'Select an edition and a JPG under 1.5 MB.'});
 try{return send(res,200,await callBackend({action:'setCover',edition:b.edition,photoBase64:b.photoBase64}));}
 catch{return send(res,502,{ok:false,error:'Cover upload failed.'});}
}
