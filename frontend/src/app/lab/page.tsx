import {
  ArrowRight,
  Banknote,
  BrainCircuit,
  Database,
  Shuffle,
  Target,
  TrendingDown,
} from "lucide-react";
import Link from "next/link";
import {
  type FeatureKind,
  type LabFeature,
  featureGroups,
  labFeatures,
} from "@/lab/registry";

/* ── Kind icon map ── */
const KIND_ICON: Record<FeatureKind, React.ReactNode> = {
  ml:           <BrainCircuit  className="h-5 w-5" />,
  stats:        <TrendingDown  className="h-5 w-5" />,
  finance:      <Banknote      className="h-5 w-5" />,
  simulation:   <Shuffle       className="h-5 w-5" />,
  optimization: <Target        className="h-5 w-5" />,
  bigdata:      <Database      className="h-5 w-5" />,
};

const KIND_ICON_SM: Record<FeatureKind, React.ReactNode> = {
  ml:           <BrainCircuit  className="h-4 w-4" />,
  stats:        <TrendingDown  className="h-4 w-4" />,
  finance:      <Banknote      className="h-4 w-4" />,
  simulation:   <Shuffle       className="h-4 w-4" />,
  optimization: <Target        className="h-4 w-4" />,
  bigdata:      <Database      className="h-4 w-4" />,
};

const KIND_ICON_COLOR: Record<FeatureKind, string> = {
  ml:           "bg-[--fs-accent-soft] text-[--fs-accent]",
  stats:        "bg-[--fs-surface-subtle] text-[--fs-text-secondary]",
  finance:      "bg-[--fs-warning-soft] text-[--fs-warning]",
  simulation:   "bg-[--fs-info-soft] text-[--fs-info]",
  optimization: "bg-[--fs-success-soft] text-[--fs-success]",
  bigdata:      "bg-[--fs-surface-subtle] text-[--fs-text-muted]",
};

/* ── Live feature callout card ── */
function LiveFeatureCard({ feature }: { feature: LabFeature }) {
  return (
    <Link
      href={feature.route}
      className="group relative flex flex-col gap-5 overflow-hidden rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] p-6 shadow-[var(--fs-shadow-card)] transition-shadow hover:shadow-md sm:flex-row sm:items-start"
    >
      {/* Top accent stripe */}
      <div
        className="absolute left-0 top-0 h-0.5 w-full"
        style={{
          background: "linear-gradient(90deg, var(--fs-chart-blue) 0%, var(--fs-chart-teal) 100%)",
        }}
      />

      {/* Icon */}
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${KIND_ICON_COLOR[feature.kind]}`}
      >
        {KIND_ICON[feature.kind]}
      </div>

      {/* Text body */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[--fs-success-soft] px-2.5 py-0.5 text-[11px] font-semibold text-[--fs-success]">
            <span className="h-1.5 w-1.5 rounded-full bg-[--fs-success]" />
            Live
          </span>
          <span className="rounded-full border border-[--fs-border] bg-[--fs-surface-subtle] px-2.5 py-0.5 text-[11px] font-medium text-[--fs-text-muted]">
            Machine learning
          </span>
          <span className="rounded-full border border-[--fs-border] bg-[--fs-surface-subtle] px-2.5 py-0.5 text-[11px] font-medium text-[--fs-text-muted]">
            On-demand
          </span>
        </div>

        <h2
          className="text-[20px] font-bold text-[--fs-text] group-hover:text-[--fs-accent-strong] transition-colors leading-snug"
          style={{ fontFamily: "var(--fs-font-heading)" }}
        >
          {feature.name}
        </h2>
        <p className="mt-1 text-[14px] text-[--fs-text-muted] leading-relaxed">
          {feature.description}
        </p>

        {/* Model meta strip */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[--fs-text-muted]">
          <span>LightGBM champion</span>
          <span className="hidden sm:block text-[--fs-border]">·</span>
          <span>87,542 training records</span>
          <span className="hidden sm:block text-[--fs-border]">·</span>
          <span>MAE 25,815 MAD</span>
          <span className="hidden sm:block text-[--fs-border]">·</span>
          <span>R² 0.612</span>
        </div>
      </div>

      {/* CTA */}
      <div className="shrink-0 flex items-center sm:items-start pt-0 sm:pt-1">
        <span className="inline-flex items-center gap-2 rounded-[var(--fs-radius-control)] bg-[--fs-primary] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors group-hover:bg-[--fs-primary-hover]">
          Open
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

/* ── Planned feature card (compact) ── */
function PlannedCard({ feature }: { feature: LabFeature }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[--fs-border] bg-[--fs-surface] p-4 opacity-70">
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${KIND_ICON_COLOR[feature.kind]}`}
      >
        {KIND_ICON_SM[feature.kind]}
      </div>
      <div className="min-w-0">
        <p
          className="text-[13px] font-semibold text-[--fs-text] leading-snug"
          style={{ fontFamily: "var(--fs-font-heading)" }}
        >
          {feature.name}
        </p>
        <p className="mt-0.5 text-[12px] text-[--fs-text-muted] leading-relaxed">
          {feature.description}
        </p>
      </div>
    </div>
  );
}

/* ── Planned group column ── */
function PlannedGroupColumn({
  groupId,
  label,
  accent,
}: {
  groupId: string;
  label: string;
  accent: string;
}) {
  const features = labFeatures.filter(
    (f) => f.group === groupId && f.status === "planned"
  );
  if (features.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: `var(${accent})` }}
        />
        <h3 className="text-[12px] font-bold uppercase tracking-widest text-[--fs-text-muted]">
          {label}
        </h3>
      </div>
      <div className="space-y-2">
        {features.map((f) => (
          <PlannedCard key={f.id} feature={f} />
        ))}
      </div>
    </div>
  );
}

/* ── Page ── */
export default function LabPage() {
  const liveFeatures    = labFeatures.filter((f) => f.status === "ready");
  const plannedFeatures = labFeatures.filter((f) => f.status === "planned");
  const aiGroups        = featureGroups.filter((g) => g.id !== "platform");
  const platformGroup   = featureGroups.find((g) => g.id === "platform")!;

  return (
    <div className="max-w-[920px] space-y-10">

      {/* ── Page header ── */}
      <div className="space-y-5">
        <div>
          <h1
            className="text-[32px] font-bold tracking-tight text-[--fs-text] leading-tight"
            style={{ fontFamily: "var(--fs-font-heading)" }}
          >
            AI Intelligence
          </h1>
          <p className="mt-1.5 text-[15px] text-[--fs-text-muted] leading-relaxed">
            Nine AI features that answer one question: which vehicles should a Moroccan
            car-rental agency buy, within a budget, to maximize profit?
          </p>
        </div>

        {/* Stat strip */}
        <div className="flex flex-wrap gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[--fs-success]/30 bg-[--fs-success-soft] px-4 py-2.5">
            <span className="h-2 w-2 rounded-full bg-[--fs-success]" />
            <span className="text-[13px] font-semibold text-[--fs-success]">
              {liveFeatures.length} live
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[--fs-border] bg-[--fs-surface] px-4 py-2.5">
            <span className="text-[13px] font-medium text-[--fs-text-muted]">
              {plannedFeatures.length} in development
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[--fs-accent-soft] bg-[--fs-accent-soft] px-4 py-2.5">
            <span className="text-[13px] font-semibold text-[--fs-accent-strong]">
              {labFeatures.length} AI features total
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[--fs-border] bg-[--fs-surface] px-4 py-2.5">
            <span className="text-[13px] font-medium text-[--fs-text-muted]">
              87,542 training records
            </span>
          </div>
        </div>
      </div>

      {/* ── Core question ── */}
      <div className="rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] px-6 py-5 shadow-[var(--fs-shadow-card)]">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[--fs-text-muted]">
          Decision pipeline
        </p>
        <p
          className="mt-2 text-[18px] font-bold text-[--fs-text] leading-snug"
          style={{ fontFamily: "var(--fs-font-heading)" }}
        >
          Which vehicles should we buy, within a budget, to maximize expected profit?
        </p>
        <div className="mt-4 flex items-center gap-2 flex-wrap">
          {[
            { label: "Valuation",  color: "var(--fs-chart-blue)" },
            { label: "Pricing",    color: "var(--fs-chart-teal)" },
            { label: "Decisions",  color: "var(--fs-chart-yellow)" },
          ].map((step, i, arr) => (
            <span key={step.label} className="flex items-center gap-2">
              <span
                className="rounded-full px-3.5 py-1 text-[12px] font-semibold text-white"
                style={{ background: step.color }}
              >
                {step.label}
              </span>
              {i < arr.length - 1 && (
                <span className="text-[--fs-text-muted] text-[12px]">→</span>
              )}
            </span>
          ))}
          <span className="text-[--fs-text-muted] text-[12px]">→</span>
          <span className="rounded-full bg-[--fs-primary] px-3.5 py-1 text-[12px] font-bold text-white">
            Maximum profit
          </span>
        </div>
      </div>

      {/* ── Live features ── */}
      {liveFeatures.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[--fs-success]" />
            <h2 className="text-[12px] font-bold uppercase tracking-widest text-[--fs-text-muted]">
              Live now
            </h2>
          </div>
          <div className="space-y-3">
            {liveFeatures.map((f) => (
              <LiveFeatureCard key={f.id} feature={f} />
            ))}
          </div>
        </div>
      )}

      {/* ── In development ── */}
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <h2 className="text-[12px] font-bold uppercase tracking-widest text-[--fs-text-muted]">
            In development
          </h2>
          <span className="rounded-full border border-[--fs-border] bg-[--fs-surface] px-2 py-0.5 text-[11px] font-medium text-[--fs-text-muted]">
            {plannedFeatures.length}
          </span>
        </div>

        {/* AI feature group columns */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {aiGroups.map((group) => (
            <PlannedGroupColumn
              key={group.id}
              groupId={group.id}
              label={group.label}
              accent={group.accent}
            />
          ))}
        </div>

        {/* Platform */}
        <div className="mt-2">
          <PlannedGroupColumn
            groupId={platformGroup.id}
            label={platformGroup.label}
            accent={platformGroup.accent}
          />
        </div>
      </div>

    </div>
  );
}
