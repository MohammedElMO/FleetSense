"use client";
import {useState} from "react";
import {api} from "@/lib/session";
import {formatMAD,formatPercent} from "@/design-system/format";
import {useLanguage} from "@/features/journey/language";
import {carURL} from "@/features/journey/dates";
import {investmentDefaults} from "./investment-defaults";
import type {components} from "@/lib/api/schema";
import s from "./recommend.module.css";

type Fleet={agency:string;city:string;category:string;vehicles:number;occupied:number;collected:number};
type Offer={brand:string;model:string;id:string;daily_rate_mad:number;simulation_rate?:string};
type Listing={listing:number;make:string;model:string;year:number;price:number;source:string};
type Trip={car:string;start:string;finish:string;status:string;quoted_mad:number|null;payment_status:string|null;deposit_due:number;deposit_status:string|null};
type Answer={understood:boolean;clarification?:string;start?:string;end?:string;invalidDates?:boolean;
  years?:number;investmentCity?:string;candidates?:Listing[];portfolio?:components["schemas"]["FleetResult"];simulationFailed?:boolean;criteria?:Record<string,string>;cap?:number;needsCity?:boolean;trips?:Trip[];bookingCount?:number;counts?:{status:string;total:number}[];maxDaily?:number;total?:number;answer?:string;semantic:boolean;source?:string;summary?:string;rows?:(Fleet|Offer|Listing)[]};

export function Copilot({staff=false,city,start,end,filters}:{staff?:boolean;city?:string;start?:string;end?:string;filters?:Record<string,string>}){
  const {lang,t}=useLanguage();
  const [text,write]=useState("");
  const [budget,limit]=useState("");
  const [generate,consent]=useState(false);
  const [pending,wait]=useState(false);
  const [failed,fail]=useState(false);
  const [history,remember]=useState<string[]>([]);
  const [answer,set]=useState<Answer>();
  const stateLabel=(status:string)=>({
    PENDING:t("En attente","Pending","قيد الانتظار"),ACTIVE:t("En cours","Active","جارٍ"),CONFIRMED:t("Confirmée","Confirmed","مؤكد"),
    CANCELLED:t("Annulée","Cancelled","ملغى"),REJECTED:t("Refusée","Rejected","مرفوض"),COMPLETED:t("Terminée","Completed","مكتمل"),
    PAID:t("Payé","Paid","مدفوع"),REFUNDED:t("Remboursé","Refunded","مسترجع"),HELD:t("Retenue","Held","محتجز"),
    EXPIRED:t("Expirée","Expired","منتهي"),UNPAID:t("À payer","Unpaid","غير مدفوع")
  } as Record<string,string>)[status]??status.toLowerCase().replaceAll("_"," ");
  const prompts=staff?["Réservations en attente","Occupation du parc","Investir dans des véhicules","Risque de perte","Calcul du ROI","Prévision de demande","Valeur de revente"]:
    [t("Mes réservations","My bookings","حجوزاتي"),t("Documents","Documents","وثائق"),t("Paiement","Payment","الدفع"),t("Voitures les moins chères","Cheapest cars","أرخص سيارة"),t("Prolonger ma location","Extend a rental","تمديد الإيجار"),t("Confirmation de réservation","Booking approval","تأكيد الحجز"),t("Favoris","Favorites","المفضلة")];
  async function ask(){
    wait(true);fail(false);set(undefined);
    try{
      const result=await api("recommendations/copilot",{text,city,lang,start,end,filters,
        budget:budget?Number(budget):null,generate,history:generate?history:[]}) as Answer;
      if(generate&&result.understood)remember([...history,text].slice(-3));
      if(staff&&result.source==="market"&&result.candidates?.length&&result.investmentCity&&result.cap&&result.years){
        try{
          const plan=await api("ai/optimizer/market",{...investmentDefaults,budget:result.cap,years:result.years,
            city:result.investmentCity,listings:result.candidates}) as {portfolio:components["schemas"]["FleetResult"]};
          result.portfolio=plan.portfolio;
        }catch{result.simulationFailed=true}
      }
      set(result);write("");
    }catch{fail(true)}finally{wait(false)}
  }
  return <details className={s.box}>
    <summary>FleetSense Copilot · {t("Questions et sources","Questions and sources","أسئلة ومصادر")}</summary>
    <p>{staff?t("Les chiffres respectent votre périmètre d’accès. Le plafond porte sur une annonce.","Figures use your account scope. The cap applies per listing.","البيانات حسب صلاحياتك والسقف لكل إعلان."):
      t("Précisez la ville, la marque, le carburant, les places ou le budget. Choisissez les dates dans le catalogue.","Ask about a city, make, fuel, seats or budget. Choose dates in the catalog.","العروض حسب المدينة والتواريخ وفلاتر البحث.")}</p>
    {!!history.length&&<div className={s.context}><ol>{history.map((q,i)=><li key={i}>{q}</li>)}</ol>
      <button disabled={pending} onClick={()=>{remember([]);set(undefined);write("");limit("")}}>{t("Nouvelle conversation","New conversation","محادثة جديدة")}</button></div>}
    <div className={s.suggestions}>{prompts.map(q=><button type="button" key={q} disabled={pending} onClick={()=>{remember([]);write(q);set(undefined)}}>{q}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();void ask()}}>
      <div className={s.ask}>
        <input aria-label="Question" required value={text} disabled={pending} maxLength={400} placeholder={prompts[0]} onChange={e=>{write(e.target.value);set(undefined)}}/>
        {staff&&<input aria-label="Plafond MAD" type="number" value={budget} min={1} max={100000000} disabled={pending} onChange={e=>{limit(e.target.value);set(undefined)}} placeholder="Plafond par annonce (MAD)"/>}
        <button disabled={pending||!text.trim()}>{pending?"…":t("Demander","Ask","اسأل")}</button>
      </div>
      <label className={s.consent}><input type="checkbox" checked={generate} disabled={pending} onChange={e=>{consent(e.target.checked);remember([]);set(undefined)}}/> {t("Activer Groq · interprétation et synthèse. La question et jusqu’à 3 questions précédentes seront envoyées. Évitez les données personnelles.","Enable Groq for understanding and answers. Sends this and up to 3 prior questions. Avoid personal data.","فعّل Groq للفهم والتلخيص. يرسل السؤال وما يصل إلى ثلاثة أسئلة سابقة. تجنب البيانات الشخصية.")}</label>
    </form>
    <div role="status" className={s.response}>
      {pending&&t("Recherche en cours…","Searching…","جار البحث…")}
      {failed&&t("Recherche indisponible. Vérifiez les filtres.","Retrieval unavailable. Check filters.","البحث غير متاح. تحقق من الفلاتر.")}
      {answer&&generate&&<small>{answer.understood?t("Question interprétée par Groq","Understood by Groq","فهم Groq السؤال"):t("Groq indisponible · recherche locale sans historique","Groq unavailable · local search without history","بحث محلي دون سياق")}</small>}
      {answer?.clarification&&<p>{answer.clarification}</p>}
      {answer&&!answer.clarification&&(!answer.answer?t("Je ne peux pas vérifier cette réponse. Précisez votre question ou choisissez un sujet ci-dessus.","I cannot verify that answer. Please clarify or choose a topic above.","لم يتم العثور على مصدر مناسب."):<>
        {answer.maxDaily!=null&&<strong>{t("Plafond par jour","Daily maximum","الحد اليومي")} {answer.maxDaily.toLocaleString(lang,{maximumFractionDigits:2})} MAD · {answer.total} {t("offres, jusqu’à 3 affichées","offers, showing up to 3","عرض، حتى 3 نتائج")}</strong>}
        {generate&&answer.understood&&!answer.summary&&<small>{t("Synthèse indisponible. Résultats directs ci-dessous.","Summary unavailable. Direct results below.","الملخص غير متاح. النتائج أدناه.")}</small>}
        {answer.summary&&<p><b>{t("Synthèse IA à vérifier","AI summary · verify against source","ملخص آلي للمراجعة")}</b>{answer.summary}</p>}
        <p><strong>{t("Source","Source","المصدر")}</strong> · {answer.answer}</p>
        {answer.invalidDates&&<p>{t("Précisez les dates de départ et de retour à venir.","Please provide future pickup and return dates.","حدد تاريخي الاستلام والإرجاع.")}</p>}
        {answer.criteria&&!answer.start&&<p>{t("Quelles dates souhaitez-vous ?","What pickup and return dates would you like?","ما تاريخا الاستلام والإرجاع؟")}</p>}
        {answer.needsCity&&<p>{t("Dans quelle ville ?","Which city?","في أي مدينة؟")}</p>}
        {answer.criteria&&<p>{t("Filtres appliqués","Applied filters","الفلاتر المطبقة")} · {Object.entries(answer.criteria).filter(([k,v])=>v&&k!=="price"&&k!=="sort").map(([k,v])=>k==="seats"?v+t(" places minimum"," seats minimum"," مقاعد على الأقل"):v).join(" · ")}
          {answer.start&&answer.end?" · "+answer.start+" → "+answer.end:""}</p>}
        {answer.criteria&&answer.maxDaily==null&&<p>{answer.total} {t("offres, jusqu’à 3 affichées","offers, showing up to 3","عرض، حتى 3 نتائج")}</p>}
        {answer.trips&&<p>{answer.bookingCount} {t("réservations · 5 dernières affichées","bookings · showing up to 5","حجوزات · آخر خمسة")}</p>}
        {answer.trips?.map((b,i)=><div className={s.result} key={i}><div>
          <b>{b.car.replaceAll("_"," ")} · {stateLabel(b.status)}</b>
          <p>{b.start} → {b.finish}{b.quoted_mad!=null?" · "+formatMAD(b.quoted_mad):""}</p>
          {b.payment_status&&<p>{t("Paiement","Payment","الدفع")} · {stateLabel(b.payment_status)}</p>}
          {b.deposit_status&&<p>{t("Caution","Deposit","الضمان")} · {formatMAD(b.deposit_due)} · {stateLabel(b.deposit_status)}</p>}
        </div></div>)}
        {answer.counts&&<p>{answer.counts.map(c=>stateLabel(c.status)+" · "+c.total).join(" / ")||t("Aucune réservation","No bookings","لا حجوزات")}</p>}
        {answer.source==="market"&&answer.understood&&answer.cap&&(!answer.investmentCity||!answer.years)&&<p>Précisez la ville et la durée de l’investissement (1 à 5 ans).</p>}
        {answer.simulationFailed&&<p>Simulation indisponible. Vérifiez la ville et les hypothèses dans Investissement.</p>}
        {answer.portfolio&&<div>
          <b>Simulation · {answer.investmentCity} · {answer.years} an(s) · budget {formatMAD(answer.cap!)}</b>
          <p>Hypothèses par défaut · {investmentDefaults.days} jours loués/an · {investmentDefaults.maximum} voitures maximum · protection {investmentDefaults.caution} % · ROI minimum {investmentDefaults.roi} %. Ajustez les charges dans Investissement.</p>
          {answer.portfolio.allocations.length?<><p>Capital {formatMAD(answer.portfolio.invested)} · bénéfice estimé {formatMAD(answer.portfolio.expected)} · risque de perte {formatPercent(answer.portfolio.loss_probability)}</p>
          {answer.portfolio.allocations.map(a=>{
            const car=answer.candidates?.find(v=>String(v.listing)===a.name);
            return <p key={a.name}>{car?.make} {car?.model} · {car?.year} · {formatMAD(a.invested)}</p>
          })}</>:<p>Aucune combinaison admissible sous ces contraintes.</p>}
        </div>}
        {answer.cap!=null&&<p>Plafond par annonce · {formatMAD(answer.cap)}</p>}
        {answer.source==="market"&&!answer.cap&&<p>Ajoutez un plafond par annonce pour consulter les offres historiques.</p>}
        {answer.rows?.length===0&&<p>{t("Aucun résultat","No results","لا توجد نتائج")}</p>}
        {answer.rows?.map((row,i)=><div key={i} className={s.result}>
          {"agency" in row?<p>{row.agency} · {row.city} · {row.category} · {row.occupied}/{row.vehicles} ({formatPercent(row.occupied/row.vehicles)}) · {formatMAD(row.collected)}</p>:
          "listing" in row?<p>{row.make} {row.model.replaceAll("_"," ")} · {row.year} · {formatMAD(row.price)} · {row.source} #{row.listing}</p>:
          <a href={carURL(row.id,answer.start??"",answer.end??"")}>{row.brand} {row.model.replaceAll("_"," ")} · {formatMAD(row.daily_rate_mad)} / {t("jour","day","يوم")} {row.simulation_rate?" · Simulation":""} →</a>}
        </div>)}
        <small>{answer.criteria?t("Catalogue FleetSense","FleetSense catalog","كتالوج FleetSense"):answer.trips?t("Mes réservations","My reservations","حجوزاتي"):answer.source==="market"?"Marché historique · FleetSense":answer.counts||answer.source==="performance"?"Données du parc · FleetSense":t("Guide FleetSense","FleetSense guide","دليل FleetSense")}</small>
      </>)}
    </div>
  </details>
}
