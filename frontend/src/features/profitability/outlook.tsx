import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ModelCard } from "@/design-system";
import { formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { example } from "./plan";
import { categories, future } from "./projection";

type Panel = components["schemas"]["CostPanel"];

function History({ values }: { values: number[] }) {
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  const path = values.map((v, i) =>
    (i ? "L" : "M") + (i * 460 / (values.length - 1)) + " " + (span ? 82 - 76 * (v-low)/span : 44)
  ).join(" ");
  return <figure className="mt-3 text-xs">
    <figcaption className="flex justify-between gap-2">
      <span>HCP index · 2017 = 100</span>
      <strong>{formatPercent(values[115] / values[103] - 1)} over the last 12 months shown</strong>
    </figcaption>
    <svg viewBox="0 0 460 90" className="my-2 w-full text-[var(--fs-accent)]" role="img"
      aria-label={"Monthly index ranging from " + formatNumber(low,1) + " to " + formatNumber(low+span,1)}>
      <path d={path + " L460 90 L0 90 Z"} fill="currentColor" opacity=".09"/>
      <path d={path} stroke="currentColor" strokeWidth="2" fill="none"/>
    </svg>
    <div className="flex justify-between">
      <span>Jan 2017 · {formatNumber(values[0],1)}</span>
      <span>Aug 2026 · {formatNumber(values[115],1)}</span>
    </div>
  </figure>;
}

export function Outlook({ plan }: { plan: typeof example }) {
  const [city,setCity] = useState("National");
  const [years,setYears] = useState(3);
  const [code,setCode] = useState("0723");
  const query = useQuery({
    queryKey: ["profitability","inflation"],
    queryFn: () => unwrap<Panel>(api.GET("/api/ai/profitability/inflation")),
    staleTime: 3600000, retry: false,
  });
  if (query.isPending) return <p>Loading Moroccan price history…</p>;
  if (query.isError) return <p>Price projections unavailable. Your annual calculation still works.{" "}
    <button className="underline" onClick={() => query.refetch()}>Retry</button></p>;
  const data = query.data.cities[city];
  const rows = future(plan,data,years);
  const last = rows[years-1];
  if (!last || rows.some(r => !r)) return <p>Reduce costs to project within the supported range.</p>;
  return <ModelCard title="Moroccan cost outlook">
    <div className="grid grid-cols-2 gap-3 text-sm">
      <label>Location
        <select className="fs-input fs-select w-full" value={city} onChange={e => setCity(e.target.value)}>
          {Object.keys(query.data.cities).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label>Projection period
        <select className="fs-input fs-select w-full" value={years} onChange={e => setYears(+e.target.value)}>
          {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} {n === 1 ? "year" : "years"}</option>)}
        </select>
      </label>
    </div>
    <p className="mt-4 text-sm">Cumulative profit · <strong>{formatMAD(last.cumulative)}</strong> · {formatPercent(last.returnToDate)} cumulative ROI</p>
    <div className="my-3 overflow-x-auto">
      <table className="w-full whitespace-nowrap text-right text-xs tabular-nums">
        <caption className="pb-2 text-left">Annual profit and daily break-even rate in MAD</caption>
        <thead><tr>{["Year","Fixed profit¹","Adjusted profit","ROI","Maintenance","Daily floor"].map(h =>
          <th className="px-2 py-2" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r,i) => r && <tr className="border-t" key={i}>
          <th>{i+1}</th>
          <td className="p-2">{formatNumber(r.fixed)}</td>
          <td className="p-2 font-bold">{formatNumber(r.profit)}</td>
          <td className="p-2">{formatPercent(r.roi)}</td>
          <td className="p-2">{formatNumber(r.maintenance)}</td>
          <td className="p-2">{r.minRate === null ? "—" : formatNumber(r.minRate)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mb-3 text-xs leading-relaxed">¹ Profit if prices stay fixed. Adjusted profit applies projected changes since August 2026 to your maintenance, parts, fuel and vehicle service budgets. Year 1 uses August 2027 prices. Other assumptions stay fixed. Total depreciation is capped at vehicle value. Fuel forecasts are especially uncertain.</p>
    <button type="button" className="my-4 block rounded-xl bg-[var(--fs-primary)] px-4 py-3 text-center text-sm font-semibold text-white"
      onClick={()=>location.assign("/?scenario=risk&" + new URLSearchParams(Object.entries({...plan, city, years}).map(([k,v]) => [k,String(v)])))}>
      Test this plan in Risk Simulator →
    </button>
    <label className="text-sm">Historical prices
      <select className="fs-input fs-select w-full" value={code} onChange={e => setCode(e.target.value)}>
        {Object.entries(categories).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
    <History values={data[code].history}/>
    <a className="mt-3 inline-block text-xs underline" href="https://data.gov.ma/data/fr/dataset/data_i4166">Source · HCP Morocco, monthly consumer price index</a>
  </ModelCard>;
}
