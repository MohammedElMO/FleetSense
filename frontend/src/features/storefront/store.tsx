"use client";
import {Copilot} from "@/features/recommendations/copilot";
import {useState,useRef,useEffect,type ReactNode} from "react";
import {useQueries,useQuery} from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight,CalendarDays,MapPin,SlidersHorizontal,X} from "lucide-react";
import {Assistant,match} from "@/features/recommendations/assistant";
import {api} from "@/lib/session";
import {formatMAD} from "@/design-system/format";
import type {Car} from "@/app/page-types";
import {FleetLogo} from "@/design-system/components/fleet-logo";
import {Languages,useLanguage,spec} from "../journey/language";
import {carURL} from "../journey/dates";
import {Favorite} from "../journey/favorite";
import {VehicleVisual,illustration} from "@/design-system/components/vehicle-visual";
export {illustration};
import s from "./store.module.css";

type Listing=Omit<Car,"registration">&{rating?:number;simulation_rate?:string;rate_city?:string;rate_year?:number};
type Result={items:Listing[];total:number;minimum:number|null};
const cities=["Casablanca","Marrakech","Rabat","Tanger","Fès","Agadir"];
const canonical=(value:string)=>cities.find(c=>c.localeCompare(value.trim(),"fr",{sensitivity:"base"})===0)??value.trim();
const title=(v:Listing)=>[v.brand,v.model.replaceAll("_"," ")].join(" ");

type Props={today:string;auth?:(mode:string)=>void;book?:boolean;account?:()=>void;message?:ReactNode;busy:boolean};
function Picture({v,index=0}:{v:Listing;index?:number}){
  const id=v.photos?.split(",")[index]?.split(":")[1];
  return <div className={s.picture}><VehicleVisual car={v} upload={id?"/api/public/photos/"+id:undefined}/></div>;
}
function Modal({children,close}:{children:ReactNode;close:()=>void}){
  const {t}=useLanguage();
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[]);
  return <dialog className={s.modal} ref={ref} onCancel={close}>
    <button aria-label={t("Fermer","Close","إغلاق")} className={s.close} onClick={close}><X/></button>{children}</dialog>;
}
export function Store({today,auth,book,account,message}:Props){
  const {lang,t}=useLanguage();
const faq=[
  [t("Quels documents faut-il préparer ?","Which documents do I need?","ما الوثائق المطلوبة؟"),t("Préparez votre permis de conduire et votre pièce d’identité. Transmettez-les uniquement via votre réservation.","Prepare your driving licence and ID. Upload only through your booking.","جهز رخصة القيادة وبطاقة الهوية. أرسلهما من خلال حجزك فقط.")],
  [t("Quelle est la durée de location ?","How long can I rent?","ما هي مدة الإيجار؟"),t("Choisissez entre 1 et 365 jours. Le tarif est calculé du jour de départ au jour du retour exclu.","Choose 1–365 days. The return day is excluded.","اختر بين يوم واحد و365 يوماً. يوم الإرجاع غير محسوب.")],
  [t("Quand ma réservation est-elle confirmée ?","When is my booking confirmed?","متى يتم تأكيد الحجز؟"),t("L’agence examine votre demande. Retrouvez sa réponse dans Mes réservations.","The agency reviews your request. Check My reservations for updates.","تراجع الوكالة طلبك. اطلع على الرد في حجوزاتي.")],
  [t("Comment régler la location ?","How do I pay?","كيف أدفع؟"),t("Convenez du règlement avec l’agence. Les paiements de démonstration ne débitent aucun compte.","Agree payment with the agency. Demo payments do not charge you.","اتفق مع الوكالة على الدفع. لا يتم خصم أموال في الدفع التجريبي.")],
  [t("Comment annuler ?","How do I cancel?","كيف ألغي الحجز؟"),t("Avant le jour du départ, ouvrez Mes réservations et choisissez l’annulation.","Cancel before pickup day in My reservations.","يمكن الإلغاء من حجوزاتي قبل يوم الاستلام.")]
];
  const fr=(value:string)=>spec(value,t);
  const [saved,favorites]=useState(false);
  const [resume]=useState(()=>new URLSearchParams(typeof window==="undefined"?"":window.location.search));
  const [city,citySet]=useState(resume.get("ville")||cities[0]);
  const [start,from]=useState(resume.get("depart")||"");
  const [end,to]=useState(resume.get("retour")||"");
  const [join,register]=useState(false);
  const [filters,filter]=useState<Record<string,string>>({});
  const [compare,setCompare]=useState<Listing[]>([]);
  const days=(Date.parse(end)-Date.parse(start))/86400000;
  const valid=start>=today&&days>0&&days<=365;
  const dates=valid?{start,end}:undefined;
  const fields=["brand","agency","category","fuel","gearbox"] as const;
  const options=useQuery({queryKey:["showroom-options"],queryFn:()=>api<Record<string,string[]>>("public/catalog/options"),staleTime:60000});
  const locations=[...new Set([...cities,...(options.data?.city??[]).map(canonical)])];
  const params=new URLSearchParams(saved?{view:"favorites"}:{...dates,...filters,city}).toString();
  const [paging,setPaging]=useState({params:"",page:0});
  const page=paging.params===params?paging.page:0;
  const catalog=useQuery({queryKey:[saved?"saved-cars":"showroom",params,page],queryFn:()=>api<Result>((saved?"customer/selection?":"public/catalog?")+params+"&page="+page),refetchInterval:60000});
  const picks=useQuery({queryKey:["personal",city,start,end],enabled:!!book&&!saved,
    queryFn:()=>api<Result>("customer/selection?"+new URLSearchParams({...dates,city}))});
  const guide=useQuery({queryKey:["guide",city],enabled:!!book&&!saved,staleTime:300000,retry:false,
    queryFn:()=>api<{rate:number|null;vehicles:number;year?:number;month?:number}>("customer/city-guide?city="+encodeURIComponent(city))}).data;
  const local=catalog.data?.items??[];
  const total=catalog.data?.total??0;
  const comparisons=useQueries({queries:compare.map(v=>{
    const query=new URLSearchParams({...dates,city:v.city,id:v.id}).toString();
    return {queryKey:["showroom-detail",query],queryFn:()=>api<Result>("public/catalog?"+query),refetchInterval:60000};
  })});
  function navigate(next:number){setPaging({params,page:next});scroll()}
  const image=Math.max(0,cities.indexOf(city));
  const scroll=()=>document.getElementById("flotte")?.scrollIntoView({behavior:"smooth"});
  function select(c:string){citySet(c);setCompare([]);filter({});setPaging({params:"",page:0});favorites(false)}
  function open(c:Listing){location.assign(carURL(c.id,start,end))}
  function datesForm(){
    return <div className={s.dates}>
      <label><CalendarDays size={16}/>{t(" Départ"," Pickup"," الاستلام")}<input type="date" min={today} value={start} onChange={e=>from(e.target.value)}/></label>
      <label>{t("Retour","Return","الإرجاع")}<input type="date" min={start||today} value={end} onChange={e=>to(e.target.value)}/></label>
    </div>
  }
  function sign(mode:string){
    const params=new URLSearchParams({ville:city,depart:start,retour:end});
    history.replaceState(null,"","/?"+params);
    auth?.(mode);
  }
  return <div className={s.store} lang={lang}>
    <header className={s.nav}><Link href="/" className={s.logo}><FleetLogo/></Link>
      <Languages/>
      {auth?<><button className={s.agency} onClick={()=>sign("Register agency")}>{t("Espace agence","Agency area","فضاء الوكالة")}</button>
        <button onClick={()=>sign("Sign in")}>{t("Connexion","Sign in","تسجيل الدخول")}</button>
        <button className={s.primary} onClick={()=>register(true)}>{t("S’inscrire","Sign up","إنشاء حساب")}</button></>:
        <><button onClick={()=>{favorites(!saved);setPaging({params:"",page:0});scroll()}}>{saved?t("Catalogue","Catalog","السيارات"):t("Favoris","Favorites","المفضلة")}</button>
        <button className={s.primary} onClick={account}>{t("Mes réservations","My reservations","حجوزاتي")} →</button></>}
    </header>
    {message}
    <div className={s.hero} style={{backgroundImage:"linear-gradient(90deg,#081337f5,#081337a6 48%,#08133735),url(/maroc/city"+image+".jpg)"}}>
      <div className={s.wrap}>
        <h1>{t("Location de voiture","Car rental","كراء السيارات")}<br/>{t("à ","in ","في ")}<em>{city}</em></h1>
        <p>{t("Comparez les agences, choisissez votre voiture et envoyez votre demande de réservation en ligne.","Compare agencies, choose a car and request your booking online.","قارن بين الوكالات واختر سيارتك وأرسل طلب الحجز عبر الإنترنت.")}</p>
        <form className={s.search} onSubmit={e=>{e.preventDefault();if(valid||(!start&&!end)){favorites(false);scroll()}}}>
          <label><MapPin size={17}/>{t(" Prise en charge"," Pickup city"," مدينة الاستلام")}<select value={city} onChange={e=>select(e.target.value)}>{locations.map(c=><option key={c}>{c}</option>)}</select></label>
          {datesForm()}
          <button className={s.primary}>{t("Voir les voitures disponibles ","Show available cars ","عرض السيارات المتاحة ")}<ArrowRight size={20}/></button>
        </form>
        {(start||end)&&!valid?<p role="alert">{t("Choisissez deux dates valides pour 1 à 365 jours.","Select a valid rental period of 1–365 days.","اختر فترة صالحة من يوم واحد إلى 365 يوماً.")}</p>:<small>{t("Consultez les véhicules librement · Connexion à la réservation","Browse freely · Sign in to reserve","تصفح بحرية · تسجيل الدخول مطلوب للحجز")}</small>}
      </div>
    </div>
    <section id="flotte" className={s.wrap}>
      {!saved&&!!picks.data?.items.length&&<div className={s.comparison}>
        <h3>{t("Inspiré de votre dernière location","Based on your last completed rental","بناءً على آخر إيجار مكتمل")}</h3>
        <p>{t("Marque, catégorie, boîte et proximité du tarif journalier","Similar brand, category, transmission and daily rate","الماركة والفئة وناقل الحركة والسعر اليومي")}</p>
        <div className={s.grid}>{picks.data.items.map(v=><button key={v.id} onClick={()=>open(v)}>
          <Picture v={v}/><b>{title(v)} · {formatMAD(v.daily_rate_mad)}</b></button>)}</div>
      </div>}
      <h2>{saved?t("Mes favoris","My favorites","المفضلة"):t("Nos voitures à ","Our cars in ","سياراتنا في ")+city}</h2>
      {saved&&<p>{t("Toutes les villes. Vérifiez les dates sur la fiche.","All cities. Check dates on the vehicle page.","جميع المدن. تحقق من التواريخ في صفحة السيارة.")}</p>}
      {book&&!saved&&guide&&<div>
        {guide.rate!=null&&<p>{t("Tarif moyen hors simulation","Average listed rate excluding simulations","متوسط السعر دون المحاكاة")} · {city} · {formatMAD(guide.rate)} / {t("jour","day","يوم")} ({guide.vehicles})</p>}
        {guide.month&&guide.year&&<p>{t("Pic de trafic aérien estimé, hors réservations","Estimated air traffic peak, independent of bookings","ذروة الرحلات الجوية المتوقعة، مستقلة عن الحجوزات")} · {new Date(guide.year,guide.month-1,1).toLocaleDateString(lang,{month:"long",year:"numeric"})}</p>}
      </div>}
      {book&&!saved&&<Copilot key={params+lang} city={city} filters={filters} {...dates}/>}
      {book&&!saved&&<Assistant apply={values=>{
        const location=values.city?match(locations,values.city):city;
        if(!location)return t("Ville indisponible. Choisissez une ville dans la liste.","Choose a supported city.","اختر مدينة متاحة.");
        const next:Record<string,string>={};
        for(const key of fields){
          if(key==="agency"||!values[key])continue;
          const option=match(options.data?.[key]??[],values[key]);
          if(!option)return t("Critère indisponible · ","Unsupported filter · ","خيار غير متاح · ")+values[key];
          next[key]=option;
        }
        if(values.budget)next.price=String(values.budget);
        if(values.seats)next.seats=String(values.seats);
        if(!Object.keys(next).length&&!values.city)return t("Précisez vos critères de location.","Enter your rental preferences.","حدد متطلباتك.");
        select(location);
        filter({...next,sort:"price"});
        return t("Filtres appliqués · ","Filters applied · ","تم تطبيق الفلاتر · ")+[location,next.brand,next.category,next.gearbox,next.fuel,
          next.seats&&next.seats+" places minimum",next.price&&next.price+" MAD/j maximum"].filter(Boolean).join(" · ")+
          t(". Vérifiez les dates dans le formulaire. Les modèles les moins chers apparaissent en premier.",". Check the dates. Lowest prices first.",". تحقق من التواريخ. الأسعار الأقل أولاً.");
      }}/>}
      {catalog.isPending?<p>{t("Recherche en cours…","Searching…","جار البحث…")}</p>:catalog.isError?<button onClick={()=>catalog.refetch()}>{t("Chargement impossible · Réessayer","Loading failed · Retry","تعذر التحميل · أعد المحاولة")}</button>:
        <p>{total?total.toLocaleString(lang)+t(" véhicules, à partir de "," vehicles, from "," سيارة، ابتداءً من ")+formatMAD(catalog.data.minimum??0)+t(" par jour."," per day."," في اليوم."):t("Aucun véhicule pour ces critères.","No vehicles match these filters.","لا توجد سيارات مطابقة.")}</p>}
      {!saved&&<><div className={s.toolbar}>
        <input type="search" maxLength={120} aria-label={t("Chercher un modèle","Find a model","ابحث عن طراز")} placeholder={t("Marque, modèle ou agence","Brand, model or agency","العلامة أو الطراز أو الوكالة")} value={filters.q??""} onChange={e=>filter({...filters,q:e.target.value})}/>
        <select aria-label={t("Trier","Sort","ترتيب")} value={filters.sort??""} onChange={e=>filter({...filters,sort:e.target.value})}>
          <option value="">{t("Diversité de modèles","Variety of models","تنوع الطرازات")}</option><option value="price">{t("Prix croissant","Lowest price","السعر الأقل")}</option><option value="recent">{t("Plus récentes","Newest","الأحدث")}</option>
        </select>
      </div>
      <details className={s.filters}><summary><SlidersHorizontal size={18}/>{t(" Affiner la recherche"," Filters"," تصفية البحث")}</summary>
        <div className={s.grid}>{fields.map((k,i)=><label key={k}>{[t("Marque","Brand","العلامة"),t("Agence","Agency","الوكالة"),t("Catégorie","Category","الفئة"),t("Carburant","Fuel","الوقود"),t("Boîte","Gearbox","ناقل الحركة")][i]}
          <select value={filters[k]||""} onChange={e=>filter({...filters,[k]:e.target.value})}>
            <option value="">{t("Tout","All","الكل")}</option>{(options.data?.[k]??[]).map(x=>x&&<option key={x} value={x}>{fr(x)}</option>)}
          </select></label>)}
          <label>{t("Budget par jour (MAD)","Daily budget (MAD)","الميزانية اليومية (درهم)")}<input type="number" min="1" value={filters.price||""} onChange={e=>filter({...filters,price:e.target.value})}/></label>
          <label>{t("Places minimum","Minimum seats","الحد الأدنى للمقاعد")}<input type="number" min="1" value={filters.seats||""} onChange={e=>filter({...filters,seats:e.target.value})}/></label>
          <button onClick={()=>filter({})}>{t("Effacer les filtres","Clear filters","مسح الفلاتر")}</button></div>
      </details></>}
      {!!compare.length&&<section className={s.comparison}>
        <h3>{t("Mon comparatif · ","Compare · ","مقارنة · ")}{compare.length}/3</h3>
        <div className={s.grid}>{compare.map((v,i)=>{
          const current=comparisons[i].data?.items[0];
          return <article key={v.id}>
            <Picture v={v}/><b>{title(v)} · {v.model_year}</b>
            <p>{v.agency} · {fr(v.fuel)} · {fr(v.gearbox)} · {v.seats??"—"} {t("places","seats","مقاعد")}</p>
            {current?<button onClick={()=>open(current)}>{formatMAD(current.daily_rate_mad)} / {t("jour","day","يوم")} {valid?" · "+formatMAD(days*current.daily_rate_mad)+t(" au total"," total"," إجمالاً"):""} →</button>:
              <p>{comparisons[i].isPending?t("Vérification…","Checking…","جار التحقق…"):comparisons[i].isError?t("Vérification impossible","Check failed","تعذر التحقق"):t("Indisponible à ces dates","Unavailable for these dates","غير متاح في هذه التواريخ")}</p>}
            <button onClick={()=>setCompare(compare.filter(x=>x.id!==v.id))}>{t("Retirer","Remove","إزالة")}</button>
          </article>;
        })}</div>
      </section>}
      <div className={s.grid}>{local.map(v=><article key={v.id}><button className={s.card} onClick={()=>open(v)}>
        <Picture v={v}/><div><b>{title(v)}</b><strong>{formatMAD(v.daily_rate_mad)}</strong></div>
        <div><span>{fr(v.gearbox)} · {v.seats??"—"} {t("places","seats","مقاعد")} · {v.model_year}</span><span>{t("par jour","per day","في اليوم")}</span></div>
        <small>{saved?v.city+" · ":""}{v.agency}{v.rating?" · ★ "+v.rating+"/5":""}</small>
      </button>
      {book&&<Favorite id={v.id}/>}
      <button className={s.add} disabled={compare.length>=3||compare.some(x=>x.id===v.id)}
        onClick={()=>setCompare([...compare,v])}>{compare.some(x=>x.id===v.id)?t("Dans le comparatif","Added to comparison","مضافة للمقارنة"):t("+ Comparer","+ Compare","+ مقارنة")}</button>
      </article>)}</div>
      {book&&!saved&&catalog.data&&!total&&Object.values(filters).some(Boolean)&&<button className={s.primary} onClick={()=>filter({})}>
        {t("Autres véhicules aux mêmes dates","Other vehicles for these dates","سيارات أخرى في نفس التواريخ")}</button>}
      {(total>12||page>0)&&<nav className={s.toolbar} aria-label="Pages du catalogue">
        <button disabled={!page} onClick={()=>navigate(page-1)}>{t("← Précédent","← Previous","السابق")}</button>
        <span>{t("Page","Page","صفحة")} {page+1} / {Math.max(1,Math.ceil(total/12))}</span>
        <button disabled={(page+1)*12>=total} onClick={()=>navigate(page+1)}>{t("Suivant →","Next →","التالي")}</button>
      </nav>}
      <p className={s.note}>{t("Photos de modèles à titre illustratif. Les agences FleetSense Démo utilisent des annonces historiques. Flotte simulée · agences, tarifs et caractéristiques complétées à titre de démonstration.","Representative images. FleetSense demo cars come from historical listings. Agencies, rates and some vehicle details are simulated.","صور توضيحية. تعتمد سيارات العرض على إعلانات سابقة. الوكالات والأسعار وبعض المواصفات افتراضية.")}</p>
    </section>
    <div className={s.cream}><section className={s.wrap}><h2>{t("Votre location en pratique","Rental guide","دليل الكراء")}</h2>
      <div className={s.grid}>{[[t("Le prix","Price","السعر"),t("Le tarif journalier et le total sont affichés avant votre demande.","See the daily rate and total before submitting.","اطلع على السعر اليومي والمجموع قبل إرسال الطلب.")],[t("La caution","Deposit","الضمان"),t("Vérifiez le montant et les modalités avec votre agence.","Check the amount and conditions with the agency.","تحقق من المبلغ والشروط مع الوكالة.")],[t("Le contrat","Contract","العقد"),t("Retrouvez votre contrat PDF dans votre espace après sa création.","Your PDF contract will be available in your account when issued.","ستجد العقد في حسابك بعد إصداره.")],[t("La remise des clés","Key handover","تسليم المفاتيح"),t("Convenez du lieu et de l’heure de retrait avec votre agence.","Arrange the pickup place and time with your agency.","اتفق مع الوكالة على مكان ووقت الاستلام.")],[t("L’état du véhicule","Vehicle condition","حالة السيارة"),t("L’agence relève le kilométrage, le carburant et l’état de la voiture.","The agency records mileage, fuel and vehicle condition.","تسجل الوكالة المسافة والوقود وحالة السيارة.")],[t("Le retour","Return","الإرجاع"),t("Consultez votre dossier pour suivre la restitution et la caution.","Follow the return and deposit in your account.","تابع الإرجاع والضمان في حسابك.")]].map(([t,d])=><div className={s.line} key={t}><b>{t}</b><p>{d}</p></div>)}</div>
    </section></div>
    <section className={s.wrap}><h2>{t("Où récupérer la voiture ?","Where do I pick up the car?","أين أستلم السيارة؟")}</h2>
      <p>{city} · {t("Confirmez le point de rendez-vous avec votre agence.","Confirm the pickup point with your agency.","أكد مكان الاستلام مع الوكالة.")}</p>
      <div className={s.split}><Image unoptimized width={800} height={520} alt={city} src={"/maroc/city"+image+".jpg"}/>
        <div><h2>{t("Explorer le Maroc","Explore Morocco","اكتشف المغرب")}</h2>{cities.filter(c=>c!==city).map(c=><button className={s.destination} key={c} onClick={()=>{select(c);scroll()}}>{c}<ArrowRight size={19}/></button>)}</div>
      </div>
      {local.some(v=>v.rating)&&<><h2>{t("Avis après location","Rental reviews","تقييمات المستأجرين")}</h2><div className={s.grid}>{local.filter(v=>v.rating).slice(0,3).map(v=><button className={s.line} key={v.id} onClick={()=>open(v)}>{title(v)} · ★ {v.rating}/5<br/>{v.agency}</button>)}</div></>}
      <div className={s.split}><h2>{t("Avant de réserver","Before booking","قبل الحجز")}</h2><div>{faq.map(([question,answer])=><details className={s.line} key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></div>
    </section>
    <footer className={s.footer}><div className={s.wrap}><h2>{t("Vous gérez une agence ?","Running an agency?","هل تدير وكالة؟")}</h2>
      <p>{t("Planifiez vos locations, suivez votre rentabilité et préparez vos prochains achats avec FleetSense.","Manage rentals, monitor profit and plan your next purchases with FleetSense.","نظم الإيجارات وتابع الأرباح وخطط لمشترياتك مع FleetSense.")}</p>
      {auth&&<button onClick={()=>sign("Register agency")}>{t("Créer un espace agence →","Create an agency account →","إنشاء حساب وكالة")}</button>}
      <div>FleetSense · {t("Maroc","Morocco","المغرب")} <a href="/maroc/CREDITS.txt">{t("Crédits photos","Photo credits","مصادر الصور")}</a><a href="#flotte">{t("Nos voitures ↑","Our cars ↑","سياراتنا ↑")}</a></div></div></footer>
    {join&&<Modal close={()=>register(false)}><h2>{t("Créer un compte","Create an account","إنشاء حساب")}</h2><p>{t("Choisissez votre espace.","Choose your account type.","اختر نوع الحساب.")}</p>
      <button className={s.destination} onClick={()=>sign("Register customer")}>{t("Je suis un client ","I’m a customer ","أنا عميل ")}<ArrowRight/></button>
      <button className={s.destination} onClick={()=>sign("Register agency")}>{t("Je suis une agence ","I represent an agency ","أنا وكالة ")}<ArrowRight/></button></Modal>}
  </div>
}
