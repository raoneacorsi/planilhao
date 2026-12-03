// Planilhão: copiar para Apps Script vinculado a uma planilha NOVA e privada.
// Propriedades do script: AUTH_HASH (64 hex), SALT (64 hex), SHEET_ID (ID da planilha).
// Nenhuma senha, chave AES ou credencial deve ser publicada no GitHub.
function digest_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('')}
function equal_(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
function hex_(s){return typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)}
function out_(x){return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON)}
function doGet(){return out_({ok:true,service:'Planilhao',version:1})}
function doPost(e){
 const lock=LockService.getScriptLock();
 try{
 if(!e||!e.postData||e.postData.contents.length>1600000)return out_({ok:false,error:'INVALID'});
 const q=JSON.parse(e.postData.contents);lock.waitLock(10000);
 const p=PropertiesService.getScriptProperties(),salt=p.getProperty('SALT'),verifier=p.getProperty('AUTH_HASH'),sheetId=p.getProperty('SHEET_ID');
 if(!hex_(salt)||!hex_(verifier)||!sheetId)return out_({ok:false,error:'CONFIG'});
 if(q.action==='info')return out_({ok:true,salt});
 const now=Date.now();
 if(q.action==='login'){
  const attempts=JSON.parse(p.getProperty('ATTEMPTS')||'{"n":0,"until":0}');
  if(attempts.until>now&&attempts.n>=8)return out_({ok:false,error:'RATE'});
  if(!hex_(q.auth)||!equal_(digest_(q.auth),verifier)||!hex_(q.token)){
   p.setProperty('ATTEMPTS',JSON.stringify({n:attempts.until>now?attempts.n+1:1,until:attempts.until>now?attempts.until:now+600000}));return out_({ok:false,error:'AUTH'});
  }
  p.deleteProperty('ATTEMPTS');const all=p.getProperties();Object.keys(all).filter(k=>k.startsWith('S_')&&Number(all[k])<=now).forEach(k=>p.deleteProperty(k));
  if(Object.keys(p.getProperties()).filter(k=>k.startsWith('S_')).length>=40)return out_({ok:false,error:'SESSIONS'});
  const expires=now+30*86400000;p.setProperty('S_'+digest_(q.token),String(expires));return out_({ok:true,expires});
 }
 if(!hex_(q.token))return out_({ok:false,error:'AUTH'});
 const session='S_'+digest_(q.token),expires=Number(p.getProperty(session)||0);
 if(expires<=now)return out_({ok:false,error:'AUTH'});
 if(q.action==='logout'){p.deleteProperty(session);return out_({ok:true})}
 if(q.action==='revokeAll'){Object.keys(p.getProperties()).filter(k=>k.startsWith('S_')).forEach(k=>p.deleteProperty(k));return out_({ok:true})}
 if(!['read','write'].includes(q.action))return out_({ok:false,error:'INVALID'});
 const book=SpreadsheetApp.openById(sheetId);let sh=book.getSheetByName('PlanilhaoVault');if(!sh)sh=book.insertSheet('PlanilhaoVault');
 // Registro único por revisão, incluindo partes de até 40 mil caracteres.
 const last=sh.getLastRow(),row=last?sh.getRange(last,1,1,sh.getLastColumn()).getValues()[0]:[],revision=last?Number(row[0]):0;
 if(q.action==='read')return out_({ok:true,revision,blob:revision?row.slice(1).filter(v=>v!=='').map(v=>String(v).slice(2)).join(''):null});
 if(q.revision!==revision)return out_({ok:false,error:'CONFLICT',revision});
 if(typeof q.blob!=='string'||q.blob.length>1500000||! /^[a-f0-9]{24}\.[A-Za-z0-9+/=]+$/.test(q.blob))return out_({ok:false,error:'INVALID'});
 const chunks=q.blob.match(/.{1,40000}/g);sh.appendRow([revision+1,...chunks.map(c=>'b:'+c)]);SpreadsheetApp.flush();return out_({ok:true,revision:revision+1});
 }catch(err){return out_({ok:false,error:'SERVER'})}finally{if(lock.hasLock())lock.releaseLock()}
}
