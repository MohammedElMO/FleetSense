import type { components } from "@/lib/api/schema";
import { example, project } from "./plan";

type Panel = components["schemas"]["CostPanel"]["cities"][string];
export const categories = {
  "0723": "Maintenance", "0721": "Spare parts", "0722": "Fuel", "0724": "Vehicle services",
};

export function future(plan: typeof example, data: Panel, years: number) {
  let cumulative = 0;
  return Array.from({length: years}, (_, i) => {
    const loss = Math.min(plan.loss, Math.max(0, plan.purchase - plan.loss * i));
    const fixed = project({...plan, loss});
    const maintenance = Math.round(plan.maintenance * data["0723"].factors[i]);
    const adjusted = project({...plan, loss, maintenance,
      parts: Math.round(plan.parts * data["0721"].factors[i]),
      fuel: Math.round(plan.fuel * data["0722"].factors[i]),
      services: Math.round(plan.services * data["0724"].factors[i]),
    });
    if (!adjusted || !fixed) return null;
    cumulative += adjusted.profit;
    return { ...adjusted, maintenance, fixed: fixed.profit, cumulative, returnToDate: cumulative / plan.purchase };
  });
}
