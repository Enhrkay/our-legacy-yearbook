import {DEFAULT_EDITION,editionOf,callBackend,isReady,send} from '../lib/backend.js';
export default async function handler(req,res){
 if(req.method!=='GET')return send(res,405,{ok:false,error:'Method not allowed'});
 const edition=editionOf(req.query.edition||DEFAULT_EDITION);
 if(!isReady())return send(res,200,{ok:true,demo:true,edition,coverFileId:null,profiles:[],pages:[]});
 try{return send(res,200,{...await callBackend({action:'public',edition}),demo:false});}
 catch{return send(res,502,{ok:false,error:'Could not load this edition. Please retry.'});}
}
