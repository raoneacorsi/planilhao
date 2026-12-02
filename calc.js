// Funções puras: valores em BRL, taxas efetivas e aportes ao fim do mês.
export const months=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
export const monthKey=(y,m)=>y+'-'+String(m+1).padStart(2,'0');
export const money=n=>Number.isFinite(n)?n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
export const pct=n=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':'—';
export const number=v=>v===''||v==null?null:Number(String(v).trim().replace(',','.'));
export const monthly=r=>Math.expm1(Math.log1p(r/100)/12);
export const compound=values=>100*Math.expm1(values.reduce((s,v)=>s+Math.log1p(v/100),0));
export const real=(nominal,inflation)=>100*((1+nominal/100)/(1+inflation/100)-1);
export function value(source,key){const x=source.values[key];return x&&Number.isFinite(x.amount)&&x.rate>0?x.amount*x.rate:null}
export function total(sources,key,person){const vals=sources.filter(s=>s.include&&(!person||s.person===person)).map(s=>value(s,key)).filter(v=>v!==null);return vals.length?Math.round(vals.reduce((a,b)=>a+b,0)*100)/100:null}
export function future(p,a,r,n){const g=Math.exp(n*Math.log1p(r));return p*g+a*(Math.abs(r)<1e-12?n:Math.expm1(n*Math.log1p(r))/r)}
export function simulate({mode,p,a,annual,inflation,tax,years,target}){
 if(![p,a,annual,inflation,tax,years,target].every(Number.isFinite)||p<0||a<0||target<0||years<=0||annual<=-100||inflation<=-100||tax<0||tax>100)throw Error('Revise os valores informados.');
 const n=Math.round(years*12),r=monthly(annual)*(annual>0?1-tax/100:1),i=monthly(inflation),f=(p,a,r,n)=>future(p,a,r,n);let result,label,period=n;
 if(mode==='future'){result=f(p,a,r,n);label='Patrimônio futuro'}
 if(mode==='payment'){result=Math.max(0,(target-f(p,0,r,n))/f(0,1,r,n));label='Aporte mensal necessário'}
 if(mode==='time'){period=0;while(period<12000&&f(p,a,r,period)<target)period++;result=f(p,a,r,period)>=target?period:Infinity;label='Prazo em meses'}
 if(mode==='income'){result=p*r;label='Rendimento mensal nominal'}
 if(mode==='withdraw'){const rr=(1+r)/(1+i)-1;result=p/f(0,1,rr,n)*Math.exp(n*Math.log1p(rr));label='Retirada mensal em reais de hoje'}
 if(mode==='rate'){let lo=-.999999,hi=1;for(let j=0;j<80;j++){let mid=(lo+hi)/2;if(f(p,a,mid,n)<target)lo=mid;else hi=mid}result=100*Math.expm1(12*Math.log1p(hi));label='Rentabilidade anual líquida necessária';if(target>f(p,a,1,n)||target<f(p,a,-.999999,n))result=Infinity}
 return {result,label,period,real:mode==='future'?result/Math.exp(n*Math.log1p(i)):null, series:mode==='future'?Array.from({length:Math.min(n,120)+1},(_,j)=>{let m=Math.round(j*n/Math.min(n,120));return [m,f(p,a,r,m),f(p,a,r,m)/Math.exp(m*Math.log1p(i))]}):[]}
}
