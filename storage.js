// Uma transação atômica por alteração; sem dados em servidores.
const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('planilhao-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
export function load(){return new Promise((resolve,reject)=>{const r=db.transaction('data').objectStore('data').get('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export function save(state){return new Promise((resolve,reject)=>{const t=db.transaction('data','readwrite');t.objectStore('data').put(structuredClone(state),'state');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
