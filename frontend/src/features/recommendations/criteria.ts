import type {Criteria} from "./assistant";

const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const signals:Record<string,RegExp>={
  Automatic:/\b(auto(matic|matique)?|bva)\b/,Manual:/\b(manuelle?|manual|bvm)\b/,
  Petrol:/\b(petrol|essence)\b/,Diesel:/\b(diesel|gazole)\b/,Hybrid:/\bhybride?\b/,
  SUV:/\b(suv|4x4)\b/,Sedan:/\b(berline|sedan)\b/,Compact:/\bcompacte?\b/,
  Economy:/\b(economique|economy|citadine)\b/
};
// Require evidence in the question before applying a model-generated constraint.
export function grounded(question:string,model:Criteria):Criteria{
  const text=normalize(question).replace(/(\d)[ ,.\u00a0\u202f](?=\d{3}\b)/g,"$1");
  const out:Criteria={};
  for(const k of ["city","brand"] as const){
    const v=model[k];
    if(v&&text.includes(normalize(v)))out[k]=v;
  }
  for(const k of ["gearbox","category","fuel"] as const){
    const v=model[k];
    if(v&&Object.hasOwn(signals,v)&&signals[v].test(text))out[k]=v;
  }
  const amount=text.match(/\b(\d+)(?:[,.](\d+))?\s*(million[s]?|mad|dh[s]?|dirhams?|euros?)\b/);
  const budget=amount?Number(amount[1]+"."+(amount[2]||"0"))*(amount[3].startsWith("million")?1000000:1):model.budget;
  if(budget&&Number.isSafeInteger(budget)&&budget<=100000000&&!/euros?|usd|[$€]/.test(text)&&
    (amount||text.split(/\D+/).includes(String(budget))))out.budget=budget;
  const numbers=["zéro","un","deux","trois","quatre","cinq","six","sept","huit","neuf"];
  const phrases=text.replace(/\b(un|deux|trois|quatre|cinq|six|sept|huit|neuf)\b/g,n=>String(numbers.indexOf(n)));
  const seats=Number(phrases.match(/\b(\d+)\s*(places?|personnes?|passagers?|seats?|people)\b/)?.[1]);
  const years=Number(phrases.match(/\b(\d+)\s*(ans?|annees?|years?)\b/)?.[1]);
  if(seats>0)out.seats=seats;
  if(years>0&&years<=5)out.years=years;
  return out;
}
