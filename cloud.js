import {derive,random,hash,seal,open} from './crypto-cloud.js?v=103';
import {getRecord,putRecord,activateVault} from './storage.js?v=103';
import {validate} from './data.js?v=103';
const REM='planilhao-session-v1';
export const validEndpoint=s=>/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(s);
export async function rpc(endpoint,body){
 if(!validEndpoint(endpoint))throw Error('Informe a URL /exec do Apps Script.');
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),credentials:'omit',redirect:'follow',cache:'no-store',signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('HTTP '+r.status);const x=await r.json();if(!x.ok){const e=Error(({AUTH:'Sessão inválida ou expirada',RATE:'Muitas tentativas; aguarde 10 minutos',CONFLICT:'Outra alteração foi salva na nuvem',CONFIG:'Configure as propriedades do Apps Script',SESSIONS:'Limite de sessões; revogue sessões antigas'})[x.error]||'Erro no servidor: '+x.error);e.code=x.error;throw e}return x;
}
export async function setupVerifier(password){const salt=random(),{auth}=await derive(password,salt);return {salt,verifier:await hash(auth)}}
export class Cloud{
 constructor(){this.record=null;this.session=null;this.queue=Promise.resolve();this.conflict=false;this.generation=0;this.onStatus=()=>{}}
 async init(){this.record=await getRecord('vault')||null;try{this.session=JSON.parse(localStorage.getItem(REM)||'null')}catch{}if(this.session?.endpoint!==this.record?.endpoint||this.session?.expires<=Date.now())this.session=null;}
 get unlocked(){return !!this.session}
 async signIn(endpoint,password,remember,localState,choose){
  if(this.record&&this.record.endpoint!==endpoint)throw Error('Este dispositivo já está vinculado a outro cofre.');const info=await rpc(endpoint,{action:'info'}),{auth,key}=await derive(password,info.salt),token=random();
  const login=await rpc(endpoint,{action:'login',auth,token});const remote=await rpc(endpoint,{action:'read',token});
  let state,record;const same=this.record?.endpoint===endpoint;
  if(same&&this.record.dirty){state=validate(await open(this.record.blob,key));record={...this.record};}
  else if(remote.blob){state=validate(await open(remote.blob,key));if(!same&&(localState?.sources?.length||localState?.people?.length||localState?.scenarios?.length||Object.keys(localState?.ipca||{}).length)&&!await choose('A nuvem já tem dados. Baixe seu backup local antes. Substituir os dados locais pelos da nuvem?'))throw Error('Conexão cancelada.');record={endpoint,revision:remote.revision,blob:remote.blob,dirty:false};}
  else{if(!same&&!await choose('Criar cofre com os dados locais atuais?'))throw Error('Conexão cancelada.');state=same?validate(await open(this.record.blob,key)):localState;record={endpoint,revision:remote.revision,blob:await seal(state,key),dirty:true};}
  // Persistência atômica: só remove a cópia legada depois de guardar a criptografada.
  await activateVault(record);this.record=record;this.session={endpoint,key,token,expires:login.expires};this.conflict=false;
  if(remember)localStorage.setItem(REM,JSON.stringify(this.session));else localStorage.removeItem(REM);
  return state;
 }
 async cached(){if(!this.unlocked||!this.record)throw Error('Cofre bloqueado');return validate(await open(this.record.blob,this.session.key))}
 serial(fn){const p=this.queue.catch(()=>{}).then(fn);this.queue=p;return p}
 async stage(state){this.generation++;return this.serial(async()=>{if(!this.session)throw Error('Cofre bloqueado');this.record={...this.record,blob:await seal(state,this.session.key),dirty:true};await putRecord('vault',this.record);this.onStatus('Salvo no dispositivo · pendente de nuvem')})}
 async sync(apply){return this.serial(async()=>{
  if(!this.session||!this.record)return;
  try{
   if(this.session.expires<=Date.now())throw Object.assign(Error('Sessão expirada'),{code:'AUTH'});
   if(this.conflict){await rpc(this.record.endpoint,{action:'read',token:this.session.token});return;}
   if(this.record.dirty){const r=await rpc(this.record.endpoint,{action:'write',token:this.session.token,revision:this.record.revision,blob:this.record.blob});this.record={...this.record,revision:r.revision,dirty:false};await putRecord('vault',this.record);}
   else{const generation=this.generation;const r=await rpc(this.record.endpoint,{action:'read',token:this.session.token});if(generation!==this.generation||!apply())return;if(r.revision!==this.record.revision){const state=validate(await open(r.blob,this.session.key));if(generation!==this.generation||!apply())return;this.record={...this.record,revision:r.revision,blob:r.blob};apply(state);await putRecord('vault',this.record);}}
   this.onStatus('Sincronizado na nuvem');
  }catch(e){if(e.code==='CONFLICT'){this.conflict=true;this.onStatus('Conflito · abra Nuvem para resolver')}else if(e.code==='AUTH'){this.onStatus('Sessão expirada · entre novamente');throw e}else this.onStatus('Offline ou falha na nuvem · dados locais preservados');}
 })}
 async resolve(useRemote,apply){return this.serial(async()=>{const r=await rpc(this.record.endpoint,{action:'read',token:this.session.token});if(useRemote){const state=validate(await open(r.blob,this.session.key));this.record={...this.record,blob:r.blob,revision:r.revision,dirty:false};await putRecord('vault',this.record);apply(state);}else{this.record={...this.record,revision:r.revision,dirty:true};await putRecord('vault',this.record);}this.conflict=false;})}
 async lock(revoke=false){return this.serial(async()=>{if(revoke&&this.session)await rpc(this.record.endpoint,{action:'logout',token:this.session.token});this.session=null;localStorage.removeItem(REM);this.onStatus('Cofre bloqueado')})}
 async revokeAll(){return this.serial(async()=>{await rpc(this.record.endpoint,{action:'revokeAll',token:this.session.token});this.session=null;localStorage.removeItem(REM)})}
}
