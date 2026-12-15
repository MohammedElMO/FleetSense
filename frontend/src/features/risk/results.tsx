import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { KpiCard, ModelCard } from "@/design-system";
import { formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import type { components } from "@/lib/api/schema";

type Result = components["schemas"]["Result"];

export function Results({ data }: { data: Result }) {
  const last = data.periods[data.periods.length - 1];
  const peak = Math.max(...data.histogram.map(b => b.count));
  const drivers = Object.entries(data.sensitivity).sort((a,b) => Math.abs(b[1])-Math.abs(a[1]));
  const outcome = (n: number) => formatMAD(Math.abs(n)) + (n < 0 ? " loss" : n > 0 ? " profit" : " break-even");
  return <>
    <div className="grid gap-3 sm:grid-cols-2">
      <KpiCard accent label="Expected total profit" value={formatMAD(last.mean)}
        hint={formatPercent(data.roi) + " cumulative ROI"} />
      <KpiCard label="Chance of loss" value={formatPercent(data.loss)}
        hint={formatNumber(Math.round(data.loss*data.paths)) + " losing scenarios"} />
    </div>
    <ModelCard title="Range of outcomes">
      <p className="text-sm">The middle 90% of simulated profits fall between <strong>{formatMAD(last.low)}</strong> and <strong>{formatMAD(last.high)}</strong>.</p>
      <div className="mt-5 flex h-32 items-end gap-1" role="img" aria-label="Number of scenarios per profit interval">
        {data.histogram.map((b,i) => <div key={i} className="group relative flex h-full min-w-0 flex-1 items-end">
          <button type="button" aria-label={formatMAD(b.start)+" to "+formatMAD(b.end)+", "+b.count+" scenarios"}
            style={{height: Math.max(1,100*b.count/peak)+"%",background:b.count===0?"transparent":b.end<=0?"#c2410c":b.start<0?"#64748b":"#0f766e"}}
            className="w-full rounded-t-sm hover:opacity-80"/>
          <span className={"pointer-events-none absolute top-0 z-10 hidden w-36 rounded-lg bg-slate-900 p-2 text-xs text-white group-hover:block group-focus-within:block " +
            (i < data.histogram.length/2 ? "left-0" : "right-0")}>{formatMAD(b.start)} to {formatMAD(b.end)} · {formatNumber(b.count)} scenarios</span>
        </div>)}
      </div>
      <div className="flex justify-between border-t pt-2 text-xs"><span>{formatMAD(data.histogram[0].start)}</span>
        <span>{formatMAD(data.histogram[data.histogram.length-1].end)}</span></div>
      <div className="mt-5 flex h-2 overflow-hidden rounded-full" aria-hidden>
        <div className="bg-orange-700" style={{width:100*data.loss+"%"}}/>
        <div className="bg-slate-400" style={{width:100*data.even+"%"}}/>
        <div className="bg-teal-700" style={{width:100*data.gain+"%"}}/>
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs">
        <span>Loss {formatPercent(data.loss)}</span><span>Break-even {formatPercent(data.even)}</span>
        <span>Profit {formatPercent(data.gain)}</span>
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {[["Median outcome",last.median],["Threshold for the worst 5%",-data.var95],["Average in the worst 5%",-data.cvar95]].map(([label,value]) =>
          <div key={label} className="flex flex-wrap justify-between gap-1 border-t pt-2"><dt>{label}</dt><dd className="font-semibold">{outcome(Number(value))}</dd></div>)}
      </dl>
    </ModelCard>
    {last.year > 1 && <ModelCard title="Cumulative profit over time">
      <p className="text-xs">Median profit in MAD with the middle 90% of scenarios shaded.</p>
      <ChartContainer style={{height:220}} className="w-full" config={{median:{label:"Median",color:"#0f766e"}}}>
        <ComposedChart data={data.periods.map(p=>({...p,range:[p.low,p.high]}))}>
          <CartesianGrid vertical={false}/>
          <XAxis dataKey="year" tickFormatter={n=>"Year "+n}/>
          <YAxis width={64} tickFormatter={n=>formatNumber(n/1000,1)+"k"}/>
          <ChartTooltip content={<ChartTooltipContent formatter={(v,k)=>[Array.isArray(v)?v.map(n=>formatMAD(Number(n))).join(" – "):formatMAD(Number(v)), k==="range"?" Range":" Median"]}/>}/>
          <ReferenceLine y={0} stroke="#64748b"/>
          <Area dataKey="range" fill="#0f766e" fillOpacity={0.16} stroke="none" isAnimationActive={false}/>
          <Line dataKey="median" stroke="#0f766e" strokeWidth={2} isAnimationActive={false}/>
        </ComposedChart>
      </ChartContainer>
    </ModelCard>}
    <ModelCard title="What moves profit?">
      <p className="mb-4 text-xs">Longer bars show a stronger relationship with profit across your scenarios. Factors can move together.</p>
      {drivers.length===0 && <p>No measurable variation.</p>}
      {drivers.map(([key,v])=><div className="mt-3" key={key}>
        <div className="flex justify-between text-sm"><span>{key}</span><span>{v>=0?"Higher":"Lower"} profit</span></div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className={v>=0?"h-full bg-teal-700":"h-full bg-orange-700"} style={{width:100*Math.abs(v)+"%"}}/></div>
      </div>)}
    </ModelCard>
  </>;
}
