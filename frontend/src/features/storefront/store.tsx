"use client";
import {useState,useRef,useEffect,type ReactNode} from "react";
import {useQuery} from "@tanstack/react-query";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight,CalendarDays,CarFront,MapPin,SlidersHorizontal,X,Navigation} from "lucide-react";
import {api} from "@/lib/session";
import {formatMAD,formatKm} from "@/design-system/format";
import type {Car} from "@/app/page-types";
import s from "./store.module.css";

type Listing=Omit<Car,"registration">&{rating?:number};
const cities=["Casablanca","Marrakech","Rabat","Tanger","Fès","Agadir"];
const canonical=(value:string)=>cities.find(c=>c.localeCompare(value.trim(),"fr",{sensitivity:"base"})===0)??value.trim();
const names=["Renault Clio","Dacia Duster","Peugeot 208","Hyundai Tucson","Volkswagen GOLF 8"];
const title=(v:Listing)=>[v.brand,v.model.replaceAll("_"," ")].join(" ");
export function illustration(v:Listing){
  const i=names.findIndex(n=>n.toLowerCase()===title(v).toLowerCase());
  return i===-1?null:"/maroc/"+(i+1)+".jpg";
}
const labels:Record<string,string>={Manual:"Manuelle",Automatic:"Automatique",Petrol:"Essence",Economy:"Économique",Compact:"Compacte",Hybrid:"Hybride",Sedan:"Berline"};
const fr=(name:string)=>labels[name]??name;
const faq=[
  ["Quels documents faut-il préparer ?","Préparez votre permis de conduire et votre pièce d’identité. Transmettez-les uniquement via votre réservation."],
  ["Quelle est la durée de location ?","Choisissez entre 1 et 365 jours. Le tarif est calculé du jour de départ au jour du retour exclu."],
  ["Quand ma réservation est-elle confirmée ?","L’agence examine votre demande. Retrouvez sa réponse dans Mes réservations."],
  ["Comment régler la location ?","Convenez du règlement avec l’agence. Les paiements de démonstration ne débitent aucun compte."],
  ["Comment annuler ?","Avant le jour du départ, ouvrez Mes réservations et choisissez l’annulation."]
];
type Props={today:string;auth?:(mode:string)=>void;book?:(data:object)=>Promise<boolean>;account?:()=>void;message?:ReactNode;busy:boolean};
function Picture({v,index=0}:{v:Listing;index?:number}){
  const id=v.photos?.split(",")[index]?.split(":")[1];
  const src=id?"/api/public/photos/"+id:illustration(v);
  return <div className={s.picture}>{src?<Image unoptimized src={src} width={720} height={440} alt={title(v)}/>:<CarFront size={72}/>}</div>;
}
function Modal({children,close}:{children:ReactNode;close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[]);
  return <dialog className={s.modal} ref={ref} onCancel={close}>
    <button aria-label="Fermer" className={s.close} onClick={close}><X/></button>{children}</dialog>;
}
export function Store({today,auth,book,account,message,busy}:Props){
  const [resume]=useState(()=>new URLSearchParams(typeof window==="undefined"?"":window.location.search));
  const [city,citySet]=useState(resume.get("ville")||cities[0]);
  const [start,from]=useState(resume.get("depart")||"");
  const [end,to]=useState(resume.get("retour")||"");
  const [chosen,choose]=useState(resume.get("voiture")||"");
  const [join,register]=useState(false);
  const [filters,filter]=useState<Record<string,string>>({});
  const [limit,more]=useState(6);
  const [photo,show]=useState(0);
  const days=(Date.parse(end)-Date.parse(start))/86400000;
  const valid=start>=today&&days>0&&days<=365;
  const dates=valid?"?"+new URLSearchParams({start,end}):"";
  const catalog=useQuery({queryKey:["showroom",dates],queryFn:()=>api<Listing[]>("public/vehicles"+dates),refetchInterval:60000});
  const all=catalog.data??[];
  const locations=[...new Set([...cities,...all.map(v=>canonical(v.city))])];
  const local=all.filter(v=>canonical(v.city)===city);
  const fields=["brand","agency","category","fuel","gearbox"] as const;
  const visible=local.filter(v=>fields.every(k=>!filters[k]||v[k]===filters[k])&&
    (!filters.price||v.daily_rate_mad<=+filters.price)&&(!filters.seats||(v.seats??0)>=+filters.seats))
    .sort((a,b)=>a.daily_rate_mad-b.daily_rate_mad);
  // Display a variety of models first while retaining the lowest price per model.
  const first=new Map<string,Listing>();
  for(const v of visible)if(!first.has(title(v)))first.set(title(v),v);
  const ordered=[...first.values(),...visible.filter(v=>first.get(title(v))!==v)];
  const car=local.find(c=>c.id===chosen);
  const image=Math.max(0,cities.indexOf(city));
  const scroll=()=>document.getElementById("flotte")?.scrollIntoView({behavior:"smooth"});
  function select(c:string){citySet(c);filter({});more(6);choose("");show(0)}
  function open(c:Listing){show(0);choose(c.id)}
  function close(){choose("");if(resume.has("voiture"))history.replaceState(null,"","/")}
  function datesForm(){
    return <div className={s.dates}>
      <label><CalendarDays size={16}/> Départ<input type="date" min={today} value={start} onChange={e=>from(e.target.value)}/></label>
      <label>Retour<input type="date" min={start||today} value={end} onChange={e=>to(e.target.value)}/></label>
    </div>
  }
  function sign(mode:string){
    const params=new URLSearchParams({ville:city,depart:start,retour:end,voiture:chosen});
    history.replaceState(null,"","/?"+params);
    auth?.(mode);
  }
  return <div className={s.store} lang="fr">
    <header className={s.nav}><Link href="/" className={s.logo}><Navigation fill="currentColor"/> FleetSense</Link>
      <span className={s.currency}>FR · MAD</span>
      {auth?<><button className={s.agency} onClick={()=>sign("Register agency")}>Espace agence</button>
        <button onClick={()=>sign("Sign in")}>Connexion</button>
        <button className={s.primary} onClick={()=>register(true)}>S’inscrire</button></>:
        <button className={s.primary} onClick={account}>Mes réservations →</button>}
    </header>
    <div className={s.hero} style={{backgroundImage:"linear-gradient(90deg,#081337f5,#081337a6 48%,#08133735),url(/maroc/city"+image+".jpg)"}}>
      <div className={s.wrap}>
        <h1>Location de voiture<br/>à <em>{city}</em></h1>
        <p>Comparez les agences, choisissez votre voiture et envoyez votre demande de réservation en ligne.</p>
        <form className={s.search} onSubmit={e=>{e.preventDefault();if(valid||(!start&&!end))scroll()}}>
          <label><MapPin size={17}/> Prise en charge<select value={city} onChange={e=>select(e.target.value)}>{locations.map(c=><option key={c}>{c}</option>)}</select></label>
          {datesForm()}
          <button className={s.primary}>Voir les voitures disponibles <ArrowRight size={20}/></button>
        </form>
        {(start||end)&&!valid?<p role="alert">Choisissez deux dates valides pour 1 à 365 jours.</p>:<small>Consultez les véhicules librement · Connexion à la réservation</small>}
      </div>
    </div>
    <section id="flotte" className={s.wrap}>
      <h2>Nos voitures à {city}</h2>
      {catalog.isPending?<p>Recherche en cours…</p>:catalog.isError?<button onClick={()=>catalog.refetch()}>Chargement impossible · Réessayer</button>:
        <p>{visible.length?visible.length+" véhicules, à partir de "+formatMAD(visible[0].daily_rate_mad)+" par jour.":"Aucun véhicule pour ces critères."}</p>}
      <details className={s.filters}><summary><SlidersHorizontal size={18}/> Affiner la recherche</summary>
        <div className={s.grid}>{fields.map((k,i)=><label key={k}>{["Marque","Agence","Catégorie","Carburant","Boîte"][i]}
          <select value={filters[k]||""} onChange={e=>filter({...filters,[k]:e.target.value})}>
            <option value="">Tout</option>{[...new Set(local.map(v=>v[k]))].map(x=>x&&<option key={x} value={x}>{fr(x)}</option>)}
          </select></label>)}
          <label>Budget par jour (MAD)<input type="number" min="1" value={filters.price||""} onChange={e=>filter({...filters,price:e.target.value})}/></label>
          <label>Places minimum<input type="number" min="1" value={filters.seats||""} onChange={e=>filter({...filters,seats:e.target.value})}/></label>
          <button onClick={()=>filter({})}>Effacer les filtres</button></div>
      </details>
      <div className={s.grid}>{ordered.slice(0,limit).map(v=><button className={s.card} key={v.id} onClick={()=>open(v)}>
        <Picture v={v}/><div><b>{title(v)}</b><strong>{formatMAD(v.daily_rate_mad)}</strong></div>
        <div><span>{fr(v.gearbox)} · {v.seats??"—"} places · {v.model_year}</span><span>par jour</span></div>
        <small>{v.agency}{v.rating?" · ★ "+v.rating+"/5":""}</small>
      </button>)}</div>
      {limit<visible.length&&<button className={s.more} onClick={()=>more(limit+6)}>Voir plus de voitures ↓</button>}
      <p className={s.note}>Photos de modèles à titre illustratif. Les agences FleetSense Démo utilisent des annonces historiques. Tarifs initiaux basés sur la médiane locale ou celle de Casablanca pour Rabat, Tanger et Fès.</p>
    </section>
    <div className={s.cream}><section className={s.wrap}><h2>Votre location en pratique</h2>
      <div className={s.grid}>{[["Le prix","Le tarif journalier et le total sont affichés avant votre demande."],["La caution","Vérifiez le montant et les modalités avec votre agence."],["Le contrat","Retrouvez votre contrat PDF dans votre espace après sa création."],["La remise des clés","Convenez du lieu et de l’heure de retrait avec votre agence."],["L’état du véhicule","L’agence relève le kilométrage, le carburant et l’état de la voiture."],["Le retour","Consultez votre dossier pour suivre la restitution et la caution."]].map(([t,d])=><div className={s.line} key={t}><b>{t}</b><p>{d}</p></div>)}</div>
    </section></div>
    <section className={s.wrap}><h2>Où récupérer la voiture ?</h2>
      <p>À {city}, sélectionnez votre agence puis confirmez le point de rendez-vous avec elle.</p>
      <div className={s.split}><Image unoptimized width={800} height={520} alt={city} src={"/maroc/city"+image+".jpg"}/>
        <div><h2>Explorer le Maroc</h2>{cities.filter(c=>c!==city).map(c=><button className={s.destination} key={c} onClick={()=>{select(c);scroll()}}>{c}<ArrowRight size={19}/></button>)}</div>
      </div>
      {local.some(v=>v.rating)&&<><h2>Avis après location</h2><div className={s.grid}>{local.filter(v=>v.rating).slice(0,3).map(v=><button className={s.line} key={v.id} onClick={()=>open(v)}>{title(v)} · ★ {v.rating}/5<br/>{v.agency}</button>)}</div></>}
      <div className={s.split}><h2>Avant de réserver</h2><div>{faq.map(([question,answer])=><details className={s.line} key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></div>
    </section>
    <footer className={s.footer}><div className={s.wrap}><h2>Vous gérez une agence ?</h2>
      <p>Planifiez vos locations, suivez votre rentabilité et préparez vos prochains achats avec FleetSense.</p>
      {auth&&<button onClick={()=>sign("Register agency")}>Créer un espace agence →</button>}
      <div>FleetSense · Maroc <a href="/maroc/CREDITS.txt">Crédits photos</a><a href="#flotte">Nos voitures ↑</a></div></div></footer>
    {join&&<Modal close={()=>register(false)}><h2>Créer un compte</h2><p>Choisissez votre espace.</p>
      <button className={s.destination} onClick={()=>sign("Register customer")}>Je suis un client <ArrowRight/></button>
      <button className={s.destination} onClick={()=>sign("Register agency")}>Je suis une agence <ArrowRight/></button></Modal>}
    {chosen&&!catalog.isPending&&<Modal close={close}>{!car?<><h2>Véhicule indisponible</h2><button className={s.primary} onClick={()=>{close();from("");to("")}}>Modifier les dates</button></>:<>
      <Picture v={car} index={photo}/>
      {car.photos?.includes(",")&&car.photos.split(",").map((id,i)=><button key={id} onClick={()=>show(i)}>Photo {i+1}　</button>)}
      <h2>{title(car)} · {car.model_year}</h2><p>{car.agency} · {city} {car.rating?" · ★ "+car.rating+"/5":""}</p>
      {!car.photos&&<small>Photo de modèle illustrative</small>}
      <p>{fr(car.gearbox)} · {fr(car.fuel)} · {formatKm(car.mileage_km)} · {car.seats??"—"} places · {car.doors??"—"} portes</p>
      <p>{formatMAD(car.daily_rate_mad)} / jour · Caution et conditions à confirmer avec l’agence.</p>
      {datesForm()}
      {valid?<p><b>{days} jour(s) · Total {formatMAD(days*car.daily_rate_mad)}</b></p>:<p>Choisissez vos dates de location (1 à 365 jours).</p>}
      {message}
      <button className={s.primary} disabled={!valid||busy||catalog.isFetching} onClick={async()=>{
        if(!book)return sign("Sign in");
        if(await book({vehicle:car.id,start,end,rate:car.daily_rate_mad})){close();account?.()}
      }}>{auth?"Se connecter pour réserver":"Envoyer ma demande"} <ArrowRight size={18}/></button>
      <h3>Voitures similaires</h3>{local.filter(v=>v.id!==car.id&&v.category===car.category).slice(0,2).map(v=><button key={v.id} className={s.destination} onClick={()=>open(v)}>{title(v)} · {formatMAD(v.daily_rate_mad)} / jour <ArrowRight size={16}/></button>)}
    </>}</Modal>}
  </div>
}
