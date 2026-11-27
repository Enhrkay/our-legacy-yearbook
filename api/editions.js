import {callBackend,isReady,send} from '../lib/backend.js';
export default async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{ok:false,error:'Method not allowed'});
 if(!isReady())return send(res,200,{ok:true,demo:true,editions:[
  {editionKey:'phd-2025-2026',degree:'PhD',cohort:'2025/2026',title:'Our Legacy',subtitle:'The Class Yearbook',open:true,published:true},
  {editionKey:'masters-2025-2026',degree:'Masters',cohort:'2025/2026',title:'Our Legacy',subtitle:'The Class Yearbook',open:true,published:true}
 ]});
 try{return send(res,200,{...await callBackend({action:'editions'}),demo:false});}
 catch{return send(res,502,{ok:false,error:'Could not load yearbook editions.'});}
}
