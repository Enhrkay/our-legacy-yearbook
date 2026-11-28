/*
 * OUR LEGACY — shared university crest presentation.
 * The logo is saved as a JPEG by the existing Apps Script upload workflow,
 * which can bake a transparent PNG's white surround back into the image.
 * Remove only edge-connected light background pixels in the browser, then
 * use that same in-memory PNG for the website and PDF. Nothing is written to
 * Sheets/Drive, and the original uploaded image is never modified.
 */
(() => {
  'use strict';
  let revision=0, cache=null;
  const TARGETS='img[src^="/api/crest"],img[data-legacy-crest]';
  const background=(d,i)=>{
    const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];
    if(a<32)return true;
    const low=Math.min(r,g,b),high=Math.max(r,g,b);
    return low>=215 && (high-low)<=50;
  };
  function clean(image){
    const maximum=1600;
    const scale=Math.min(1,maximum/Math.max(image.naturalWidth,image.naturalHeight));
    const width=Math.max(1,Math.round(image.naturalWidth*scale));
    const height=Math.max(1,Math.round(image.naturalHeight*scale));
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context)throw new Error('Canvas unavailable');
    context.clearRect(0,0,width,height);
    context.drawImage(image,0,0,width,height);
    const frame=context.getImageData(0,0,width,height),data=frame.data;
    const count=width*height,seen=new Uint8Array(count),queue=new Int32Array(count);
    let head=0,tail=0;
    function visit(x,y){
      const p=y*width+x;
      if(seen[p]||!background(data,p*4))return;
      seen[p]=1;queue[tail++]=p;
    }
    // Walk only through the light/transparent exterior, never through the
    // coloured university ring or the white text panel enclosed by it.
    for(let x=0;x<width;x++){visit(x,0);visit(x,height-1);}
    for(let y=0;y<height;y++){visit(0,y);visit(width-1,y);}
    while(head<tail){
      const p=queue[head++],x=p%width,y=Math.floor(p/width);
      if(x>0)visit(x-1,y);
      if(x+1<width)visit(x+1,y);
      if(y>0)visit(x,y-1);
      if(y+1<height)visit(x,y+1);
    }
    let minX=width,minY=height,maxX=-1,maxY=-1;
    for(let i=0;i<count;i++){
      if(seen[i])data[i*4+3]=0;
      else if(data[i*4+3]>20){
        const x=i%width,y=Math.floor(i/width);
        if(x<minX)minX=x;if(y<minY)minY=y;
        if(x>maxX)maxX=x;if(y>maxY)maxY=y;
      }
    }
    context.putImageData(frame,0,0);
    // Tight transparent trim lets the true seal fill its circular frame.
    if(maxX<minX||maxY<minY)return canvas.toDataURL('image/png');
    const margin=Math.round(Math.min(width,height)*.013);
    const x=Math.max(0,minX-margin),y=Math.max(0,minY-margin);
    const w=Math.min(width-x,maxX-minX+1+margin*2);
    const h=Math.min(height-y,maxY-minY+1+margin*2);
    const square=Math.max(w,h);
    const result=document.createElement('canvas');result.width=square;result.height=square;
    result.getContext('2d').drawImage(canvas,x,y,w,h,(square-w)/2,(square-h)/2,w,h);
    return result.toDataURL('image/png');
  }
  async function getDataUrl(){
    if(cache)return cache;
    const atStart=revision;
    cache=(async()=>{
      const result=await fetch('/api/crest',{cache:'no-store',credentials:'same-origin'});
      if(!result.ok)return null;
      const imageBlob=await result.blob();
      const url=URL.createObjectURL(imageBlob);
      try{
        const image=new Image();
        await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});
        return clean(image);
      }finally{URL.revokeObjectURL(url);}
    })().catch(()=>null).then(url=>atStart===revision?url:null);
    return cache;
  }
  let scheduled=false;
  function sync(){
    if(scheduled)return;
    scheduled=true;
    queueMicrotask(async()=>{
      scheduled=false;
      const targets=Array.from(document.querySelectorAll(TARGETS)).filter(img=>img.getAttribute('src')?.startsWith('/api/crest'));
      if(!targets.length)return;
      const version=revision,url=await getDataUrl();
      if(version!==revision||!url)return;
      for(const img of targets){
        if(!img.isConnected||!img.getAttribute('src')?.startsWith('/api/crest'))continue;
        img.dataset.legacyCrest='clean';
        img.src=url;
        img.style.display='block';
      }
    });
  }
  function invalidate(){revision++;cache=null;sync();}
  new MutationObserver(sync).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
  window.OurLegacyCrest=Object.freeze({getDataUrl,invalidate,sync});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
})();
