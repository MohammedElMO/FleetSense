"use client";
import {Heart} from "lucide-react";
import {useMutation,useQuery,useQueryClient} from "@tanstack/react-query";
import {api} from "@/lib/session";
import {useLanguage} from "./language";
import s from "./journey.module.css";

export function Favorite({id}:{id:string}){
  const cache=useQueryClient();
  const {t}=useLanguage();
  const saved=useQuery({queryKey:["favorites"],queryFn:()=>api<string[]>("customer/favorites"),staleTime:60000});
  const active=saved.data?.includes(id);
  const change=useMutation({mutationFn:()=>api("customer/favorites/"+id+"?save="+!active,{}),
    onSuccess:async()=>{await Promise.all(["favorites","saved-cars"].map(key=>cache.invalidateQueries({queryKey:[key]})))}});
  return <span className={s.save}><button type="button" aria-pressed={!!active} disabled={change.isPending||!saved.data}
    onClick={()=>change.mutate()}><Heart size={17} fill={active?"currentColor":"none"}/>
    {active?t("Enregistrée","Saved","محفوظة"):t("Favori","Save","حفظ")}</button>
    {(change.isError||saved.isError)&&<span role="alert">{t("Échec","Error","خطأ")}</span>}</span>
}
