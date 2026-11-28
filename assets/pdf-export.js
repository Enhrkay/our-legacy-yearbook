/*
 * OUR LEGACY · Direct, self-contained PDF export.
 * Builds an A4 image-based PDF in the browser, using the same approved yearbook
 * information as the site. No third-party PDF service or font download required.
 * Rendering at ~200 DPI is suitable for class keepsakes; professional printers
 * should confirm bleed, trim, stock and final press requirements.
 */
(() => {
  'use strict';
  const PAGE = { w: 827, h: 1169.5, scale: 2 }; // 1654 x 2339 px; approximately 200 DPI A4
  const C = { purple:'#2c124a', velvet:'#3c1c56', plum:'#5a3375', lilac:'#8a6b9b', gold:'#cda96f', ivory:'#f9f5ee', paper:'#fffdf9', ink:'#2b2131', muted:'#83758a', white:'#ffffff' };
  const degreeLabel = d => d==='Masters' ? 'M.Tech' : 'Ph.D';
  const serif = '"Playfair Display", Georgia, serif';
  const sans = '"DM Sans", Arial, sans-serif';

  const createPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE.w * PAGE.scale);
    canvas.height = Math.round(PAGE.h * PAGE.scale);
    const ctx = canvas.getContext('2d', { alpha:false });
    if (!ctx) throw new Error('This browser cannot render a PDF. Use a modern browser.');
    ctx.scale(PAGE.scale,PAGE.scale);
    return { canvas,ctx };
  };
  function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  // Print-safe foil and vellum: tonal gradients rather than extra decorative shapes.
  function velvetSurface(c,w=827,h=1170){
    const base=c.createLinearGradient(0,0,w,h);
    base.addColorStop(0,'#643985');base.addColorStop(.28,'#4a2567');
    base.addColorStop(.67,'#301444');base.addColorStop(1,'#1d0a30');
    rect(c,0,0,w,h,base);
    const glow=c.createRadialGradient(w*.72,h*.13,5,w*.72,h*.13,w*.8);
    glow.addColorStop(0,'rgba(206,157,224,.23)');glow.addColorStop(.44,'rgba(159,94,187,.10)');glow.addColorStop(1,'rgba(70,26,91,0)');
    rect(c,0,0,w,h,glow);
    const satin=c.createLinearGradient(0,0,w,h*.4);
    satin.addColorStop(0,'rgba(255,232,190,.08)');satin.addColorStop(.3,'rgba(255,229,174,0)');
    satin.addColorStop(.65,'rgba(249,211,169,.055)');satin.addColorStop(1,'rgba(249,211,169,0)');
    rect(c,0,0,w,h,satin);
    line(c,49,46,w-49,46,'rgba(247,224,178,.68)',1.35);
    line(c,49,h-46,w-49,h-46,'rgba(247,224,178,.68)',1.35);
  }
  function vellumSurface(c,w=827,h=1170){
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#fbf4e7');g.addColorStop(.55,'#f7edde');g.addColorStop(1,'#f2e5db');
    rect(c,0,0,w,h,g);
    const edge=c.createLinearGradient(0,0,w,0);
    edge.addColorStop(0,'rgba(64,22,79,.06)');edge.addColorStop(.24,'rgba(64,22,79,0)');
    edge.addColorStop(.79,'rgba(110,66,97,0)');edge.addColorStop(1,'rgba(110,66,97,.05)');
    rect(c,0,0,w,h,edge);
  }
  function foil(c,x1=0,y1=0,x2=827,y2=0){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    g.addColorStop(0,'#b98a53');g.addColorStop(.28,'#e2bf84');g.addColorStop(.5,'#fff0c9');
    g.addColorStop(.75,'#d5a96c');g.addColorStop(1,'#f7ddab');
    return g;
  }
  function stroke(c,x,y,w,h,color,weight=1){c.strokeStyle=color;c.lineWidth=weight;c.strokeRect(x,y,w,h);}
  function line(c,x1,y1,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
  function type(c,text,x,y,size=16,face=sans,color=C.ink,align='left',weight='normal',maxWidth){
    c.textBaseline='alphabetic';c.textAlign=align;c.fillStyle=color;c.font=`${weight} ${size}px ${face}`;
    c.fillText(String(text||''),x,y,maxWidth);
  }
  function fitting(c,text,x,y,maxWidth,base=56,min=23,color=C.purple){
    let size=base;c.textAlign='left';
    while(size>min){c.font=`600 ${size}px ${serif}`;if(c.measureText(text).width<=maxWidth)break;size-=1;}
    type(c,text,x,y,size,serif,color,'left','600',maxWidth);
  }
  function wrap(c,text,maxWidth,size=22,face=sans,weight='normal'){
    c.font=`${weight} ${size}px ${face}`;
    const paragraphs=String(text||'').split(/\n/);
    const out=[];
    for(const p of paragraphs){
      const words=p.trim().split(/\s+/).filter(Boolean);let current='';
      for(const word of words){const next=current?current+' '+word:word;
        if(c.measureText(next).width<=maxWidth || !current){current=next;continue;}
        out.push(current);current=word;
      }
      if(current)out.push(current);else if(!p.trim())out.push('');
    }
    return out;
  }
  function paragraph(c,text,x,y,maxWidth,size=20,leading=31,face=sans,color=C.ink,maxLines=50,weight='normal'){
    const lines=wrap(c,text,maxWidth,size,face,weight);
    for(let i=0;i<Math.min(lines.length,maxLines);i++)type(c,lines[i],x,y+i*leading,size,face,color,'left',weight,maxWidth);
    return y+Math.min(lines.length,maxLines)*leading;
  }
  function border(c,x=36,y=36,w=755,h=1097){stroke(c,x,y,w,h,C.gold,1.2);stroke(c,x+9,y+9,w-18,h-18,'#cda96f88',.6);}
  function footer(c,pageNo,label='FUT MINNA · YEARBOOK'){
    line(c,76,1110,751,1110,'#c9bed3',1);
    type(c,label,78,1134,12,sans,C.muted,'left','600');
    type(c,String(pageNo).padStart(2,'0'),743,1134,13,serif,C.lilac,'right');
  }
  async function loadJpeg(url){
    if(!url)return null;
    try{
      const res=await fetch(url,{credentials:'same-origin',cache:'force-cache'});
      if(!res.ok) return null;
      const blob=await res.blob();
      return await new Promise(resolve=>{
        const temp=URL.createObjectURL(blob);const image=new Image();
        image.onload=()=>{URL.revokeObjectURL(temp);resolve(image);};
        image.onerror=()=>{URL.revokeObjectURL(temp);resolve(null);};
        image.src=temp;
      });
    }catch{return null;}
  }
  function imageCover(c,img,x,y,w,h,emptyLabel='CLASS PHOTOGRAPH'){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    if(img){const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);const rw=img.naturalWidth*scale,rh=img.naturalHeight*scale;c.drawImage(img,x+(w-rw)/2,y+(h-rh)/2,rw,rh);}
    else{const grad=c.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#806596');grad.addColorStop(1,'#302047');rect(c,x,y,w,h,grad);type(c,'✦',x+w/2,y+h/2-12,90,serif,'#f2d5ab','center');type(c,emptyLabel,x+w/2,y+h/2+38,18,sans,'#ffffff','center','600');}
    c.restore();
  }
  // Class-cover photographs are archival group records: every person must remain visible.
  // Unlike scholar portraits, these use "contain", not "cover". The unobtrusive plum
  // matte is intentional when a panoramic picture cannot fill the portrait-sized frame.
  function imageContain(c,img,x,y,w,h,shape='classic'){
    c.save();
    c.beginPath();c.rect(x,y,w,h);c.clip();
    const matte=c.createLinearGradient(x,y,x+w,y+h);
    matte.addColorStop(0,'#765783');matte.addColorStop(.5,'#46275f');matte.addColorStop(1,'#241334');
    rect(c,x,y,w,h,matte);
    if(!img){
      type(c,'✦',x+w/2,y+h/2-12,90,serif,'#f2d5ab','center');
      type(c,'CLASS PHOTOGRAPH',x+w/2,y+h/2+38,18,sans,'#ffffff','center','600');
    }else{
      const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
      if(iw>0&&ih>0){
        const aspect=iw/ih;
        let safeX=x+8,safeY=y+8,safeW=w-16,safeH=h-16;
        // A photograph contained in a circular/arched mask is additionally inset
        // so its own corners are not clipped by the selected decorative frame.
        if(shape==='circle'){
          const r=Math.min(w,h)*.49-7;
          const safeHForAspect=2*r/Math.sqrt(1+aspect*aspect);
          const safeWForAspect=aspect*safeHForAspect;
          safeW=Math.min(safeW,safeWForAspect);safeH=Math.min(safeH,safeHForAspect);
          safeX=x+(w-safeW)/2;safeY=y+(h-safeH)/2;
        }else if(shape==='arch'){
          safeX=x+w*.15;safeY=y+h*.23;safeW=w*.70;safeH=h*.70;
        }else if(shape==='rounded'){
          safeX=x+17;safeY=y+17;safeW=w-34;safeH=h-34;
        }
        const scale=Math.min(safeW/iw,safeH/ih);
        const rw=iw*scale,rh=ih*scale;
        c.drawImage(img,safeX+(safeW-rw)/2,safeY+(safeH-rh)/2,rw,rh);
      }
    }
    c.restore();
  }
  function framedContainedCover(c,img,x,y,w,h,shape='classic'){
    c.save();framePath(c,x,y,w,h,shape);c.clip();
    imageContain(c,img,x,y,w,h,shape);
    c.restore();
    c.save();framePath(c,x,y,w,h,shape);c.strokeStyle=C.gold;c.lineWidth=2.2;c.stroke();c.restore();
  }
  function framePath(c,x,y,w,h,shape){
    const selected=['classic','rounded','circle','arch'].includes(shape)?shape:'classic';
    c.beginPath();
    if(selected==='circle'){
      const radius=Math.min(w,h)*.49;c.arc(x+w/2,y+h/2,radius,0,Math.PI*2);
    }else if(selected==='rounded'){
      const r=Math.min(w,h)*.08;c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);
    }else if(selected==='arch'){
      c.moveTo(x,y+h);c.lineTo(x,y+h*.33);c.bezierCurveTo(x,y-h*.1,x+w,y-h*.1,x+w,y+h*.33);c.lineTo(x+w,y+h);
    }else c.rect(x,y,w,h);
    c.closePath();
  }
  function framedImage(c,img,x,y,w,h,emptyLabel,shape='classic'){
    c.save();framePath(c,x,y,w,h,shape);c.clip();imageCover(c,img,x,y,w,h,emptyLabel);c.restore();
    c.save();framePath(c,x,y,w,h,shape);c.strokeStyle=C.gold;c.lineWidth=2.2;c.stroke();c.restore();
  }
  function editorial(settings,key,fallback){const value=settings&&typeof settings[key]==='string'&&settings[key].trim()?settings[key].trim():fallback;return value;}
  function crest(ctx,logo,cx,cy,diameter){
    if(!logo)return;
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,diameter/2+7,0,Math.PI*2);
    ctx.fillStyle='#fffdf9';ctx.fill();ctx.clip(); // Never print square JPEG corners.
    const s=Math.min((diameter-6)/logo.naturalWidth,(diameter-6)/logo.naturalHeight);
    const w=logo.naturalWidth*s,h=logo.naturalHeight*s;
    ctx.drawImage(logo,cx-w/2,cy-h/2,w,h);
    ctx.restore();
  }
  function pageCover(ctx,img,year,department,demo,degree='PhD',title='Our Legacy',subtitle='The Class Yearbook',logo=null,settings={}){
    velvetSurface(ctx);
    border(ctx,38,38,751,1093);
    crest(ctx,logo,413,105,84);
    type(ctx,'FEDERAL UNIVERSITY OF TECHNOLOGY, MINNA',413,167,17,sans,'#eadbe9','center','600');
    line(ctx,344,196,483,196,C.gold,2);
    if(title.toLowerCase()==='our legacy'){
      type(ctx,'OUR',413,283,81,serif,'#ffffff','center','600');
      type(ctx,'Legacy',413,371,96,serif,foil(ctx,200,275,650,375),'center');
    }else{
      let size=62;while(size>30){ctx.font=`600 ${size}px ${serif}`;if(ctx.measureText(title).width<650)break;size-=2;}
      type(ctx,title,413,337,size,serif,foil(ctx,160,290,660,380),'center','600',650);
    }
    type(ctx,(degreeLabel(degree)+' · '+subtitle.toUpperCase()).slice(0,63),413,421,15,sans,'#e6d7e6','center','600',660);
    if((settings.coverShape||'classic')==='classic')rect(ctx,84,468,659,396,'#bba07c');framedContainedCover(ctx,img,91,475,645,382,settings.coverShape||'classic');
    type(ctx,year,413,935,44,serif,foil(ctx,280,900,550,940),'center','600');
    type(ctx,department.toUpperCase(),413,988,15,sans,'#ebe0ed','center','600',630);
    type(ctx,'SCHOOL OF SCIENCE AND TECHNOLOGY EDUCATION',413,1023,14,sans,'#d6c1df','center','600',620);
    if(demo)type(ctx,'DESIGN PREVIEW · SAMPLE EDITION',413,1084,12,sans,'#f2d2a6','center','600');
  }
  function pageOpening(ctx,year,pageNo,settings={}){
    vellumSurface(ctx);rect(ctx,0,0,23,1170,'#3c194d');rect(ctx,23,0,6,1170,C.gold);line(ctx,74,71,753,71,'#d7bd94',1);line(ctx,74,1092,753,1092,'#d7bd94',1);
    line(ctx,110,181,716,181,C.gold,2);
    type(ctx,'01   /   THE OPENING NOTE',111,154,15,sans,'#916839','left','600');
    const heading=editorial(settings,'openingHeading','To the minds that made this journey matter.');
    let size=67,headingLines=[];
    for(;size>=32;size-=2){headingLines=wrap(ctx,heading,609,size,serif);if(headingLines.length<=5)break;}
    const leading=size*1.2;
    headingLines.slice(0,5).forEach((line,j)=>type(ctx,line,109,290+j*leading,size,serif,C.purple));
    const afterTitle=Math.min(760,Math.max(480,290+(headingLines.length-1)*leading+73));
    line(ctx,110,afterTitle,215,afterTitle,C.gold,4);
    const message=editorial(settings,'openingText','We came together in pursuit of knowledge, and found friendship, resilience and a community along the way. Every portrait in these pages preserves a chapter of the story we share.');
    const bottomLimit=1015;
    let bodySize=24,rows=[];
    for(;bodySize>=14;bodySize--){rows=wrap(ctx,message,606,bodySize,serif);if(rows.length*bodySize*1.5<=bottomLimit-(afterTitle+68))break;}
    paragraph(ctx,message,111,afterTitle+67,600,bodySize,bodySize*1.5,serif,'#5d4b63',Math.floor((bottomLimit-afterTitle-68)/(bodySize*1.5)));
    type(ctx,'WITH PRIDE, CLASS OF '+year,111,1059,15,sans,'#a27d51','left','600');
    footer(ctx,pageNo);
  }
  function pagePortrait(ctx,p,img,i,pageNo,year,degree,logo=null){
    rect(ctx,0,0,827,1170,C.paper);rect(ctx,0,0,827,22,C.purple);
    type(ctx,'OUR LEGACY',79,84,18,serif,C.purple,'left','600');
    crest(ctx,logo,413,63,53);
    type(ctx,p.preview?'PRIVATE PAGE PREVIEW':'THE SCHOLARS   /   '+String(i+1).padStart(2,'0'),748,84,13,sans,'#9b7950','right','600');
    line(ctx,78,106,750,106,'#d8c7d8',1);
    rect(ctx,79,146,669,740,'#e9e0eb');imageCover(ctx,img,85,152,657,728,'PORTRAIT PHOTO');
    stroke(ctx,79,146,669,740,'#b8a1bb',1.4);
    fitting(ctx,p.fullName||'Our Scholar',79,977,667,51,27,C.purple);
    paragraph(ctx,p.technologyOption||'',79,1019,670,16,23,sans,'#99764c',2,'600');
    footer(ctx,pageNo,`FUT MINNA  ·  ${degreeLabel(degree)} ${year}`);
  }
  function pageStory(ctx,p,i,pageNo,year,degree){
    rect(ctx,0,0,827,1170,C.ivory);
    rect(ctx,0,0,86,1170,C.purple);
    type(ctx,'✦',43,96,36,serif,C.gold,'center');
    type(ctx,p.preview?'STORY · UNPUBLISHED PREVIEW':'THEIR STORY',130,166,19,sans,'#ab875a','left','600');
    line(ctx,129,195,737,195,C.gold,2);
    type(ctx,'“',124,335,132,serif,'#d2b6d8');
    const message='“'+(p.message||'A story worth preserving for future generations.')+'”';
    // Fit short reflections elegantly and long 600-character messages safely
    // above the metadata panel without allowing overlap.
    let size=29;
    while(size>16 && wrap(ctx,message,560,size,serif).length*size*1.48>385)size-=1;
    const leading=size*1.48;
    paragraph(ctx,message,144,383,560,size,leading,serif,'#493651',Math.floor(385/leading));
    line(ctx,129,810,737,810,'#d1c4cc',1);
    type(ctx,'THE SCHOLAR',131,844,13,sans,'#a67e4e','left','600');
    fitting(ctx,p.fullName||'Our Scholar',129,896,579,36,20,C.purple);
    if(p.technologyOption){
      type(ctx,'TECHNOLOGY OPTION',131,954,12,sans,'#a67e4e','left','600');
      paragraph(ctx,p.technologyOption,131,982,278,16,23,sans,C.ink,3);
      type(ctx,'PLACE OF WORK',433,954,12,sans,'#a67e4e','left','600');
      paragraph(ctx,p.workplace||'—',433,982,266,16,23,sans,C.ink,3);
    }else{
      type(ctx,'PLACE OF WORK',131,958,13,sans,'#a67e4e','left','600');
      paragraph(ctx,p.workplace||'—',131,990,565,18,26,sans,C.ink,2);
    }
    footer(ctx,pageNo,`FUT MINNA  ·  ${degreeLabel(degree)} ${year}`);
  }
  // A complete editorial scholar profile on ONE A4 page: portrait, credentials,
  // workplace, consented directory information and an authentic personal message.
  function pageScholar(ctx,p,img,i,pageNo,year,degree,logo=null,settings={}){
    vellumSurface(ctx);
    rect(ctx,0,0,25,1170,C.purple);
    const header=ctx.createLinearGradient(25,0,827,170);header.addColorStop(0,'#260d3a');header.addColorStop(.67,'#4b2565');header.addColorStop(1,'#6c4187');rect(ctx,25,0,802,170,header);
    rect(ctx,25,166,802,4,C.gold);
    line(ctx,62,53,768,53,'#94719b',.65);
    if(logo)crest(ctx,logo,108,108,76);
    else {ctx.save();ctx.beginPath();ctx.arc(106,109,34,0,Math.PI*2);ctx.strokeStyle=C.gold;ctx.lineWidth=1.3;ctx.stroke();ctx.restore();type(ctx,'FUT',106,117,16,sans,'#e8d5f0','center','700');}
    type(ctx,'FEDERAL UNIVERSITY OF TECHNOLOGY, MINNA',174,91,17,sans,'#e9dced','left','600');
    type(ctx,'POSTGRADUATE YEARBOOK   /   OUR LEGACY',174,123,13,sans,'#d4b884','left','600');
    type(ctx,degreeLabel(degree)+'  ·  '+year,754,145,12,sans,'#e2d4e8','right','600');
    // Photo intentionally remains full-colour. No generated replacement or face editing.
    if((settings.portraitShape||'classic')==='classic')rect(ctx,62,208,396,577,'#d8ccd7');framedImage(ctx,img,70,216,380,561,'SCHOLAR PORTRAIT',settings.portraitShape||'classic');
    rect(ctx,62,744,396,41,'#321948d0');
    type(ctx,'SSTE  ·  INDUSTRIAL & TECHNOLOGY EDUCATION',82,771,12,sans,'#f2e6ec','left','600',347);
    // Right-hand editorial sidebar.
    type(ctx,p.preview?'PRIVATE PROOF':'THE SCHOLARS    /    '+String(i+1).padStart(2,'0'),483,224,13,sans,'#a27847','left','700');
    line(ctx,483,244,755,244,C.gold,2);
    const name=String(p.fullName||'Our Scholar').trim();let nameSize=41,nameLines=[];
    for(;nameSize>=20;nameSize-=1){nameLines=wrap(ctx,name,271,nameSize,serif,'600');if(nameLines.length<=3)break;}
    const nlead=Math.min(47,nameSize*1.2);
    nameLines.slice(0,3).forEach((str,j)=>type(ctx,str,483,295+j*nlead,nameSize,serif,C.purple,'left','600',272));
    const label=(txt,y)=>type(ctx,txt,484,y,11,sans,'#966d47','left','700');
    label('TECHNOLOGY OPTION',468);
    paragraph(ctx,p.technologyOption||'—',484,494,270,16,22,sans,C.ink,3,'600');
    line(ctx,483,552,751,552,'#d8c8ce',1);
    label('PLACE OF WORK',575);
    paragraph(ctx,p.workplace||'—',484,602,268,16,22,sans,C.ink,3);
    line(ctx,483,658,751,658,'#d8c8ce',1);
    label('CLASS DIRECTORY  ·  SHARED BY CONSENT',680);
    const directory=[['PHONE',p.phone],['EMAIL',p.email],['MATRIC',p.matricNo]].filter(([_,value])=>value);
    if(!directory.length){
      paragraph(ctx,'Contact details are not shared in this edition.',484,715,267,13,20,sans,'#85768b',3);
    }else{
      directory.forEach(([field,value],i)=>{
        const y=710+i*34;
        type(ctx,field,484,y,10,sans,'#98734e','left','700');
        type(ctx,value,552,y,field==='EMAIL'?13:14,sans,C.ink,'left','500',199);
      });
    }
    // Full-width reflection on a softly tinted panel, never a second page.
    rect(ctx,62,811,694,272,'#ece2df');rect(ctx,62,811,5,272,C.gold);
    type(ctx,'IN THEIR OWN WORDS',91,852,13,sans,'#956c43','left','700');
    line(ctx,91,865,726,865,'#cfb8ac',.8);
    const message='“'+(p.message||'A journey worth preserving for generations to come.')+'”';
    let qsize=22,wrapped=[];
    for(;qsize>=11;qsize--){wrapped=wrap(ctx,message,627,qsize,serif);if(wrapped.length*qsize*1.42<=174)break;}
    paragraph(ctx,message,93,901,625,qsize,qsize*1.42,serif,'#493950',Math.floor(174/(qsize*1.42)),'normal');
    line(ctx,62,1110,755,1110,'#baa2bc',1);
    type(ctx,'OUR LEGACY  /  '+degreeLabel(degree)+' '+year,66,1136,12,sans,'#7b6681','left','600');
    type(ctx,String(pageNo).padStart(2,'0'),751,1136,17,serif,'#8f6c92','right','600');
  }
  function pageClosing(ctx,year,degree,logo=null,settings={}){
    velvetSurface(ctx);
    border(ctx,39,39,749,1091);crest(ctx,logo,413,311,130);
    const heading=editorial(settings,'closingHeading','The story continues.');
    let closingSize=79,closingLines=[];
    for(;closingSize>=31;closingSize-=2){closingLines=wrap(ctx,heading,650,closingSize,serif);if(closingLines.length<=3)break;}
    const closingLead=closingSize*1.2;
    closingLines.slice(0,3).forEach((line,j)=>type(ctx,line,413,466+j*closingLead,closingSize,serif,j===0?C.white:foil(ctx,150,430,690,650),'center','500',650));
    const dividerY=Math.min(754,500+closingLines.length*closingLead);
    line(ctx,341,dividerY,487,dividerY,C.gold,2);
    const message=editorial(settings,'closingText','One class. Many stories. A shared legacy.');
    let messageSize=20,lines=[];
    for(;messageSize>=13;messageSize--){lines=wrap(ctx,message,625,messageSize,sans,'600');if(lines.length*messageSize*1.5<155)break;}
    const messageLead=messageSize*1.5;
    lines.slice(0,6).forEach((line,j)=>type(ctx,line,413,dividerY+60+j*messageLead,messageSize,sans,'#f5e9ef','center','600',650));
    type(ctx,`${degreeLabel(degree)} CLASS OF ${year}`,413,941,26,serif,'#f1d7a7','center');
    type(ctx,'FEDERAL UNIVERSITY OF TECHNOLOGY, MINNA',413,1012,14,sans,'#e1cfe4','center','600');
  }

  // Coordinator-authored A4 pages use the same luminous-paper palette as scholar pages.
  function customTop(ctx,kicker,title,subtitle,year,degree){
    vellumSurface(ctx);rect(ctx,0,0,22,1170,'#371447');rect(ctx,22,0,7,1170,C.gold);
    const grad=ctx.createLinearGradient(29,0,827,210);grad.addColorStop(0,'#301443');grad.addColorStop(.7,'#52276c');grad.addColorStop(1,'#714589');rect(ctx,29,0,798,202,grad);
    type(ctx,'OUR LEGACY  /  '+kicker.toUpperCase(),77,71,14,sans,'#e8ce9e','left','700');
    let size=53,lines=[];for(;size>=24;size-=1){lines=wrap(ctx,title||'Academic Leadership',660,size,serif,'600');if(lines.length<=2)break;}
    lines.slice(0,2).forEach((line,i)=>type(ctx,line,76,135+i*size*1.1,size,serif,'#fff5ea','left','600',675));
    type(ctx,subtitle||('FEDERAL UNIVERSITY OF TECHNOLOGY, MINNA'),78,248,16,sans,'#85603b','left','600',669);
    line(ctx,76,269,752,269,C.gold,2);
    line(ctx,76,1108,753,1108,'#b79c72',1);
    type(ctx,degreeLabel(degree)+'  ·  '+year,79,1135,13,sans,'#8a6d85','left','600');
  }
  function pageLeadership(ctx,page,images,pageNo,year,degree){
    customTop(ctx,'Academic Leadership',page.title,page.subtitle,year,degree);
    const cols=[{x:79,role:'THE DEAN',name:page.deanName,title:page.deanRole,img:images.deanPhotoId},
     {x:308,role:'HEAD OF DEPARTMENT',name:page.hodName,title:page.hodRole,img:images.hodPhotoId},
     {x:537,role:'PG COORDINATOR',name:page.pgName,title:page.pgRole,img:images.pgPhotoId}];
    cols.forEach(p=>{
     // Formal rectangular portrait; full photograph, without face transformations.
     rect(ctx,p.x-4,302,219,356,'#e3d3db');framedImage(ctx,p.img,p.x,307,211,343,'ACADEMIC PORTRAIT','classic');
     line(ctx,p.x,673,p.x+210,673,C.gold,2);
     type(ctx,p.role,p.x,706,12,sans,'#9c7947','left','700',211);
     let ns=24,words=[];for(;ns>=15;ns--){words=wrap(ctx,p.name||'Name to be added',210,ns,serif,'600');if(words.length<=3)break;}
     words.slice(0,3).forEach((ln,i)=>type(ctx,ln,p.x,742+i*ns*1.17,ns,serif,C.purple,'left','600',211));
     paragraph(ctx,p.title||'',p.x,832,208,15,21,sans,'#695a6d',4);
    });
    if(page.body){rect(ctx,76,919,675,143,'#eee5dd');rect(ctx,76,919,5,143,C.gold);let size=18,lines=[];for(;size>=13;size--){lines=wrap(ctx,page.body,613,size,serif);if(lines.length*size*1.45<108)break;}
     paragraph(ctx,page.body,100,954,613,size,size*1.45,serif,'#5e4d60',Math.floor(105/(size*1.45)));}
    else type(ctx,'HONOURING THE LEADERS WHO GUIDED OUR ACADEMIC JOURNEY',413,986,14,sans,'#a17a4f','center','600',650);
    type(ctx,String(pageNo).padStart(2,'0'),745,1135,15,serif,'#926d9e','right');
  }
  function pageEditorial(ctx,page,img,pageNo,year,degree){
    customTop(ctx,'Special Feature',page.title,page.subtitle,year,degree);
    let bodyY=339;
    if(page.imageFileId){rect(ctx,78,312,673,492,'#c1a9b4');framedImage(ctx,img,83,317,663,482,'FEATURE PHOTOGRAPH','rounded');bodyY=846;}
    const left=page.imageFileId?96:100,maxW=page.imageFileId?635:625,remaining=page.imageFileId?210:675;
    if(!page.imageFileId){line(ctx,101,337,220,337,C.gold,5);bodyY=399;}
    let size=page.imageFileId?20:28,lines=[];for(;size>=14;size--){lines=wrap(ctx,page.body,maxW,size,serif);if(lines.length*size*1.5<=remaining)break;}
    paragraph(ctx,page.body||'',left,bodyY,maxW,size,size*1.5,serif,'#513e58',Math.floor(remaining/(size*1.5)));
    type(ctx,String(pageNo).padStart(2,'0'),745,1135,15,serif,'#926d9e','right');
  }
  function dataURLToBytes(data){
    const raw=atob(data.split(',')[1]);const arr=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i);
    return arr;
  }
  async function raster(render){const {canvas,ctx}=createPage();render(ctx);const bytes=dataURLToBytes(canvas.toDataURL('image/jpeg',.89));canvas.width=1;canvas.height=1;await new Promise(resolve=>setTimeout(resolve,0));return bytes;}

  // A small image-based PDF writer. All pages are rasterized to JPEG by the browser.
  function makePDF(jpegs){
    const encoder=new TextEncoder();const fragments=[];let size=0;
    const offsets=[0];
    const add=(thing)=>{const b=typeof thing==='string'?encoder.encode(thing):thing;fragments.push(b);size+=b.length;};
    const object=(id,body)=>{offsets[id]=size;add(`${id} 0 obj\n`);add(body);add('\nendobj\n');};
    add('%PDF-1.4\n%OURLEGACY\n');
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    const kids=jpegs.map((_,i)=>`${5+i*3} 0 R`).join(' ');
    object(2,`<< /Type /Pages /Kids [ ${kids} ] /Count ${jpegs.length} >>`);
    jpegs.forEach((jpeg,i)=>{
      const iid=3+i*3,cid=4+i*3,pid=5+i*3;
      offsets[iid]=size;add(`${iid} 0 obj\n<< /Type /XObject /Subtype /Image /Width 1654 /Height 2339 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);add(jpeg);add('\nendstream\nendobj\n');
      const commands='q\n595.28 0 0 841.89 0 0 cm\n/Im1 Do\nQ\n';
      object(cid,`<< /Length ${commands.length} >>\nstream\n${commands}endstream`);
      object(pid,`<< /Type /Page /Parent 2 0 R /MediaBox [ 0 0 595.28 841.89 ] /Resources << /XObject << /Im1 ${iid} 0 R >> >> /Contents ${cid} 0 R >>`);
    });
    const xref=size;add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    const output=new Uint8Array(size);let off=0;for(const part of fragments){output.set(part,off);off+=part.length;}
    return new Blob([output],{type:'application/pdf'});
  }
  async function download({edition='',profiles=[],coverFileId=null,demo=false,year='2025/2026',degree='PhD',title='Our Legacy',subtitle='The Class Yearbook',department='Industrial and Technology Education',settings={},customPages=[],imageSrc}){
    // Access is checked again inside the actual PDF exporter, not only on the button.
    // A published album is still browsable; this protects the site's official complete-book export.
    if(location.protocol!=='file:'){
      const response=await fetch('/api/book-access?edition='+encodeURIComponent(edition),{credentials:'same-origin',cache:'no-store'});
      if(!response.ok||!(await response.json()).authorized)throw new Error('Verified classmate access is required to export the complete yearbook.');
    }
    if(document.fonts?.ready)await document.fonts.ready;
    const approved=profiles.length?profiles:(demo?Array.from({length:3},(_,i)=>({id:`demo-${i}`,fullName:`Your Classmate ${String(i+1).padStart(2,'0')}`,technologyOption:['Electrical and Electronics Technology','Automobile Technology','Building Technology'][i],workplace:'FUT Minna · Preview card',message:'A story worth preserving for future generations.',phone:'0800 000 0000',email:'scholar@example.org',matricNo:'SAMPLE/0000',photoFileId:null})):[]);
    const photos=await Promise.all(approved.map(p=>loadJpeg(p.photoFileId?imageSrc(p.photoFileId):null)));
    const cover=await loadJpeg(coverFileId?imageSrc(coverFileId):null);
    const cleanCrest=await window.OurLegacyCrest?.getDataUrl?.();
    const logo=await loadJpeg(cleanCrest||'/api/crest');
    const ordered=window.OurLegacyPageOrder.build(approved,customPages);
    const customPhotos={};
    await Promise.all(ordered.filter(u=>u.kind==='custom').map(async unit=>{
      const page=unit.page,photos={};
      const slots=page.pageType==='leadership'?['deanPhotoId','hodPhotoId','pgPhotoId']:['imageFileId'];
      await Promise.all(slots.map(async slot=>{photos[slot]=page[slot]?await loadJpeg(imageSrc(page[slot])):null;}));
      customPhotos[page.id]=photos;
    }));
    const pages=[];
    for(const unit of ordered){
      if(unit.kind==='cover')pages.push(await raster(ctx=>pageCover(ctx,cover,year,department,demo,degree,title,subtitle,logo,settings)));
      else if(unit.kind==='opening')pages.push(await raster(ctx=>pageOpening(ctx,year,pages.length+1,settings)));
      else if(unit.kind==='scholar'){
        const i=unit.scholarIndex;
        pages.push(await raster(ctx=>pageScholar(ctx,approved[i],photos[i],i,pages.length+1,year,degree,logo,settings)));
      }else if(unit.kind==='custom'){
        const p=unit.page,img=customPhotos[p.id]||{};
        if(p.pageType==='leadership')pages.push(await raster(ctx=>pageLeadership(ctx,p,img,pages.length+1,year,degree)));
        else pages.push(await raster(ctx=>pageEditorial(ctx,p,img.imageFileId||null,pages.length+1,year,degree)));
      }else if(unit.kind==='closing')pages.push(await raster(ctx=>pageClosing(ctx,year,degree,logo,settings)));
    }
    const blob=makePDF(pages);
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`FUT_Minna_${degreeLabel(degree)}_Yearbook_${year.replace(/\W/g,'-')}${demo?'_PREVIEW':''}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
    return {pages:pages.length,bytes:blob.size};
  }
  async function downloadSingle({profile,year='2025/2026',degree='PhD',settings={},imageSrc}){
    if(!profile || !profile.id)throw new Error('Select a published scholar profile.');
    if(document.fonts?.ready)await document.fonts.ready;
    const photo=await loadJpeg(profile.photoDataUrl || (profile.photoFileId?imageSrc(profile.photoFileId):null));
    const cleanCrest=await window.OurLegacyCrest?.getDataUrl?.();
    const logo=await loadJpeg(cleanCrest||'/api/crest');
    // The exact same one-page scholar layout as the complete yearbook.
    const pages=[await raster(ctx=>pageScholar(ctx,profile,photo,0,1,year,degree,logo,settings))];
    const blob=makePDF(pages),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;
    a.download=`FUT_Minna_${degreeLabel(degree)}_${year.replace(/\W/g,'-')}_${String(profile.fullName||'Scholar').replace(/[^a-zA-Z0-9]+/g,'_').slice(0,35)}${profile.preview?'_PREVIEW':''}.pdf`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
    return {pages:1,bytes:blob.size};
  }
  window.YearbookPDF={download,downloadSingle};
})();
