"use client";

import {useState} from "react";
import {sessionFetch} from "@/lib/session";
import {useLanguage} from "@/features/journey/language";

type Finding={label:string;score:number;box:number[]};
type Scan={image:string;findings:Finding[]};

async function analyze(file:File):Promise<Scan>{
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=640;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#727272";
  ctx.fillRect(0,0,640,640);
  const scale=640/Math.max(bitmap.width,bitmap.height);
  const w=bitmap.width*scale,h=bitmap.height*scale;
  ctx.drawImage(bitmap,(640-w)/2,(640-h)/2,w,h);
  bitmap.close();
  const image=canvas.toDataURL("image/jpeg",0.92);
  const response=await sessionFetch(new Request(new URL("/api/ai/damage/detect",location.origin),{
    method:"POST",headers:{"X-FleetSense":"1","Content-Type":"application/json"},
    body:JSON.stringify({jpeg:image.split(",")[1]})
  }));
  if(!response.ok)throw Error();
  const {findings}=await response.json();
  if(!Array.isArray(findings))throw Error();
  return {image,findings};
}

export function DamageReview({previous,returning}:{previous:string|null;returning:boolean}){
  const {t}=useLanguage();
  const [scans,setScans]=useState<Record<string,Scan>>({});
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const views:Record<string,string>={
    front:t("Front","Avant","الأمام"),rear:t("Rear","Arrière","الخلف"),
    left:t("Left","Gauche","اليسار"),right:t("Right","Droite","اليمين")
  };
  const names:Record<string,string>={
    dent:t("Dent","Bosse","انبعاج"),crack:t("Crack","Fissure","شق"),
    scratch:t("Scratch","Rayure","خدش"),glass_shatter:t("Glass","Vitre brisée","زجاج مكسور"),
    lamp_broken:t("Light","Feu cassé","مصباح مكسور"),tire_flat:t("Flat tire","Pneu à plat","إطار فارغ")
  };
  return <details style={{padding:"1rem",background:"#f2f6fc",borderRadius:16}}>
    <summary>{t("AI damage review · optional","Dommages · aide IA facultative","فحص الأضرار بالذكاء الاصطناعي")}</summary>
    <p>{t("Use matching angles. Photos are temporary. Verify suggestions before saving. No automatic charges.",
      "Gardez les mêmes angles. Photos temporaires. Vérifiez les suggestions avant enregistrement. Aucun prélèvement automatique.",
      "صوّر من نفس الزوايا. الصور مؤقتة. تحقق من النتائج قبل الحفظ. لا خصم تلقائي.")}</p>
    {previous&&<p>{t("Pickup","Départ","الاستلام")} · {previous}</p>}
    <div style={{display:"grid",gap:12,gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,230px),1fr))"}}>
      {Object.entries(views).map(([side,title])=>{
        const scan=scans[side];
        const labels=scan?[...new Set(scan.findings.map(f=>f.label))]:[];
        const prior=previous?.match(new RegExp("\\[AI "+side+": ([a-z_,]+)\\]"))?.[1].split(",");
        const marker="[AI "+side+": "+(labels.join(",")||"none")+"]";
        return <div key={side} style={{minWidth:0}}>
          <label>{title}
            <input type="file" accept="image/jpeg,image/png" disabled={!!busy} style={{maxWidth:"100%"}}
              onChange={async e=>{
                const file=e.target.files?.[0];e.target.value="";
                if(!file)return;
                setError("");
                setScans(old=>Object.fromEntries(Object.entries(old).filter(([key])=>key!==side)));
                if(file.size>10000000||!["image/jpeg","image/png"].includes(file.type)){
                  setError("JPEG / PNG · 10 MB max");return;
                }
                setBusy(side);
                try{const result=await analyze(file);setScans(old=>({...old,[side]:result}));}
                catch{setError(t("Analysis unavailable. Retry or inspect manually.","Analyse indisponible. Réessayez ou inspectez manuellement.","تعذر التحليل. أعد المحاولة أو افحص يدوياً."));}
                finally{setBusy("");}
              }}/>
          </label>
          {busy===side&&<span role="status">{t("Analyzing…","Analyse…","تحليل…")}</span>}
          {scan&&<>
            <svg viewBox="0 0 640 640" width="100%" role="img" aria-label={title}>
              <image href={scan.image} width="640" height="640"/>
              {scan.findings.map(({box:[x,y,r,b]},i)=><g key={i}>
                <rect x={x*640} y={y*640} width={(r-x)*640} height={(b-y)*640} fill="none" stroke="#ffd232" strokeWidth="5"/>
                <text x={x*640+3} y={y*640+26} stroke="#111" fill="white" fontSize="26">{i+1}</text>
              </g>)}
            </svg>
            {!labels.length&&<p>{t("No detection. Check manually.","Aucune détection. Vérifiez manuellement.","لم يتم الكشف. تحقق يدوياً.")}</p>}
            {scan.findings.map((f,i)=><p key={i}>{i+1}. {names[f.label]} · {Math.round(f.score*100)}%
              {returning&&prior&&" · "+(prior.includes(f.label)?t("Type seen at pickup","Type déjà signalé","نوع سابق"):t("Possible change","Changement possible","تغيير محتمل"))}</p>)}
            {returning&&!prior&&<p>{t("No comparable scan","Sans référence comparable","لا توجد مقارنة")}</p>}
            <button type="button" onClick={e=>{
              const input=e.currentTarget.closest("details")?.nextElementSibling?.querySelector<HTMLInputElement>('input[name="condition"]');
              if(!input)return;
              const value=(input.value.replace(new RegExp("\\[AI "+side+": [a-z_,]+\\]","g"),"").trim()+" "+marker).trim();
              if(value.length>input.maxLength){setError(t("Shorten notes","Raccourcissez les notes","اختصر الملاحظات"));return;}
              input.value=value;input.focus();
            }}>{t("Add reviewed result","Ajouter après vérification","إضافة بعد التحقق")}</button>
          </>}
        </div>;
      })}
    </div>
    {error&&<p role="alert">{error}</p>}
  </details>;
}
