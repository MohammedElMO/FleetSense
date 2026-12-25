"use client";

import { FeaturePage } from "@/design-system";
import { Planner } from "../../investment";

export default function OptimizerPage(){
  return <FeaturePage title="Fleet Optimizer" badges={["active","optimization"]}
    description="Choose a fleet for one to five years within your budget and compare potential profit with downside risk."
    tryIt={<Planner/>} cardLabel="How to read the plan"
    modelCard={<div className="max-w-2xl space-y-4 text-sm">
      <p>Start with your budget and vehicle limit. Review daily rates and adjust the available units to match real offers. The shortlist contains 30 example configurations from 2016–2024.</p>
      <p>At zero protection the plan maximizes expected profit. At full protection it maximizes the sum of each car’s average profit in its worst 5% of scenarios. Intermediate settings blend these goals. Only positive scoring candidates qualify. Minimum ROI applies to the whole fleet.</p>
      <p>Annual depreciation uses 30,000 km of additional driving. Other costs and booked days are shared assumptions per car. Annual profit excludes financing and income tax.</p>
    </div>}
    about={<div className="max-w-2xl space-y-4 text-sm">
      <p>Historical Moroccan listing prices, city rental benchmarks and HCP maintenance indices inform the estimates. The listings do not represent live dealer inventory. Model coverage is limited, and city medians may overstate economy rates.</p>
      <p>Daily rates vary by up to 25% and bookings vary from 90 days below to 60 above plan, within 0–365. Zero planned days means no bookings. Vehicles share the same market shocks and the plan assumes sufficient customers for every unit. Results are simulated, not observed loss frequencies.</p>
    </div>}/>;
}
