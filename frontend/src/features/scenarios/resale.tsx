"use client";

import { Callout, DataSourceNote, EmptyState, FeaturePage, LoadingState } from "@/design-system";
import {
  ResaleForm,
  ResaleModelCard,
  ResaleResult,
  usePredictResale,
  useResaleModelCard,
} from "@/features/resale";

export default function ResalePage() {
  const predict = usePredictResale();
  const { data: card } = useResaleModelCard();

  return (
    <FeaturePage
      title="Resale Value Predictor"
      description="What does this car sell for today — and after 1 to 5 years? Always a range, never a bare number."
      badges={["active", "ml"]}
      modelVersion={card?.run_id ? `${String(card.run_id).slice(-8)}/${card.submodel}` : undefined}
      tryIt={
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[480px_1fr]">
          {/* Form column */}
          <ResaleForm
            onSubmit={(car) => predict.mutate(car)}
            pending={predict.isPending}
          />

          {/* Results column */}
          <div>
            {predict.isPending ? <LoadingState rows={4} /> : null}

            {predict.isError ? (
              <Callout variant="destructive" title="Prediction failed">
                {predict.error.message}
              </Callout>
            ) : null}

            {predict.data ? (
              <ResaleResult result={predict.data} />
            ) : !predict.isPending && !predict.isError ? (
              <EmptyState
                title="Estimate a vehicle's value"
                hint="Fill in the vehicle details and click Estimate — the prediction, its 90% range and the 5-year depreciation curve will appear here."
              />
            ) : null}
          </div>
        </div>
      }
      modelCard={<ResaleModelCard />}
      about={
        <div className="max-w-2xl space-y-5">
          <p className="text-sm text-[--fs-text-secondary] leading-relaxed">
            This model predicts the <strong className="text-[--fs-text]">asking price</strong> of a
            used car in Morocco from its identity (make, model), age, mileage, technical specs and
            location. It also projects the value over 1–5 years, assuming the car accumulates the
            annual mileage you specify. The range comes from split-conformal prediction calibrated
            to cover 90% of real prices. Five methods were compared; the champion has the lowest
            test MAE.
          </p>

          <div className="space-y-3">
            <h3
              className="text-[13px] font-semibold text-[--fs-text]"
              style={{ fontFamily: "var(--fs-font-heading)" }}
            >
              Training data — 87,000+ clean Moroccan listings
            </h3>
            <div className="space-y-2">
              <DataSourceNote
                name="MUCars 2024 — Moroccan Used Cars Dataset"
                url="https://data.mendeley.com/datasets/vjrbcb2rrt/2"
                licence="CC BY 4.0"
                detail="101,896 raw listings scraped in 2024 — primary academic source"
              />
              <DataSourceNote
                name="CarPriceMA (avito.ma scrape, July 2025)"
                url="https://github.com/Rhaoufalkhadija/CarPriceMA"
                licence="Research use"
                detail="22,842 raw listings — no city column; research attribution only"
              />
              <DataSourceNote
                name="UsedCarsPricePrediction Morocco (avito.ma scrape, 2026)"
                url="https://github.com/Piktoss/UsedCarsPricePredection-morocco"
                licence="Research use"
                detail="12,862 raw listings — includes city and neighbourhood"
              />
            </div>
          </div>

          <Callout variant="info" title="Limitations">
            <ul className="mt-1 list-disc pl-4 space-y-1 text-[--fs-text-secondary]">
              <li>Prices are asking prices from listings, not actual transaction prices.</li>
              <li>Each source covers one scrape period — no seasonality or multi-year trend is captured.</li>
              <li>Mileage is stored as ranges in MUCars; midpoints are used (decision 0002).</li>
              <li>avito2025 has no city — treated as a missing category in training.</li>
              <li>A make or model never seen in training returns an extrapolated value (flagged as a warning).</li>
            </ul>
          </Callout>
        </div>
      }
    />
  );
}
