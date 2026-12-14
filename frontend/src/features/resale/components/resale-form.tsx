"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Form } from "@/components/ui/form";
import { NumberField, SelectField, SubmitBar } from "@/design-system";
import { useResaleOptions, type ResaleRequest } from "../api";
import { resaleFormSchema, type ResaleFormValues } from "../form-schema";

function FormCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] shadow-[var(--fs-shadow-card)]">
      <div className="border-b border-[--fs-border] px-5 py-3">
        <h3
          className="text-[12px] font-semibold uppercase tracking-wider text-[--fs-text-muted]"
        >
          {title}
        </h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/** The "Try it" form. Options come from /api/ai/resale/options. */
export function ResaleForm({
  onSubmit,
  pending,
  projection,
}: {
  onSubmit: (car: ResaleRequest) => void;
  pending: boolean;
  projection?: React.ReactNode;
}) {
  const { data: options } = useResaleOptions();
  const form = useForm<ResaleFormValues>({
    resolver: zodResolver(resaleFormSchema),
    defaultValues: {
      make: undefined,
      model: undefined,
      year: 2019,
      km: 80_000,
      fiscal_hp: 6,
      km_per_year: options?.defaults?.km_per_year as number | undefined,
    },
  });

  const make   = form.watch("make");
  const models = make ? (options?.models_by_make?.[make] ?? []) : [];

  return (
    <Form {...form}>
      <form
        onChange={(event) => {
          const target = event.target;
          if (target instanceof HTMLSelectElement && target.name === "make") {
            form.resetField("model");
          }
        }}
        onSubmit={form.handleSubmit((values) => onSubmit(values as ResaleRequest))}
        className="space-y-4"
      >
        {/* Vehicle identity */}
        <FormCard title="Vehicle identity">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              name="make"
              label="Make"
              options={options?.makes ?? []}
              placeholder="Select make"
            />
            <SelectField
              name="model"
              label="Model"
              options={models}
              placeholder={make ? "Select model" : "Choose a make first"}
            />
            <NumberField
              name="year"
              label="First registration year"
              placeholder="2019"
              min={1980}
              max={new Date().getFullYear()}
            />
            <NumberField
              name="km"
              label="Current mileage"
              suffix="km"
              placeholder="80 000"
              min={0}
            />
          </div>
        </FormCard>

        {/* Technical */}
        <FormCard title="Technical specs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SelectField name="fuel"    label="Fuel type"    options={options?.fuels    ?? []} />
            <SelectField name="gearbox" label="Transmission" options={options?.gearboxes ?? []} />
            <NumberField name="fiscal_hp" label="Fiscal power" suffix="CV" min={1} max={100} />
          </div>
        </FormCard>

        {/* Market */}
        <FormCard title="Market &amp; usage">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField name="city" label="City" options={options?.cities ?? []} />
            {!projection && <NumberField
              name="km_per_year"
              label="Annual mileage (projection)"
              suffix="km"
              description={`Default: ${options?.defaults?.km_per_year ?? 30_000} km/year — rental cars drive more`}
              placeholder={String(options?.defaults?.km_per_year ?? 30_000)}
              min={0}
            />}
          </div>
        </FormCard>

        {projection && <FormCard title="Ownership scenario">{projection}</FormCard>}
        <SubmitBar label={projection ? "Add to comparison" : "Estimate resale value"} pending={pending} />
      </form>
    </Form>
  );
}
