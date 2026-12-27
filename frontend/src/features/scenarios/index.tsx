"use client";

import dynamic from "next/dynamic";
import {useState} from "react";
import type {Tab} from "@/app/dashboard";
import styles from "./workbench.module.css";

const tools = [
  {key:"resale",name:"Revente",View:dynamic(()=>import("./resale"))},
  {key:"depreciation",name:"Dépréciation",View:dynamic(()=>import("./depreciation"))},
  {key:"rental-price",name:"Tarif journalier",View:dynamic(()=>import("./rental-price"))},
  {key:"demand",name:"Saisonnalité",View:dynamic(()=>import("./demand"))},
  {key:"profitability",name:"Rentabilité",View:dynamic(()=>import("./profitability"))},
  {key:"risk",name:"Risques",View:dynamic(()=>import("./risk"))},
  {key:"optimizer",name:"Allocation du budget",View:dynamic(()=>import("./optimizer"))},
];

export function Scenarios({initial,go}:{initial:string|null;go:(t:Tab)=>void}){
  const [key,select]=useState(initial);
  const active=tools.find(tool=>tool.key===key)??tools[0];
  const View=active.View;
  return <section className={styles.workbench}>
    <nav aria-label="Simulations">
      {tools.map((tool,i)=><button key={tool.key} aria-pressed={tool===active} onClick={()=>{
        if(active===tool)return;
        window.history.replaceState(null,"","/?scenario="+tool.key);
        select(tool.key);
      }}><span>0{i+1}</span>{tool.name}</button>)}
    </nav>
    <header><h2>{active.name}</h2><button onClick={()=>go("Advisor")}>Investir sur le marché →</button></header>
    <View/>
  </section>
}
