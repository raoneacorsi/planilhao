import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {derive,random} from './crypto-cloud.js';
import {empty} from './data.js';
test('cliente: migração, sincronização, offline, conflito e bloqueio',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'planilhao-test-'));const oldFetch=globalThis.fetch;
 try{
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  for(const file of ['cloud.js','currency.js','crypto-cloud.js','data.js','calc.js','xlsx.js'])await writeFile(join(dir,file),await readFile(new URL('./'+file,import.meta.url)));
  await writeFile(join(dir,'storage.js'),"let record;export async function getRecord(){return structuredClone(record)}export async function putRecord(k,v){record=structuredClone(v)}export async function activateVault(v){record=structuredClone(v)}");
  const rem=new Map();globalThis.localStorage={getItem:k=>rem.get(k)||null,setItem:(k,v)=>rem.set(k,v),removeItem:k=>rem.delete(k)};
  const endpoint='https://script.google.com/macros/s/mock/exec',salt=random(),password='senha de teste bem longa',credentials=await derive(password,salt);let revision=0,blob=null,offline=false,token=null,revoked=false;
  globalThis.fetch=async(url,opt)=>{if(offline)throw Error('offline');const q=JSON.parse(opt.body);let x;if(q.action==='info')x={ok:true,salt};else if(q.action==='login'&&q.auth===credentials.auth){token=q.token;revoked=false;x={ok:true,expires:Date.now()+3600000}}else if(q.token!==token||revoked)x={ok:false,error:'AUTH'};else if(q.action==='read')x={ok:true,revision,blob};else if(q.action==='write'&&q.revision===revision){blob=q.blob;x={ok:true,revision:++revision}}else if(q.action==='write')x={ok:false,error:'CONFLICT'};else if(q.action==='logout'){revoked=true;x={ok:true}}else x={ok:false,error:'INVALID'};return new Response(JSON.stringify(x));};
  const {Cloud}=await import(pathToFileURL(join(dir,'cloud.js')));const c=new Cloud();await c.init();let state=empty();state.people.push({id:'p',name:'Test'});await c.signIn(endpoint,password,true,state,()=>true);assert.equal(c.record.dirty,true);await c.sync(()=>true);assert.equal(revision,1);assert.equal(c.record.dirty,false);
  let resumed=new Cloud();await resumed.init();assert.equal(resumed.unlocked,true);assert.deepEqual(await resumed.cached(),state);
  offline=true;state.people[0].name='Offline';await resumed.stage(state);await resumed.sync(()=>true);assert.equal(resumed.record.dirty,true);assert.equal(revision,1);
  offline=false;revision++;await resumed.sync(()=>true);assert.equal(resumed.conflict,true);assert.equal(resumed.record.dirty,true);await resumed.resolve(false,()=>true);await resumed.sync(()=>true);assert.equal(revision,3);assert.equal(resumed.record.dirty,false);
  await resumed.lock(true);assert.equal(resumed.unlocked,false);assert.equal(rem.size,0);assert.equal(revoked,true);
 }finally{globalThis.fetch=oldFetch;await rm(dir,{recursive:true,force:true})}
});
