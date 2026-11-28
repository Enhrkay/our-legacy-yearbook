/* Our Legacy — common ordering for digital album, browser print and PDF export.
   Built-in front cover stays first; coordinator pages can appear in any supported slot. */
(function(root){
 'use strict';
 const validSlot=(v)=>['afterCover','afterOpening','beforeScholars','afterScholars','beforeClosing','afterClosing'].includes(v)||/^afterScholar:[a-zA-Z0-9-]{5,100}$/.test(v);
 function build(profiles=[],custom=[]){
  const scholars=Array.isArray(profiles)?profiles:[];
  const pages=(Array.isArray(custom)?custom:[]).filter(p=>p&&p.published===true&&validSlot(p.placement)).slice().sort((a,b)=>(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0)||String(a.createdAt||'').localeCompare(String(b.createdAt||''))||String(a.id).localeCompare(String(b.id)));
  const used=new Set(),seq=[{kind:'cover'}];
  const insert=(slot)=>pages.forEach(p=>{if(!used.has(p.id)&&p.placement===slot){seq.push({kind:'custom',page:p});used.add(p.id);}});
  insert('afterCover');seq.push({kind:'opening'});insert('afterOpening');insert('beforeScholars');
  scholars.forEach((profile,i)=>{seq.push({kind:'scholar',profile,scholarIndex:i});insert('afterScholar:'+profile.id);});
  // If a scholar was later removed, keep the custom page visible near the end rather than losing it.
  pages.forEach(p=>{if(!used.has(p.id)&&p.placement.startsWith('afterScholar:')){seq.push({kind:'custom',page:p});used.add(p.id);}});
  insert('afterScholars');insert('beforeClosing');seq.push({kind:'closing'});insert('afterClosing');
  return seq;
 }
 const api={build,validSlot};
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.OurLegacyPageOrder=api;
})(typeof window!=='undefined'?window:globalThis);
