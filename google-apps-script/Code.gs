/**
 * OUR LEGACY | FUT Minna Yearbook Studio · Edition-aware Google Sheets / Drive.
 * BOUND SCRIPT: Extensions → Apps Script in a private Google spreadsheet.
 * Script property YEARBOOK_API_SECRET must match Vercel APPS_SCRIPT_SECRET.
 * Execute the initialiseYearbook() function once before deployment.
 * Deploy as web app: Execute as Me / Anyone; never expose the API secret.
 * Existing v2 `YearbookProfiles` rows are retained and assigned to PhD 2025/2026.
 */
const YB_SHEET='YearbookProfiles';
const YB_EDITIONS='YearbookEditions';
const YB_PAGES='YearbookPages';
const YB_PAGE_FIELDS=['id','editionKey','pageType','title','subtitle','body','placement','sortOrder','published','imageFileId','deanName','deanRole','deanPhotoId','hodName','hodRole','hodPhotoId','pgName','pgRole','pgPhotoId','createdAt','updatedAt'];
const YB_FIELDS=['id','createdAt','cohort','fullName','matricNo','workplace','technologyOption','message','email','phone','shareContact','shareMatric','photoFileId','status','consentPublic','consentPrint','degree','editHash','editUntil','updatedAt','sortOrder','bookAccessHash','bookAccessUntil','bookAccessVersion'];
const YB_ED_FIELDS=['editionKey','degree','cohort','title','subtitle','open','published','coverFileId','createdAt','heroHeadline','heroDescription','introQuote','introHeading','introText','openingHeading','openingText','closingHeading','closingText','portraitShape','coverShape','bookDownloadEnabled','bookAccessEpoch'];
function doGet(){return ContentService.createTextOutput('OUR LEGACY · Yearbook service').setMimeType(ContentService.MimeType.TEXT);}
function doPost(e){
 try {
  const q=JSON.parse((e&&e.postData&&e.postData.contents)||'{}');
  const secret=PropertiesService.getScriptProperties().getProperty('YEARBOOK_API_SECRET');
  if(!secret||q.secret!==secret)return ybJson_({ok:false,error:'UNAUTHORIZED'});
  const action=String(q.action||'');
  const write=['setBrandLogo','removeBrandLogo','submit','setStatus','setCover','createEdition','editionSettings','updateProfile','createEditLink','editSubmit','deleteProfile','moveProfile','adminCreateProfile','issueBookAccess','redeemBookAccess','revokeBookAccess','savePage','deletePage','movePage','setPagePhoto'].includes(action);
  let lock=null;
  if(write){lock=LockService.getScriptLock();lock.waitLock(25000);}
  try {
   let output;
   switch(action){
    case 'brand':output=ybBrand_();break;
    case 'brandImage':output=ybBrandImage_();break;
    case 'setBrandLogo':output=ybSetBrandLogo_(q);break;
    case 'removeBrandLogo':output=ybRemoveBrandLogo_();break;
    case 'editions':output=ybListEditions_(false);break;
    case 'public':output=ybPublic_(q.edition);break;
    case 'savePage':output=ybSavePage_(q);break;
    case 'deletePage':output=ybDeletePage_(q);break;
    case 'movePage':output=ybMovePage_(q);break;
    case 'setPagePhoto':output=ybSetPagePhoto_(q);break;
    case 'bookAccessStatus':output=ybBookStatus_(q);break;
    case 'issueBookAccess':output=ybIssueBook_(q);break;
    case 'redeemBookAccess':output=ybRedeemBook_(q);break;
    case 'revokeBookAccess':output=ybRevokeBook_(q);break;
    case 'adminList':output={ok:true,branding:ybBrand_(),editions:ybListEditions_(true).editions,profiles:ybReadAll_(ybSheet_()),pages:ybPageRows_(null,true)};break;
    case 'submit':output=ybSubmit_(q,false);break;
    case 'adminCreateProfile':output=ybSubmit_(q,true);break;
    case 'setStatus':output=ybStatus_(q);break;
    case 'setCover':output=ybSetCover_(q);break;
    case 'getImage':output=ybGetImage_(q);break;
    case 'createEdition':output=ybCreateEdition_(q);break;
    case 'editionSettings':output=ybEditionSettings_(q);break;
    case 'updateProfile':output=ybUpdate_(q,false);break;
    case 'createEditLink':output=ybCreateEdit_(q);break;
    case 'editRead':output=ybEditRead_(q);break;
    case 'editSubmit':output=ybUpdate_(q,true);break;
    case 'deleteProfile':output=ybDelete_(q);break;
    case 'moveProfile':output=ybMove_(q);break;
    default:throw new Error('UNKNOWN_ACTION');
   }
   return ybJson_(output);
  }finally{if(lock)lock.releaseLock();}
 }catch(err){return ybJson_({ok:false,error:String(err.message||err)});}
}
function ybJson_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
function ybSheet_(name=YB_SHEET,headers=YB_FIELDS){
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 if(!ss)throw new Error('OPEN_SCRIPT_FROM_GOOGLE_SHEET');
 let s=ss.getSheetByName(name);
 if(!s)s=ss.insertSheet(name);
 // getLastColumn() returns zero on a completely empty, already-created worksheet.
 // Never request a zero-width range: it throws before the headers can be installed.
 const lastColumn=s.getLastColumn();
 const current=lastColumn>0?s.getRange(1,1,1,lastColumn).getValues()[0].map(v=>String(v).trim()):[];
 if(!current.some(Boolean)){
  // A blank first row above real records is suspicious; protect those records.
  if(s.getLastRow()>1)throw new Error('SHEET_HEADER_MISSING_'+name);
  if(s.getMaxColumns()<headers.length)s.insertColumnsAfter(s.getMaxColumns(),headers.length-s.getMaxColumns());
  s.getRange(1,1,1,headers.length).setValues([headers]);
  s.setFrozenRows(1);
  s.getRange(1,1,1,headers.length).setFontWeight('bold').setFontColor('#fff').setBackground('#35184f');
 }else{
  // Preserve every existing row and column; extend only if required.
  const missing=headers.filter(k=>!current.includes(k));
  if(missing.length){
   const total=lastColumn+missing.length;
   if(s.getMaxColumns()<total)s.insertColumnsAfter(s.getMaxColumns(),total-s.getMaxColumns());
   s.getRange(1,lastColumn+1,1,missing.length).setValues([missing]);
  }
 }
 return s;
}
function ybHeader_(s){const arr=s.getRange(1,1,1,s.getLastColumn()).getValues()[0].map(String),map={};arr.forEach((v,i)=>map[v]=i+1);return map;}
function ybReadAll_(sheet){
 const rows=sheet.getDataRange().getValues(),headers=rows.shift().map(String);
 return rows.map((values,i)=>{const r={rowNumber:i+2};headers.forEach((key,j)=>r[key]=values[j]===null||values[j]===undefined?'':String(values[j]));if(!r.degree)r.degree='PhD';return r;}).filter(x=>x.id||x.editionKey);
}
function ybCell_(s,row,key,val){const col=ybHeader_(s)[key];if(!col)throw new Error('INVALID_COLUMN_'+key);s.getRange(row,col).setValue(val);}
function ybString_(value,length){const s=String(value||'').trim().slice(0,length);return /^[=+@\-]/.test(s)?"'"+s:s;}
function ybValidEdition_(key){const m=/^(phd|masters)-(20\d\d)-(20\d\d)$/.exec(String(key||''));if(!m||Number(m[3])!==Number(m[2])+1)throw new Error('INVALID_EDITION');return {editionKey:key,degree:m[1]==='phd'?'PhD':'Masters',cohort:m[2]+'/'+m[3]};}
function ybEditionSheet_(){const s=ybSheet_(YB_EDITIONS,YB_ED_FIELDS);if(s.getLastRow()===1){
 s.appendRow(['phd-2025-2026','PhD','2025/2026','Our Legacy','The Class Yearbook',true,true,'',new Date().toISOString()]);
 s.appendRow(['masters-2025-2026','Masters','2025/2026','Our Legacy','The Class Yearbook',true,true,'',new Date().toISOString()]);
 }return s;
}
const YB_EDITORIAL_KEYS=['heroHeadline','heroDescription','introQuote','introHeading','introText','openingHeading','openingText','closingHeading','closingText','portraitShape','coverShape'];
function ybEditorial_(row){const values={};YB_EDITORIAL_KEYS.forEach(key=>values[key]=row[key]||'');return values;}
function ybShape_(value){const shape=String(value||'classic');return ['classic','rounded','circle','arch'].includes(shape)?shape:'classic';}
function ybEditorialSave_(s,row,q){const max={heroHeadline:110,heroDescription:360,introQuote:220,introHeading:110,introText:550,openingHeading:140,openingText:700,closingHeading:110,closingText:240};for(const [key,size] of Object.entries(max))ybCell_(s,row,key,ybString_(q[key],size));for(const key of ['portraitShape','coverShape'])ybCell_(s,row,key,ybShape_(q[key]));}
function ybListEditions_(admin){const s=ybEditionSheet_();return {ok:true,editions:ybReadAll_(s).filter(r=>admin||r.published==='true').map(r=>({editionKey:r.editionKey,degree:r.degree,cohort:r.cohort,title:r.title,subtitle:r.subtitle,open:r.open==='true',published:r.published==='true',coverFileId:r.coverFileId||null,bookDownloadEnabled:r.bookDownloadEnabled!=='false',...ybEditorial_(r)}))};}
function ybEdition_(key){ybValidEdition_(key);const r=ybReadAll_(ybEditionSheet_()).find(r=>r.editionKey===key);if(!r)throw new Error('EDITION_NOT_FOUND');return r;}
function ybInEdition_(r,key){const parsed=ybValidEdition_(key);return String(r.cohort)===parsed.cohort&&String(r.degree||'PhD').toLowerCase()===parsed.degree.toLowerCase();}
function ybPagesSheet_(){return ybSheet_(YB_PAGES,YB_PAGE_FIELDS);}
function ybPageRows_(edition,admin){return ybReadAll_(ybPagesSheet_()).filter(r=>(!edition||r.editionKey===edition)&&(admin||r.published==='true')).sort((a,b)=>(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0)||String(a.createdAt).localeCompare(String(b.createdAt))).map(r=>{
 const page={id:r.id,editionKey:r.editionKey,pageType:r.pageType,title:r.title,subtitle:r.subtitle,body:r.body,placement:r.placement,sortOrder:Number(r.sortOrder)||0,published:r.published==='true',imageFileId:r.imageFileId||'',deanName:r.deanName||'',deanRole:r.deanRole||'',deanPhotoId:r.deanPhotoId||'',hodName:r.hodName||'',hodRole:r.hodRole||'',hodPhotoId:r.hodPhotoId||'',pgName:r.pgName||'',pgRole:r.pgRole||'',pgPhotoId:r.pgPhotoId||'',createdAt:r.createdAt||''};return page;
 });}
function ybPagePlacement_(value){const v=String(value||'');if(['afterCover','afterOpening','beforeScholars','afterScholars','beforeClosing','afterClosing'].includes(v))return v;
 if(/^afterScholar:[a-f0-9-]{36}$/.test(v))return v;throw new Error('INVALID_PAGE_PLACEMENT');}
function ybPageFind_(id,edition){const r=ybReadAll_(ybPagesSheet_()).find(p=>p.id===id&&p.editionKey===edition);if(!r)throw new Error('PAGE_NOT_FOUND');return r;}
function ybSavePage_(q){ybEdition_(q.edition);const s=ybPagesSheet_(),type=String(q.pageType||'');if(!['leadership','editorial'].includes(type))throw new Error('INVALID_PAGE_TYPE');
 const place=ybPagePlacement_(q.placement);if(place.startsWith('afterScholar:')){const p=ybFind_(place.slice(13));if(!ybInEdition_(p,q.edition))throw new Error('SCHOLAR_IN_DIFFERENT_EDITION');}
 const r=q.id?ybPageFind_(q.id,q.edition):null;const rows=ybReadAll_(s).filter(p=>p.editionKey===q.edition);if(!r&&rows.length>=45)throw new Error('PAGE_LIMIT_REACHED');
 const fields={pageType:type,title:ybString_(q.title,100)||'Academic Leadership',subtitle:ybString_(q.subtitle,170),body:ybString_(q.body,900),placement:place,published:q.published===true?'true':'false',updatedAt:new Date().toISOString()};
 for(const [key,max] of Object.entries({deanName:95,deanRole:115,hodName:95,hodRole:115,pgName:95,pgRole:115}))fields[key]=ybString_(q[key],max);
 if(r){Object.keys(fields).forEach(k=>ybCell_(s,r.rowNumber,k,fields[k]));return {ok:true,id:r.id};}
 const id=Utilities.getUuid(),values={id,editionKey:q.edition,...fields,sortOrder:String(rows.length+1),createdAt:new Date().toISOString()};s.appendRow(Object.keys(ybHeader_(s)).map(key=>values[key]||''));return {ok:true,id};
}
function ybMovePage_(q){const s=ybPagesSheet_(),r=ybPageFind_(q.id,q.edition),items=ybReadAll_(s).filter(p=>p.editionKey===q.edition&&p.placement===r.placement).sort((a,b)=>(Number(a.sortOrder)||0)-(Number(b.sortOrder)||0)||String(a.createdAt).localeCompare(String(b.createdAt)));
 const i=items.findIndex(p=>p.id===r.id),j=i+(q.direction==='up'?-1:1);if(j<0||j>=items.length)return {ok:true};const moved=items.splice(i,1)[0];items.splice(j,0,moved);items.forEach((p,k)=>ybCell_(s,p.rowNumber,'sortOrder',k+1));return {ok:true};}
function ybDeletePage_(q){const s=ybPagesSheet_(),r=ybPageFind_(q.id,q.edition);['imageFileId','deanPhotoId','hodPhotoId','pgPhotoId'].forEach(key=>{if(r[key])try{DriveApp.getFileById(r[key]).setTrashed(true);}catch(e){}});s.deleteRow(r.rowNumber);return {ok:true};}
function ybSetPagePhoto_(q){const s=ybPagesSheet_(),r=ybPageFind_(q.id,q.edition),slot=String(q.slot||'');if(!['imageFileId','deanPhotoId','hodPhotoId','pgPhotoId'].includes(slot))throw new Error('INVALID_PAGE_PHOTO_SLOT');if(slot==='imageFileId'&&r.pageType!=='editorial'||slot!=='imageFileId'&&r.pageType!=='leadership')throw new Error('PAGE_TYPE_MISMATCH');
 const id=ybPhoto_(q.photoBase64,'Yearbook-'+q.edition+'-'+r.id+'-'+slot+'.jpg');ybCell_(s,r.rowNumber,slot,id);ybCell_(s,r.rowNumber,'updatedAt',new Date().toISOString());if(r[slot])try{DriveApp.getFileById(r[slot]).setTrashed(true);}catch(e){}return {ok:true,fileId:id};}
function ybPublic_(edition){const ed=ybEdition_(edition);const rows=ed.published==='true'?ybReadAll_(ybSheet_()).filter(r=>ybInEdition_(r,edition)&&r.status==='approved'&&r.consentPublic==='true'&&r.consentPrint==='true'):[];
 rows.sort((a,b)=>(Number(a.sortOrder)||a.rowNumber)-(Number(b.sortOrder)||b.rowNumber));
 return {ok:true,edition:edition,meta:{degree:ed.degree,cohort:ed.cohort,title:ed.title,subtitle:ed.subtitle,open:ed.open==='true',published:ed.published==='true',bookDownloadEnabled:ed.bookDownloadEnabled!=='false',...ybEditorial_(ed)},pages:ed.published==='true'?ybPageRows_(edition,false):[],coverFileId:ed.coverFileId||((edition==='phd-2025-2026')?PropertiesService.getScriptProperties().getProperty('COVER_2025/2026'):null),profiles:rows.map(r=>({id:r.id,fullName:r.fullName,workplace:r.workplace,technologyOption:r.technologyOption||'',message:r.message,phone:r.shareContact==='true'?(r.phone||'').replace(/^'(?=\+)/,''):'',email:r.shareContact==='true'?r.email:'',matricNo:r.shareMatric==='true'?r.matricNo:'',photoFileId:r.photoFileId,createdAt:r.createdAt}))};
}
function ybFolder_(){const props=PropertiesService.getScriptProperties();const id=props.getProperty('YEARBOOK_DRIVE_FOLDER_ID');if(id)return DriveApp.getFolderById(id);const folder=DriveApp.createFolder('OUR LEGACY - Yearbook Private Photographs');props.setProperty('YEARBOOK_DRIVE_FOLDER_ID',folder.getId());return folder;}
function ybPhoto_(base64,name){
 if(typeof base64!=='string'||base64.length<2000||base64.length>2100000||!/^[A-Za-z0-9+/=]+$/.test(base64))throw new Error('INVALID_PHOTO');
 const bytes=Utilities.base64Decode(base64);if(bytes.length>1550000)throw new Error('PHOTO_TOO_LARGE');
 if((bytes[0]&255)!==255||(bytes[1]&255)!==216||(bytes[bytes.length-2]&255)!==255||(bytes[bytes.length-1]&255)!==217)throw new Error('JPEG_ONLY');
 return ybFolder_().createFile(Utilities.newBlob(bytes,'image/jpeg',name)).getId();
}
function ybSubmit_(q,admin){const ed=ybEdition_(q.edition);if(!admin&&(ed.open!=='true'||ed.published!=='true'))throw new Error('EDITION_CLOSED');
 const data=ybFields_(q);if(!ybComplete_(data)||q.consentPublic!==true||q.consentPrint!==true)throw new Error('MISSING_REQUIRED_FIELDS');
 const s=ybSheet_(),rows=ybReadAll_(s).filter(r=>ybInEdition_(r,q.edition));if(rows.length>=250)throw new Error('EDITION_LIMIT_REACHED');
 if(rows.some(r=>r.matricNo.toLowerCase()===data.matricNo.toLowerCase()))throw new Error('DUPLICATE_MATRIC');
 const id=Utilities.getUuid(),photo=ybPhoto_(q.photoBase64,'Scholar-'+id+'.jpg');
 const values={...data,id,createdAt:new Date().toISOString(),cohort:ed.cohort,degree:ed.degree,photoFileId:photo,status:'pending',consentPublic:'true',consentPrint:'true',editHash:'',editUntil:'',updatedAt:'',sortOrder:String(Date.now())};
 const headers=Object.keys(ybHeader_(s));s.appendRow(headers.map(h=>values[h]||''));return {ok:true,id};
}
function ybTechnologyOption_(v){const choices=['Electrical and Electronics Technology', 'Automobile Technology', 'Building Technology', 'Woodwork Technology', 'Metalwork Technology'];return choices.includes(String(v||''))?String(v):'';}
function ybFields_(q){return {fullName:ybString_(q.fullName,100),matricNo:ybString_(q.matricNo,60),email:ybString_(q.email,140),phone:ybString_(q.phone,35),shareContact:q.shareContact===true||q.shareContact==='true'?'true':'false',shareMatric:q.shareMatric===true||q.shareMatric==='true'?'true':'false',workplace:ybString_(q.workplace,140),technologyOption:ybTechnologyOption_(q.technologyOption),message:ybString_(q.message,600)};}
function ybComplete_(p){return !!(p.fullName&&p.matricNo&&p.workplace&&p.technologyOption&&p.message);}
function ybFind_(id){const r=ybReadAll_(ybSheet_()).find(x=>x.id===id);if(!r)throw new Error('PROFILE_NOT_FOUND');return r;}
function ybStatus_(q){if(!['approved','rejected','pending'].includes(String(q.status)))throw new Error('INVALID_STATUS');const s=ybSheet_(),r=ybFind_(q.id);ybCell_(s,r.rowNumber,'status',q.status);ybCell_(s,r.rowNumber,'updatedAt',new Date().toISOString());if(r.status!==q.status)ybRevokeBookRow_(s,r);return {ok:true};}
// One official visual identity across all degree and academic-session editions.
function ybBrand_(){return {ok:true,logoFileId:PropertiesService.getScriptProperties().getProperty('YEARBOOK_BRAND_LOGO_ID')||null};}
function ybBrandImage_(){const id=PropertiesService.getScriptProperties().getProperty('YEARBOOK_BRAND_LOGO_ID');if(!id)throw new Error('LOGO_NOT_UPLOADED');return ybGetImage_({fileId:id});}
function ybSetBrandLogo_(q){
 const props=PropertiesService.getScriptProperties();
 const previous=props.getProperty('YEARBOOK_BRAND_LOGO_ID');
 const id=ybPhoto_(q.photoBase64,'University-Logo-Our-Legacy.jpg');
 props.setProperty('YEARBOOK_BRAND_LOGO_ID',id);
 if(previous&&previous!==id){try{DriveApp.getFileById(previous).setTrashed(true);}catch(e){}}
 return {ok:true,logoFileId:id};
}
function ybRemoveBrandLogo_(){
 const props=PropertiesService.getScriptProperties();
 const previous=props.getProperty('YEARBOOK_BRAND_LOGO_ID');
 props.deleteProperty('YEARBOOK_BRAND_LOGO_ID');
 if(previous){try{DriveApp.getFileById(previous).setTrashed(true);}catch(e){}}
 return {ok:true,logoFileId:null};
}
function ybSetCover_(q){const ed=ybEdition_(q.edition),photo=ybPhoto_(q.photoBase64,'Yearbook-Cover-'+q.edition+'.jpg');ybCell_(ybEditionSheet_(),ed.rowNumber,'coverFileId',photo);return {ok:true,coverFileId:photo};}
function ybCreateEdition_(q){const parsed=ybValidEdition_(q.edition);const s=ybEditionSheet_();if(ybReadAll_(s).some(r=>r.editionKey===q.edition))throw new Error('EDITION_EXISTS');const values={...parsed,title:ybString_(q.title,80)||'Our Legacy',subtitle:ybString_(q.subtitle,150)||'The Class Yearbook',open:'true',published:'true',coverFileId:'',createdAt:new Date().toISOString(),bookDownloadEnabled:'true',bookAccessEpoch:'0'};s.appendRow(Object.keys(ybHeader_(s)).map(k=>values[k]||''));return {ok:true};}
function ybEditionSettings_(q){const s=ybEditionSheet_(),ed=ybEdition_(q.edition);ybEditorialSave_(s,ed.rowNumber,q);const prior=ed.bookDownloadEnabled!=='false',next=q.bookDownloadEnabled===true;if(prior!==next)ybCell_(s,ed.rowNumber,'bookAccessEpoch',(Number(ed.bookAccessEpoch)||0)+1);ybCell_(s,ed.rowNumber,'bookDownloadEnabled',next?'true':'false');ybCell_(s,ed.rowNumber,'title',ybString_(q.title,80)||'Our Legacy');ybCell_(s,ed.rowNumber,'subtitle',ybString_(q.subtitle,150)||'The Class Yearbook');ybCell_(s,ed.rowNumber,'open',q.open===true);ybCell_(s,ed.rowNumber,'published',q.published===true);return {ok:true};}
function ybCreateEdit_(q){const r=ybFind_(q.id);if(!/^[a-f0-9]{64}$/.test(String(q.editHash||'')))throw new Error('INVALID_EDIT_HASH');ybCell_(ybSheet_(),r.rowNumber,'editHash',q.editHash);ybCell_(ybSheet_(),r.rowNumber,'editUntil',String(q.editUntil));return {ok:true};}
function ybVerifyEdit_(q){const r=ybFind_(q.id);if(!r.editHash||r.editHash!==String(q.editHash)||!r.editUntil||new Date(r.editUntil).getTime()<Date.now())throw new Error('EDIT_LINK_EXPIRED');return r;}
function ybEditRead_(q){const r=ybVerifyEdit_(q);const edition=(r.degree||'PhD').toLowerCase()+'-'+r.cohort.replace('/','-');return {ok:true,profile:{id:r.id,edition,fullName:r.fullName,matricNo:r.matricNo,email:r.email,phone:r.phone||'',shareContact:r.shareContact==='true',shareMatric:r.shareMatric==='true',workplace:r.workplace,technologyOption:r.technologyOption||'',message:r.message,photoFileId:r.photoFileId,status:r.status}};}
function ybUpdate_(q,self){const r=self?ybVerifyEdit_(q):ybFind_(q.id),data=ybFields_(q);if(!ybComplete_(data))throw new Error('MISSING_REQUIRED_FIELDS');const s=ybSheet_();
 let newPhoto=null;if(q.photoBase64)newPhoto=ybPhoto_(q.photoBase64,'Scholar-'+r.id+'-updated.jpg');
 for(const key of Object.keys(data))ybCell_(s,r.rowNumber,key,data[key]);
 if(newPhoto)ybCell_(s,r.rowNumber,'photoFileId',newPhoto);
 ybCell_(s,r.rowNumber,'updatedAt',new Date().toISOString());
 ybRevokeBookRow_(s,r);
 if(self){ybCell_(s,r.rowNumber,'status','pending');ybCell_(s,r.rowNumber,'editHash','');ybCell_(s,r.rowNumber,'editUntil','');}
 if(newPhoto&&r.photoFileId){try{DriveApp.getFileById(r.photoFileId).setTrashed(true);}catch(e){}}
 return {ok:true,status:self?'pending':r.status};
}
function ybDelete_(q){const s=ybSheet_(),r=ybFind_(q.id);if(r.photoFileId){try{DriveApp.getFileById(r.photoFileId).setTrashed(true);}catch(e){}}s.deleteRow(r.rowNumber);return {ok:true};}
function ybMove_(q){const s=ybSheet_(),r=ybFind_(q.id),ed=(r.degree||'PhD').toLowerCase()+'-'+r.cohort.replace('/','-');const all=ybReadAll_(s).filter(p=>ybInEdition_(p,ed));all.sort((a,b)=>(Number(a.sortOrder)||a.rowNumber)-(Number(b.sortOrder)||b.rowNumber));const i=all.findIndex(p=>p.id===r.id),j=i+(q.direction==='up'?-1:1);if(j<0||j>=all.length)return {ok:true};
 // Normalize positions before moving; avoids ties and keeps every edition separate.
 const moved=all.splice(i,1)[0];all.splice(j,0,moved);all.forEach((p,k)=>ybCell_(s,p.rowNumber,'sortOrder',k+1));return {ok:true};
}
function ybGetImage_(q){const id=String(q.fileId||''),admin=q.admin===true,profileId=String(q.profileId||''),rows=ybReadAll_(ybSheet_());
 const listedCover=ybReadAll_(ybEditionSheet_()).some(r=>r.coverFileId===id&&r.editionKey===q.edition&&r.published==='true');
 const legacyCover=q.edition==='phd-2025-2026'&&PropertiesService.getScriptProperties().getProperty('COVER_2025/2026')===id;
 const readable=rows.some(r=>r.photoFileId===id&&ybInEdition_(r,q.edition)&&(admin||(r.status==='approved'&&r.consentPublic==='true'&&r.consentPrint==='true'&&ybEdition_(q.edition).published==='true')||(profileId===r.id&&r.editHash&&r.editHash===q.editHash&&r.editUntil&&new Date(r.editUntil).getTime()>Date.now())));
 const listedLogo=PropertiesService.getScriptProperties().getProperty('YEARBOOK_BRAND_LOGO_ID')===id;
 const pagePhotos=ybReadAll_(ybPagesSheet_()).some(p=>p.editionKey===q.edition&&(admin||p.published==='true'&&ybEdition_(q.edition).published==='true')&&['imageFileId','deanPhotoId','hodPhotoId','pgPhotoId'].some(slot=>p[slot]===id&&!!id));
 if(!(listedLogo||listedCover||legacyCover||pagePhotos||readable||(admin&&ybReadAll_(ybEditionSheet_()).some(r=>r.coverFileId===id))))throw new Error('NOT_AUTHORIZED_TO_READ_PHOTO');
 const bytes=DriveApp.getFileById(id).getBlob().getBytes();if(bytes.length>1550000)throw new Error('IMAGE_TOO_LARGE');return {ok:true,base64:Utilities.base64Encode(bytes)};
}
// Full-book access is separate from publicly approved profile viewing and individual-page export.
// A private, coordinator-issued one-time invitation is required for every verified classmate.
function ybBookProfile_(q){const r=ybFind_(q.id);if(!ybInEdition_(r,q.edition)||r.status!=='approved'||r.consentPublic!=='true'||r.consentPrint!=='true')throw new Error('MEMBER_NOT_APPROVED');return r;}
function ybBookEdition_(q){const ed=ybEdition_(q.edition);if(ed.published!=='true')throw new Error('EDITION_UNPUBLISHED');return ed;}
function ybRevokeBookRow_(s,r){ybCell_(s,r.rowNumber,'bookAccessVersion',(Number(r.bookAccessVersion)||0)+1);ybCell_(s,r.rowNumber,'bookAccessHash','');ybCell_(s,r.rowNumber,'bookAccessUntil','');}
function ybIssueBook_(q){const ed=ybBookEdition_(q);if(ed.bookDownloadEnabled==='false')throw new Error('VERIFIED_DOWNLOADS_PAUSED');const r=ybBookProfile_(q);if(!/^[a-f0-9]{64}$/.test(String(q.bookAccessHash||'')))throw new Error('INVALID_BOOK_TOKEN');const expiry=new Date(q.bookAccessUntil).getTime();if(!Number.isFinite(expiry)||expiry<=Date.now()||expiry>Date.now()+8*86400000)throw new Error('INVALID_BOOK_EXPIRY');const s=ybSheet_();ybRevokeBookRow_(s,r);ybCell_(s,r.rowNumber,'bookAccessHash',q.bookAccessHash);ybCell_(s,r.rowNumber,'bookAccessUntil',new Date(expiry).toISOString());return {ok:true};}
function ybRedeemBook_(q){const ed=ybBookEdition_(q);if(ed.bookDownloadEnabled==='false')throw new Error('VERIFIED_DOWNLOADS_PAUSED');const r=ybBookProfile_(q);if(!/^[a-f0-9]{64}$/.test(String(q.bookAccessHash||''))||!r.bookAccessHash||r.bookAccessHash!==q.bookAccessHash||(!Number.isFinite(new Date(r.bookAccessUntil).getTime())||new Date(r.bookAccessUntil).getTime()<Date.now()))throw new Error('BOOK_INVITATION_EXPIRED');const s=ybSheet_();ybCell_(s,r.rowNumber,'bookAccessHash','');ybCell_(s,r.rowNumber,'bookAccessUntil','');return {ok:true,version:Number(r.bookAccessVersion)||0,epoch:Number(ed.bookAccessEpoch)||0};}
function ybBookStatus_(q){if(q.admin===true){ybEdition_(q.edition);return {ok:true,allowed:true,admin:true};}const ed=ybBookEdition_(q);if(ed.bookDownloadEnabled==='false')throw new Error('VERIFIED_DOWNLOADS_PAUSED');const r=ybBookProfile_(q);if((Number(r.bookAccessVersion)||0)!==Number(q.version)||(Number(ed.bookAccessEpoch)||0)!==Number(q.epoch))throw new Error('BOOK_ACCESS_REVOKED');return {ok:true,allowed:true};}
function ybRevokeBook_(q){ybBookProfile_(q);const r=ybFind_(q.id);ybRevokeBookRow_(ybSheet_(),r);return {ok:true};}
function initialiseYearbook(){ybSheet_();ybEditionSheet_();ybPagesSheet_();ybFolder_();Logger.log('Yearbook Studio initialised. Configure YEARBOOK_API_SECRET and deploy as web app.');}
