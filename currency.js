// Moeda base permanece intacta para leitores antigos; cada saldo mantém seu próprio valor e taxa.
export const isMonth=k=>typeof k==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(k);
export const isCurrency=c=>typeof c==='string'&&/^[A-Z]{3}$/.test(c);
export function scheduledCurrency(s,k){return (s.currencyHistory||[]).filter(x=>x.from<=k).sort((a,b)=>b.from.localeCompare(a.from))[0]?.currency||s.currency}
export function currencyAt(s,k){return s.values[k]?.currency||scheduledCurrency(s,k)}
export function changeCurrency(s,from,currency){
 if(!isMonth(from)||!isCurrency(currency))throw Error('Informe mês e moeda válidos.');
 // Freeze all existing balances including those after the change: no reinterpretation.
 for(const [k,v] of Object.entries(s.values))v.currency=currencyAt(s,k);
 s.currencyHistory=[...(s.currencyHistory||[]).filter(x=>x.from!==from),{from,currency}].sort((a,b)=>a.from.localeCompare(b.from));
}
export function copyBalance(s,from,to){const v=s.values[from];if(!v||currencyAt(s,from)!==scheduledCurrency(s,to))return null;return {...v,currency:currencyAt(s,from),provider:'Copiada do mês anterior'}}
