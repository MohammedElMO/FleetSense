"use client";

import { Callout, DataSourceNote, EmptyState, FeaturePage, LoadingState } from "@/design-system";
import {
  ResaleForm,
  ResaleModelCard,
  ResaleResult,
  usePredictResale,
  useResaleModelCard,
} from "@/features/resale";

/**
 * Feature 1 screen. Thin: composes features/resale; all logic lives there
 * and in the design system.
 */
export default function ResalePage() {
  const predict = usePredictResale();
  const { data: card } = useResaleModelCard();

  return (
    <FeaturePage
      title="Resale Value Predictor"
      description="What does this car sell for today — and after 1 to 5 years? Always a range, never a bare number."
      badges={["active", "ml"]}
      modelVersion={card?.run_id ? `${card.run_id}/${card.submodel}` : undefined}
      tryIt={
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <ResaleForm onSubmit={(car) => predict.mutate(car)} pending={predict.isPending} />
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
                title="Fill the form to estimate a car"
                hint="The prediction, its range and the 5-year curve will appear here."
              />
            ) : null}
          </div>
        </div>
      }
      modelCard={<ResaleModelCard />}
      about={
        <div className="max-w-2xl space-y-4">
          <p>
            This model predicts the <strong>asking price</strong> of a used car in Morocco from its
            identity (make, model), age, mileage, technical specs and location. It also projects
            the value over the next years, assuming the car keeps driving the yearly mileage you
            set. The range comes from split-conformal prediction calibrated to cover 90% of real
            prices. Five methods were compared (baseline median, Ridge, Random Forest, LightGBM,
            CatBoost); the champion is the one with the lowest test MAE.
          </p>
          <p className="text-sm font-medium">Data sources (merged, 87 000+ clean listings)</p>
          <DataSourceNote
            name="MUCars 2024 — Moroccan Used Cars Dataset"
            url="https://data.mendeley.com/datasets/vjrbcb2rrt/2"
            licence="CC BY 4.0"
            detail="101,896 raw listings scraped in 2024 — main Moroccan source"
          />
          <DataSourceNote
            name="CarPriceMA (avito.ma scrape, July 2025)"
            url="https://github.com/Rhaoufalkhadija/CarPriceMA"
            licence="Research use"
            detail="22,842 raw listings — no city column, research attribution only"
          />
          <DataSourceNote
            name="UsedCarsPricePrediction Morocco (avito.ma scrape, 2026)"
            url="https://github.com/Piktoss/UsedCarsPricePredection-morocco"
            licence="Research use"
            detail="12,862 raw listings — includes city and neighbourhood"
          />
          <Callout variant="info" title="Limits">
            <ul className="list-disc pl-4 space-y-1">
              <li>Prices are asking prices from listings, not actual transaction prices.</li>
              <li>
                Each source covers one scrape period: no seasonality or multi-year trend is
                captured.
              </li>
              <li>
                Mileage is stored as ranges in MUCars; midpoints are used (decision 0002).
              </li>
              <li>avito2025 has no city → treated as a missing category in training.</li>
              <li>A make or model never seen in training gets an extrapolated value (flagged).</li>
            </ul>
          </Callout>
        </div>
      }
    />
  );
}
