import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const gs=readFileSync(new URL('../google-apps-script/Code.gs',import.meta.url),'utf8');

class FakeSheet {
 constructor(name, rows=[], maxColumns=26){this.name=name;this.rows=rows.map(x=>x.slice());this.maxColumns=maxColumns;this.frozen=0;}
 getLastRow(){for(let i=this.rows.length-1;i>=0;i--)if(this.rows[i].some(x=>x!==''&&x!=null))return i+1;return 0;}
 getLastColumn(){let col=0;for(const row of this.rows)for(let i=0;i<row.length;i++)if(row[i]!==''&&row[i]!=null)col=Math.max(col,i+1);return col;}
 getMaxColumns(){return this.maxColumns;}
 insertColumnsAfter(last,count){assert.ok(last>=1&&count>0);this.maxColumns+=count;}
 getRange(row,col,height,width=1){
  assert.ok(width>=1,'zero-width range is invalid');
  const sheet=this;
  return {
   getValues(){return Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>sheet.rows[row+i-1]?.[col+j-1]??''));},
   setValues(values){assert.equal(values.length,height);for(let i=0;i<height;i++){sheet.rows[row+i-1]??=[];for(let j=0;j<width;j++)sheet.rows[row+i-1][col+j-1]=values[i][j];}return this;},
   setFontWeight(){return this;},setFontColor(){return this;},setBackground(){return this;}
  };
 }
 setFrozenRows(v){this.frozen=v;}
 appendRow(row){this.rows.push(row.slice());}
}
function boot(initial={}){
 const sheets=new Map(Object.entries(initial).map(([n,rows])=>[n,new FakeSheet(n,rows)]));
 const properties=new Map([['YEARBOOK_API_SECRET','test-secret']]);
 const scope={
  SpreadsheetApp:{getActiveSpreadsheet(){return {getSheetByName(name){return sheets.get(name)||null;},insertSheet(name){const s=new FakeSheet(name);sheets.set(name,s);return s;}};}},
  PropertiesService:{getScriptProperties(){return {getProperty(k){return properties.get(k)||null;},setProperty(k,v){properties.set(k,v);}};}},
  DriveApp:{createFolder(name){return {getId(){return 'folder-id';}};},getFolderById(){return {getId(){return 'folder-id';}};}},
  Logger:{log(){}}, Date, String, Number, Object, Error,
 };
 vm.createContext(scope);vm.runInContext(gs,scope);
 return {scope,sheets};
}
test('initialiseYearbook installs YearbookPages headers in an existing, entirely blank sheet',()=>{
 const {scope,sheets}=boot({YearbookPages:[]});
 scope.initialiseYearbook();
 const page=sheets.get('YearbookPages');
 assert.equal(page.rows[0].length,21);
 assert.deepEqual(page.rows[0].slice(0,4),['id','editionKey','pageType','title']);
 assert.equal(page.frozen,1);
 assert.equal(sheets.get('YearbookProfiles').rows[0].length,24);
 assert.equal(sheets.get('YearbookEditions').rows[0].length,22);
 assert.equal(sheets.get('YearbookEditions').getLastRow(),3);
 scope.initialiseYearbook();
 assert.equal(page.rows.length,1,'repeated initialization must be idempotent');
 assert.equal(sheets.get('YearbookEditions').getLastRow(),3);
});
test('initialiseYearbook preserves existing profiles and appends missing headers',()=>{
 const existing=[['id','fullName'],['existing-member','Existing scholar']];
 const {scope,sheets}=boot({YearbookProfiles:existing,YearbookEditions:[]});
 scope.initialiseYearbook();
 const profiles=sheets.get('YearbookProfiles');
 assert.equal(profiles.rows[1][0],'existing-member');
 assert.equal(profiles.rows[1][1],'Existing scholar');
 assert.equal(profiles.rows[0].length,24);
 assert.ok(profiles.rows[0].includes('bookAccessHash'));
});
test('initialiseYearbook rejects missing header above real data instead of overwriting it',()=>{
 const {scope}=boot({YearbookPages:[['',''],['person','record']]});
 assert.throws(()=>scope.initialiseYearbook(),/SHEET_HEADER_MISSING_YearbookPages/);
});
