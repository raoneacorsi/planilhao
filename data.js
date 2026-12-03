import {currencyAt,isCurrency,isMonth} from './currency.js?v=105';
import {workbook,readWorkbook} from './xlsx.js?v=105';
import {value,total} from './calc.js?v=105';
export const empty=()=>({version:1,people:[],sources:[],ipca:{},manual:null,scenarios:[]});
export const id=()=>crypto.randomUUID();
export function validate(s){if(s?.version!==1||!Array.isArray(s.people)||!Array.isArray(s.sources)||!Array.isArray(s.scenarios)||!s.ipca||typeof s.ipca!=='object')throw Error('Formato de backup inválido');const ids=new Set();for(const p of s.people){if(typeof p.id!=='string'||typeof p.name!=='string'||!p.name.trim()||ids.has(p.id))throw Error('Pessoa inválida');ids.add(p.id)}const sources=new Set();for(const x of s.sources){if(typeof x.id!=='string'||sources.has(x.id)||!ids.has(x.person)||typeof x.name!=='string'||typeof x.currency!=='string'||!/^[A-Z]{3}$/.test(x.currency)||typeof x.include!=='boolean'||!x.values||typeof x.values!=='object')throw Error('Fonte inválida');sources.add(x.id);if(x.currencyHistory!==undefined&&(!Array.isArray(x.currencyHistory)||x.currencyHistory.some(e=>!isMonth(e.from)||!isCurrency(e.currency))||new Set(x.currencyHistory.map(e=>e.from)).size!==x.currencyHistory.length))throw Error('Histórico de moedas inválido');for(const [k,v] of Object.entries(x.values))if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(k)||!Number.isFinite(v.amount)||!Number.isFinite(v.rate)||v.rate<=0||(v.currency!==undefined&&!isCurrency(v.currency)))throw Error('Saldo ou cotação inválidos')}for(const [k,v] of Object.entries(s.ipca))if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(k)||!Number.isFinite(v.value)||v.value<=-100)throw Error('IPCA inválido');if(s.manual!=null&&(!Number.isFinite(s.manual)||s.manual<=-100))throw Error('Inflação inválida');return s}
export function exportXlsx(s){const keys=[...new Set([...s.sources.flatMap(x=>Object.keys(x.values)),...Object.keys(s.modelRates||{})])].sort();return workbook({Pessoas:[['ID','Nome'],...s.people.map(p=>[p.id,p.name])],Fontes:[['ID','Pessoa ID','Nome','Instituição','Categoria','Moeda','Contabilizar','Arquivada','Histórico de moedas'],...s.sources.map(x=>[x.id,x.person,x.name,x.bank,x.category,x.currency,x.include?1:0,x.archived?1:0,JSON.stringify(x.currencyHistory||[])])],Saldos:[['Fonte ID','Mês','Saldo original','Cotação BRL','Data cotação','Origem','Moeda original'],...s.sources.flatMap(x=>Object.entries(x.values).map(([k,v])=>[x.id,k,v.amount,v.rate,v.date,v.provider,currencyAt(x,k)]))],IPCA:[['Mês','Índice %','Origem'],...Object.entries(s.ipca).map(([k,v])=>[k,v.value,v.provider])],Config:[['Versão','IPCA manual 12m'],[1,s.manual,JSON.stringify(s.modelRates||{}),JSON.stringify(s.modelSavings||{})]],Cenarios:[['JSON'],...s.scenarios.map(x=>[JSON.stringify(x)])],Historico:[['Pessoa','Fonte','Contabilizada',...keys],...s.sources.map(x=>[s.people.find(p=>p.id===x.person)?.name,x.name,x.include?'Sim':'Não',...keys.map(k=>value(x,k))]),...s.people.map(p=>[p.name,'TOTAL','',...keys.map(k=>total(s.sources,k,p.id))]),['','TOTAL GERAL','',...keys.map(k=>total(s.sources,k))]]})}
export async function importXlsx(file){const w=await readWorkbook(file);if(!w.Config||w.Config[1]?.[0]!==1||!w.Pessoas||!w.Fontes||!w.Saldos||!w.IPCA)return importModelo(w);let s=empty();s.people=w.Pessoas.slice(1).map(([id,name])=>({id,name}));s.sources=w.Fontes.slice(1).map(([id,person,name,bank,category,currency,include,archived,history])=>({id,person,name,bank,category,currency,include:include===1,archived:archived===1,currencyHistory:JSON.parse(history||'[]'),values:{}}));for(const [id,k,amount,rate,date,provider,currency] of w.Saldos.slice(1)){const x=s.sources.find(x=>x.id===id);if(!x)throw Error('Fonte inexistente');x.values[k]={amount,rate,date,provider,...(currency?{currency}:{})}}s.ipca=Object.fromEntries(w.IPCA.slice(1).map(([k,value,provider])=>[k,{value,provider}]));s.manual=w.Config[1][1]??null;s.modelRates=JSON.parse(w.Config[1][2]||'{}');s.modelSavings=JSON.parse(w.Config[1][3]||'{}');s.scenarios=(w.Cenarios||[]).slice(1).map(([j])=>JSON.parse(j));return validate(s)}

// Relatório inspirado no Excel original. Competências mensais, sem inventar dias.
export function exportModelo(s){
 const keys=[...new Set([...s.sources.flatMap(x=>Object.keys(x.values)),...Object.keys(s.modelRates||{})])].sort();
 const labels=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
 const rows=[['NOME','INVEST',...keys.map(k=>labels[Number(k.slice(5))-1]+'/'+k.slice(0,4))]];
 for(const currency of [...new Set(['USD',...s.sources.flatMap(x=>[x.currency,...(x.currencyHistory||[]).map(e=>e.currency),...Object.keys(x.values).map(k=>currencyAt(x,k))]).filter(c=>c!=='BRL')])]){
  rows.push([currency==='USD'?'DOLAR':currency,'COTAÇÃO BRL',...keys.map(k=>{
   const rates=[...new Set(s.sources.filter(x=>x.values[k]&&currencyAt(x,k)===currency).map(x=>x.values[k].rate))];
   return rates.length===1?rates[0]:rates.length>1?'Variável':currency==='USD'?s.modelRates?.[k]??null:null;
  })]);
 }
 const totals=[];
 for(const p of s.people){
  const sources=s.sources.filter(x=>x.person===p.id),included=[];
  sources.forEach((x,i)=>{
   if(x.include)included.push(rows.length+1);
   rows.push([i===0?p.name:'',x.name+(x.include?'':' [fora do total]'),...keys.map(k=>value(x,k))]);
  });
  totals.push(rows.length+1);
  rows.push(['TOTAL',p.name,...keys.map((k,i)=>formulaTotal(included,i+2,total(s.sources,k,p.id)))]);
  if(s.modelSavings?.[p.name])rows.push(['QUANTO GUARDOU NO MES?','',...keys.map(k=>s.modelSavings[p.name][k]??null)]);
  rows.push([]);
 }
 rows.push(['TOTAL TOTAL','',...keys.map((k,i)=>formulaTotal(totals,i+2,total(s.sources,k)))]);
 return workbook({'Página1':rows});
}
function formulaTotal(rows,i,cached){
 let c='';for(let n=i+1;n;n=Math.floor((n-1)/26))c=String.fromCharCode(65+(n-1)%26)+c;
 if(!rows.length)return null;
 const refs=rows.map(r=>c+r).join(',');
 return {formula:'IF(COUNT('+refs+')=0,"",SUM('+refs+'))',cached};
}

// Importação do modelo original: saldos já expressos em BRL.
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
export function modelMonth(v){
 if(typeof v==='number'){const d=new Date(Date.UTC(1899,11,30)+v*86400000);if(v>20000&&v<80000)return d.toISOString().slice(0,7);}
 const t=norm(v);let m=t.match(/^(?:\d{1,2})?([A-Z]{3,})[ /-]*(\d{4}|\d{2})$/);if(m){const i=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'].indexOf(m[1].slice(0,3));if(i>=0)return (m[2].length===2?'20'+m[2]:m[2])+'-'+String(i+1).padStart(2,'0');}if(/^\d{4}-(0[1-9]|1[0-2])$/.test(t))return t;return null;
}
export function importModelo(w){
 const rows=Object.values(w).find(r=>r.some(a=>norm(a[0])==='NOME'&&norm(a[1])==='INVEST'));if(!rows)throw Error('Modelo Excel não reconhecido (NOME / INVEST).');
 const h=rows.findIndex(a=>norm(a[0])==='NOME'&&norm(a[1])==='INVEST'),cols=[];for(let i=2;i<rows[h].length;i++){if(rows[h][i]==null||rows[h][i]==='')continue;const k=modelMonth(rows[h][i]);if(!k)throw Error('Data não reconhecida: '+rows[h][i]);if(cols.some(c=>c[1]===k))throw Error('Mais de uma data no mesmo mês: '+k);cols.push([i,k]);}if(!cols.length)throw Error('Nenhum mês encontrado.');
 const s=empty();s.modelRates={};s.modelSavings={};let person=null,group=[];const warnings=[];
 const read=(r,i)=>{const v=r[i];if(v==null||v==='')return null;if(typeof v!=='number'||!Number.isFinite(v))throw Error('Valor não numérico na linha '+r.row);return v;};
 for(const r of rows.slice(h+1)){const a=norm(r[0]),b=String(r[1]??'').trim();if(a==='DOLAR'||a==='USD'){for(const [i,k] of cols){const v=read(r,i);if(v!==null&&v>0)s.modelRates[k]=v;}continue;}
 if(a==='TOTAL TOTAL'||a==='TOTAL GERAL')break;
 if(a==='TOTAL'){// Usa a fórmula do primeiro mês preenchido como referência global.
 const formula=cols.map(([i])=>r.formulas?.[i]).find(f=>f&&/^SUM\(/i.test(f));const range=formula?.match(/^SUM\(\$?[A-Z]+\$?(\d+):\$?[A-Z]+\$?(\d+)\)$/i);if(range){for(const x of group)if(x.row<+range[1]||x.row>+range[2])x.source.include=false;warnings.push('Confira a inclusão dos bens nos totais; a regra é global e usa o primeiro subtotal disponível.');}group=[];continue;}
 if(a.startsWith('QUANTO GUARDOU')){if(person){s.modelSavings[person.name]={};for(const [i,k] of cols){const v=read(r,i);if(v!==null)s.modelSavings[person.name][k]=v;}}continue;}
 if(!b||norm(b)==='COTACAO BRL')continue;
 if(a){person={id:id(),name:String(r[0]).trim()};s.people.push(person);group=[];}if(!person)throw Error('Fonte sem pessoa: '+b);
 const x={id:id(),person:person.id,name:b.replace(/ \[fora do total\]$/i,''),bank:'',category:'Outros',currency:'BRL',include:! /\[fora do total\]$/i.test(b),archived:false,values:{}};for(const [i,k] of cols){const v=read(r,i);if(v!==null)x.values[k]={amount:v,rate:1,date:k,provider:'Excel (BRL)'};}s.sources.push(x);group.push({row:r.row,source:x});
 }if(!s.sources.length)throw Error('Nenhuma fonte encontrada.');s.importWarnings=[...new Set(warnings),'Saldos importados em BRL; moedas originais não identificadas. Aportes e dólar histórico preservados para exportação.'];return validate(s);
}
