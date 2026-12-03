// PBKDF2 com separação de chaves: o servidor nunca recebe a chave AES.
const enc=new TextEncoder(), dec=new TextDecoder();
export const hex=a=>Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,'0')).join('');
export const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export async function derive(password,salt){
 if(password.length<16)throw Error('Use uma senha exclusiva de pelo menos 16 caracteres.');
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode('Planilhao/1/'+salt),iterations:600000,hash:'SHA-256'},base,512));
 return {auth:hex(bits.slice(0,32)),key:hex(bits.slice(32))};
}
const raw=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
async function aes(key){return crypto.subtle.importKey('raw',raw(key),'AES-GCM',false,['encrypt','decrypt'])}
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.slice(i,i+8192));return btoa(s)};
export async function seal(state,key){const iv=crypto.getRandomValues(new Uint8Array(12));return hex(iv)+'.'+b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(key),enc.encode(JSON.stringify(state)))))}
export async function open(blob,key){const [iv,c]=blob.split('.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw(iv)},await aes(key),Uint8Array.from(atob(c),x=>x.charCodeAt(0)))))}
