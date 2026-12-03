"use client";

import {
  BarChartH,
  Callout,
  FactList,
  KpiCard,
  LoadingState,
  MetricTable,
  ModelCard,
  ModelComparisonChart,
  Section,
  type MetricRow,
  type SubmodelEntry,
} from "@/design-system";
import { formatDate, formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { useResaleModelCard } from "../api";

interface ComparisonEntry {
  test: { mae: number; mape: number; rmse: number; r2: number };
  cv_mae_mean: number;
  groupkfold_mae: number;
  conformal_coverage_test: number;
}

/** "Model card" tab: visual comparison dashboard + detailed metrics table. */
export function ResaleModelCard() {
  const { data: card, isPending, isError, error, refetch } = useResaleModelCard();

  if (isPending) return <LoadingState rows={4} />;
  if (isError) {
    return (
      <Callout variant="destructive" title="Could not load the model card">
        {error.message}{" "}
        <button className="underline" onClick={() => refetch()}>
          Retry
        </button>
      </Callout>
    );
  }

  const comparison = (card.comparison ?? {}) as {
    champion?: string;
    friedman?: { p_value: number };
    submodels?: Record<string, ComparisonEntry>;
  };

  const champion = comparison.champion ?? "";
  const submodelsMap = comparison.submodels ?? {};

  // Rows for the detailed table
  const rows: MetricRow[] = Object.entries(submodelsMap).map(([name, r]) => ({
    name,
    highlight: name === champion,
    values: {
      mae: formatMAD(r.test.mae),
      mape: formatPercent(r.test.mape),
      rmse: formatMAD(r.test.rmse),
      r2: formatNumber(r.test.r2, 3),
      cv: formatMAD(r.cv_mae_mean),
      group: formatMAD(r.groupkfold_mae),
      coverage: formatPercent(r.conformal_coverage_test),
    },
  }));

  // Entries for the visual comparison chart
  const chartModels: SubmodelEntry[] = Object.entries(submodelsMap).map(([name, r]) => ({
    name,
    mae: r.test.mae,
    mape: r.test.mape,
    r2: r.test.r2,
    groupkfold_mae: r.groupkfold_mae,
    coverage: r.conformal_coverage_test,
    isChampion: name === champion,
  }));

  const shap = (card.shap_top10 ?? []) as { feature: string; mean_abs_shap: number }[];
  const stats = (card.data_stats ?? {}) as Record<string, number>;
  const champMetrics = submodelsMap[champion];

  // Best vs worst improvement for the callout
  const maes = Object.values(submodelsMap).map((r) => r.test.mae);
  const worstMae = Math.max(...maes);
  const bestMae = Math.min(...maes);
  const improvementPct = worstMae > 0 ? ((worstMae - bestMae) / worstMae) * 100 : 0;

  return (
    <div className="space-y-8">

      {/* KPI headline strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Champion model"
          value={champion || "—"}
        />
        <KpiCard
          label="Champion test MAE"
          value={formatMAD(champMetrics?.test.mae)}
          hint={`${improvementPct.toFixed(0)}% better than worst`}
        />
        <KpiCard
          label="Interval coverage on test"
          value={formatPercent(card.conformal_coverage_test as number)}
          hint={`target ${formatPercent(card.conformal_coverage_target as number, 0)}`}
        />
        <KpiCard
          label="Friedman p-value"
          value={
            comparison.friedman && Number.isFinite(comparison.friedman.p_value)
              ? comparison.friedman.p_value.toExponential(1)
              : "—"
          }
          hint="are the submodels statistically different?"
        />
      </div>

      {/* Visual model comparison dashboard */}
      <Section
        title="Model comparison — visual"
        description={`${chartModels.length} submodels trained on the same data and split with the same Optuna budget. Champion (${champion}) highlighted in blue.`}
      >
        <ModelComparisonChart models={chartModels} />
      </Section>

      {/* Detailed numbers table */}
      <Section
        title="Detailed metrics"
        description="All numbers on the held-out test set (15%). CV MAE and GroupKFold MAE are on the training set."
      >
        <MetricTable
          columns={[
            { key: "mae", label: "Test MAE" },
            { key: "mape", label: "Test MAPE" },
            { key: "rmse", label: "Test RMSE" },
            { key: "r2", label: "R²" },
            { key: "cv", label: "CV MAE" },
            { key: "group", label: "GroupKFold MAE" },
            { key: "coverage", label: "Coverage" },
          ]}
          rows={rows}
        />
      </Section>

      {/* SHAP top features */}
      {shap.length > 0 ? (
        <Section
          title="What drives the price"
          description="Top 10 factors of the champion model (mean absolute SHAP on a sample of training data)."
        >
          <BarChartH data={shap.map((s) => ({ label: s.feature, value: s.mean_abs_shap }))} />
        </Section>
      ) : null}

      {/* Training data stats */}
      <Section title="Training data">
        <ModelCard title="Merged Moroccan dataset — 3 sources">
          <FactList
            facts={[
              { label: "Listings used", value: formatNumber(stats.rows_clean) },
              {
                label: "Train / calibration / test",
                value: `${formatNumber(stats.rows_train)} / ${formatNumber(stats.rows_calibration)} / ${formatNumber(stats.rows_test)}`,
              },
              {
                label: "Makes / models / cities",
                value: `${stats.makes} / ${stats.models} / ${stats.cities}`,
              },
              { label: "Years in data", value: `${stats.year_min} – ${stats.year_max}` },
              { label: "Median price", value: formatMAD(stats.price_median_mad) },
              { label: "Trained at", value: formatDate(card.trained_at as string) },
            ]}
          />
        </ModelCard>
      </Section>
    </div>
  );
}
