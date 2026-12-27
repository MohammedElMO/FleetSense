"use client";

import {VehicleVisual} from "@/design-system/components/vehicle-visual";
import {useQuery,useQueries} from "@tanstack/react-query";
import {useState} from "react";
import {api} from "@/lib/session";
import {formatMAD,formatKm,formatPercent} from "@/design-system/format";
import type {components} from "@/lib/api/schema";
import {analysis,defaults} from "./analysis";
import s from "./recommend.module.css";

type Evidence={reference:number;typical_km:number;samples:number;highlight?:"price"|"mileage"|"sample"};
type Listing={listing:number;make:string;model:string;year:number;km:number|null;fuel:string;
  gearbox:string|null;city:string|null;price:number;source:string};
type Schema=components["schemas"];
type Picked=Listing&Evidence;
type Props={maximum:number;roi:number;caution:number;initial:{fuel:string;gearbox:string};city:string;budget:number;years:number;brand:string;days:number;maintenance:number;fixed:number;variable:number;unexpected:number};
const name=(v:Listing)=>v.make+" "+v.model+" · "+v.year+" · #"+v.listing;
export function Market({initial,...props}:Props){
  const [gearbox,setGearbox]=useState(initial.gearbox);
  const [selection,setSelection]=useState<{key:string;items:Picked[]}|null>(null);
  const [query,search]=useState(props.brand);
  const [page,turn]=useState(0);
  const [year,setYear]=useState("");
  const [km,setKm]=useState("");
  const [fuel,setFuel]=useState(initial.fuel);
  const [choices,select]=useState<Listing[]>([]);
  const [open,toggle]=useState(false);
  const params=new URLSearchParams({q:query.trim(),page:String(page),budget:String(props.budget),fuel});
  if(year)params.set("year",year);
  if(km)params.set("km",km);
  const list=useQuery({queryKey:["market",params.toString()],enabled:open&&props.budget>0,retry:false,
    queryFn:()=>api<{total:number;items:Listing[]}>("manage/market?"+params)});
  const criteria=new URLSearchParams(params);
  criteria.delete("page");
  criteria.set("gearbox",gearbox);
  const key=criteria.toString();
  const shortlist=useQuery({queryKey:["market-shortlist",key],enabled:false,retry:false,
    queryFn:()=>api<{items:Picked[]}>("manage/market/shortlist?"+key)});
  const picked=selection?.key===key?selection.items:undefined;
  const active=picked??choices;
  async function recommend(){
    const response=await shortlist.refetch();
    if(response.isSuccess)setSelection({key,items:response.data.items});
  }
  const results=useQueries({queries:active.map(v=>({
    queryKey:["market-analysis",v.listing,props],retry:false,
    queryFn:async()=>{
      const [resale,rental,cost]=await Promise.all([
        api<Schema["ResaleOptions"]>("ai/resale/options"),
        api<Schema["RentalOptions"]>("ai/rental-price/options"),
        api<Schema["CostPanel"]>("ai/profitability/inflation")
      ]);
      return analysis({brand:v.make,model:v.model,model_year:v.year,mileage_km:Math.round(v.km!),
        city:props.city,gearbox:v.gearbox!,fuel:v.fuel,doors:5,purchase_mad:v.price},
        {...defaults,...props},resale,rental,Object.keys(cost.cities),props.years);
    }
  }))});
  const ranked=active.map((v,i)=>{
    const info=results[i].data;
    const profit=info?.risk?.periods.find(p=>p.year===props.years)?.mean;
    return {v,info,profit};
  }).sort((a,b)=>(b.profit??-Infinity)-(a.profit??-Infinity));
  function change(v:Listing){
    if(picked){setSelection(null);select(picked.filter(x=>x.listing!==v.listing));return}
    select(old=>old.includes(v)||old.some(row=>row.listing===v.listing)?
      old.filter(row=>row.listing!==v.listing):[...old,v]);
  }
  return <details className={s.box} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>Marché automobile · comparaison et portefeuille historique</summary>
    <p>{props.city} · {props.years} an(s) · plafond {formatMAD(props.budget)}. Prix de vente affichés, hors disponibilité actuelle.</p>
    <div className={s.controls}>
      <label>Marque ou modèle<input maxLength={100} value={query} onChange={e=>{search(e.target.value);turn(0)}}/></label>
      <label>Année minimum<input type="number" value={year} onChange={e=>{setYear(e.target.value);turn(0)}}/></label>
      <label>Km maximum<input type="number" value={km} onChange={e=>{setKm(e.target.value);turn(0)}}/></label>
      <label>Énergie<select value={fuel} onChange={e=>{setFuel(e.target.value);turn(0)}}>
        <option value="">Toutes</option>{["Diesel","Petrol","Hybrid","Electrique","LPG"].map(x=><option key={x}>{x}</option>)}
      </select></label>
    </div>
    <p>Sélection nationale · alternatives individuelles sous le plafond, sans filtre de catégorie ni de places. La ville sert à estimer les revenus locatifs.</p>
    <div className={s.controls}>
      <label>Boîte pour la sélection<select value={gearbox} onChange={e=>setGearbox(e.target.value)}>
        <option value="">Toutes</option><option value="Manual">Manuelle</option><option value="Automatic">Automatique</option>
      </select></label>
      <button type="button" disabled={shortlist.isFetching||!!picked} onClick={()=>void recommend()}>
        {shortlist.isFetching?"Recherche…":"Recommander jusqu’à 3 modèles"}</button>
      {picked&&<button type="button" onClick={()=>setSelection(null)}>Comparaison manuelle</button>}
    </div>
    <Portfolio filters={key} plan={props} open={open}/>
    {shortlist.isError&&<p role="alert">Sélection indisponible. Vérifiez les filtres et l’import.</p>}
    {picked&&<p role="status">{picked.length?
      "Présélection par prix, kilométrage et année parmi les dix dernières années complètes. Médianes nationales par modèle, année, énergie et boîte, avec au moins cinq annonces. Prix entre 80 et 100 % de la médiane et kilométrage entre 50 et 100 % de la médiane.":
      "Aucune annonce avec suffisamment de comparables dans ces limites. Essayez d’élargir les filtres."}</p>}
    {active.length>0&&<><p>Classement par bénéfice simulé sur la durée choisie. Même budget de charges que le plan, 30 000 km/an, 6 CV et 5 portes supposés. Dépréciation annuelle estimée sur un an puis répétée. Vérifiez les médianes.</p>
      {ranked.map(({v,info,profit},i)=><div key={v.listing} className={s.result}><MarketImage v={v}/><div>
        <b>{i===0&&profit!=null&&profit>0&&ranked.filter(x=>x.profit!=null).length>1&&!results.some(r=>r.isPending)?"Meilleur bénéfice estimé · ":""}{name(v)}</b>
        {picked&&<EvidenceLine item={picked.find(x=>x.listing===v.listing)!}/>}
        {profit!=null&&info?.risk?<p>{formatMAD(profit)} · risque de perte {formatPercent(info.risk.loss)} · {formatMAD(info.suggested!)} / jour ({info.source==="AI rate"?"tarif estimé":"médiane locale"})</p>:<p>{info?"Estimation indisponible":results.some(r=>r.isPending)?"Calcul…":"Données insuffisantes"}</p>}
      </div><button onClick={()=>change(v)}>Retirer</button></div>)}</>}
    {!picked&&(list.isError?<p>Marché indisponible. Vérifiez l’import des annonces et les filtres.</p>:list.data&&<>
      <p>{list.data.total} annonces · prix croissants · page {page+1}</p>
      {list.data.items.map(v=>{
        const chosen=choices.some(x=>x.listing===v.listing);
        const missing=v.km==null||!v.gearbox||!v.fuel;
        return <div key={v.listing} className={s.result}><MarketImage v={v}/><div><b>{name(v)} · {formatMAD(v.price)}</b>
          <small>{v.km==null?"Km inconnus":formatKm(v.km)} · {v.fuel} · {v.gearbox} · {v.city||"Ville inconnue"} · {v.source}</small></div>
          <button disabled={missing||(!chosen&&choices.length>=3)} onClick={()=>change(v)}>{missing?"Incomplet":chosen?"Retirer":"Comparer"}</button></div>
      })}
      <div className={s.controls}><button disabled={!page} onClick={()=>turn(page-1)}>Précédent</button>
      <button disabled={(page+1)*12>=list.data.total} onClick={()=>turn(page+1)}>Suivant</button></div>
    </>)}
  </details>
}


function MarketImage({v}:{v:Listing}){
  return <div className={s.preview}><VehicleVisual compact car={{id:String(v.listing),brand:v.make,model:v.model,model_year:v.year}}/></div>;
}

function EvidenceLine({item:v}:{item:Picked}){
  const facts={
    price:"Prix affiché "+formatMAD(v.price)+" pour une médiane de "+formatMAD(v.reference),
    mileage:formatKm(v.km!)+" pour une médiane de "+formatKm(v.typical_km),
    sample:v.samples+" annonces comparables (annonce incluse)"
  };
  return <>
    <small>{v.source} · {v.city||"Ville inconnue"} · {v.fuel} · {v.gearbox}</small>
    {v.highlight&&<p><strong>Point souligné par l’IA · {facts[v.highlight]}</strong></p>}
    <small>{Object.entries(facts).filter(([k])=>k!==v.highlight).map(([,value])=>value).join(" · ")}</small>
  </>;
}

type AnalysisResult={
  portfolio:Schema["FleetResult"];
  evidence:Record<string,{rate:number;basis:number;loss:number;resale:Schema["CurvePoint"]}>;
};
function Portfolio({filters,plan,open}:{filters:string;plan:Omit<Props,"initial">;open:boolean}){
  const demand=useQuery({queryKey:["seasonality"],enabled:open,retry:false,
    queryFn:()=>api<Schema["DemandReport"]>("ai/demand/forecast")});
  const city=demand.data?.cities.find(c=>c.city===plan.city);
  const points=city?.points;
  const peak=points?.slice().sort((a,b)=>b.index-a.index)[0];
  const result=useQuery({queryKey:["historical-portfolio",filters,plan],enabled:false,retry:false,
    queryFn:async()=>{
      const {items}=await api<{items:Picked[]}>("manage/market/shortlist?"+filters+"&portfolio=true");
      if(!items.length)return null;
      const body={city:plan.city,budget:plan.budget,maximum:plan.maximum,years:plan.years,days:plan.days,
        maintenance:plan.maintenance,fixed:plan.fixed,variable:plan.variable,unexpected:plan.unexpected,
        caution:plan.caution,roi:plan.roi,listings:items};
      const output=await api("ai/optimizer/market",body) as AnalysisResult;
      const alternativeCaution=plan.caution===0?100:0;
      const alternative=await api("ai/optimizer/market",{...body,caution:alternativeCaution})
        .then(value=>(value as AnalysisResult).portfolio).catch(()=>null);
      return {...output,items,alternative,alternativeCaution};
    }});
  const data=result.data;
  const r=data?.portfolio;
  const depreciation=r?.allocations.reduce((sum,a)=>sum+Math.min(a.invested,data!.evidence[a.name].loss*plan.years*a.units),0)??0;
  return <section className={s.portfolio} data-portfolio="">
    <h3>Composer une flotte · budget partagé de {formatMAD(plan.budget)}</h3>
    <p>{plan.maximum} véhicules maximum · {plan.days} jours loués/an · ROI minimum {plan.roi} % · protection {plan.caution} %.
      Modifiez les hypothèses dans le plan d’achat.</p>
    <p>Jusqu’à 30 modèles présélectionnés selon le prix, le kilométrage et l’année, une unité par annonce.
      Les disponibilités réelles sont inconnues. Les prix modifiés dans le catalogue séparé ne s’appliquent pas ici.</p>
    {peak&&<p>Pic saisonnier {demand.data?.year} · {new Date(2025,peak.month-1,1).toLocaleString("fr-FR",{month:"long"})},
      indice {peak.index} ({peak.low}–{peak.high}). Le trafic aérien Royaume-Uni–Maroc est indicatif. Les jours loués restent votre hypothèse.</p>}
    {city&&city.mae>=city.flat_mae&&<p>Prévision fragile · une référence constante a mieux fonctionné ou fait aussi bien.</p>}
    {!peak&&!demand.isPending&&<p>Saisonnalité indisponible. Vérifiez les jours de location.</p>}
    <button type="button" disabled={result.isFetching} onClick={()=>void result.refetch()}>
      {result.isFetching?"Simulation en cours…":"Optimiser la flotte historique"}</button>
    {result.isError?<p role="alert">Simulation indisponible. Vérifiez les paramètres du plan et les services IA.</p>:
     data===null?<p>Aucune annonce comparable dans ces limites.</p>:data&&r&&<>
      <p role="status">{data.items.length} annonces analysées · {r.allocations.length} retenues</p>
      {!r.allocations.length?<p>Aucune combinaison positive sous ces contraintes.</p>:<>
        <div className={s.metrics}>
          <span>Investissement<b>{formatMAD(r.invested)}</b></span>
          <span>Budget restant<b>{formatMAD(plan.budget-r.invested)}</b></span>
          <span>Revenus estimés<b>{formatMAD(r.revenue)}</b></span>
          <span>Bénéfice sur {plan.years} an(s)<b>{formatMAD(r.expected)}</b></span>
          <span>Charges estimées hors dépréciation<b>{formatMAD(r.revenue-r.expected-depreciation)}</b></span>
          <span>Dépréciation cumulée<b>{formatMAD(depreciation)}</b></span>
          <span>ROI cumulé<b>{formatPercent(r.roi)}</b></span>
          <span>Risque de perte<b>{formatPercent(r.loss_probability,2)}</b></span>
        </div>
        <p>Intervalle simulé du bénéfice (5e–95e percentile) · {formatMAD(r.low)} à {formatMAD(r.high)}. Un risque affiché à 0 % ne garantit pas l’absence de pertes réelles.</p>
        <h4>Comparaison · protection {data.alternativeCaution} %</h4>
        {!data.alternative?<p>Comparaison indisponible</p>:!data.alternative.allocations.length?<p>Aucun achat admissible</p>:
          <p>{data.alternative.allocations.length} véhicules · {formatMAD(data.alternative.invested)} investis · bénéfice {formatMAD(data.alternative.expected)} · risque de perte {formatPercent(data.alternative.loss_probability,2)}</p>}
        {data.alternative&&data.alternative.allocations.length===r.allocations.length&&r.allocations.every(a=>data.alternative?.allocations.some(b=>a.name===b.name&&a.units===b.units))&&
          <p>Les deux niveaux de protection retiennent la même flotte avec ces hypothèses.</p>}
        <h4>Sélection · {plan.city} · protection {plan.caution} %</h4>
        <p>Le solveur maximise le bénéfice simulé pondéré par les 5 % de scénarios les plus défavorables sous les contraintes du portefeuille.</p>
        {r.allocations.map(a=>{
          const v=data.items.find(x=>String(x.listing)===a.name)!;
          const e=data.evidence[a.name];
          return <div className={s.result} key={a.name}><MarketImage v={v}/><div>
            <b>{name(v)} · {formatMAD(a.invested)}</b>
            <small>{v.source} · {formatKm(v.km!)} · prix médian {formatMAD(v.reference)} sur {v.samples} annonces</small>
            <p>{formatMAD(e.rate)}/jour · {e.basis?"IA "+e.basis:"médiane locale"} · bénéfice estimé {formatMAD(a.profit)}</p>
            <p>{v.price<=v.reference?"Au niveau ou sous la médiane":"Au-dessus de la médiane"} · contribution estimée par dirham investi {formatPercent(a.profit/a.invested)} sur la période.</p>
            <small>Revente à terme {formatMAD(e.resale.value)} ({formatMAD(e.resale.low)}–{formatMAD(e.resale.high)}) · dépréciation annuelle {formatMAD(e.loss)}</small>
          </div></div>
        })}
        <button type="button" onClick={()=>window.print()}>Imprimer / Enregistrer en PDF</button>
        <p>Hypothèses · {plan.days} jours/an · entretien {formatMAD(plan.maintenance)} · charges fixes {formatMAD(plan.fixed)} · coût variable {formatMAD(plan.variable)} · imprévus {formatMAD(plan.unexpected)} · 30 000 km/an, 6 CV, 5 portes et charges du plan. Les médianes sont générales.
          Une dépréciation estimée à zéro peut surestimer le bénéfice. Vérifiez les hypothèses avant tout achat.</p>
      </>}
    </>}
  </section>;
}
