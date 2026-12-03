"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Form } from "@/components/ui/form";
import { NumberField, Section, SelectField, SubmitBar } from "@/design-system";
import { useResaleOptions, type ResaleRequest } from "../api";
import { resaleFormSchema, type ResaleFormValues } from "../form-schema";

/** The "Try it" form. Dropdowns come from /api/ai/resale/options. */
export function ResaleForm({
  onSubmit,
  pending,
}: {
  onSubmit: (car: ResaleRequest) => void;
  pending: boolean;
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

  const make = form.watch("make");
  const models = make ? (options?.models_by_make?.[make] ?? []) : [];

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => onSubmit(values as ResaleRequest))}
        className="space-y-6"
      >
        <Section title="Identity">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField name="make" label="Make" options={options?.makes ?? []} />
            <SelectField
              name="model"
              label="Model"
              options={models}
              placeholder={make ? "Select model" : "Choose a make first"}
            />
            <NumberField name="year" label="Year" description="First registration year" />
            <NumberField name="km" label="Mileage" suffix="km" />
          </div>
        </Section>
        <Section title="Technical">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SelectField name="fuel" label="Fuel" options={options?.fuels ?? []} />
            <SelectField name="gearbox" label="Gearbox" options={options?.gearboxes ?? []} />
            <NumberField name="fiscal_hp" label="Fiscal power" suffix="CV" />
          </div>
        </Section>
        <Section title="Market">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField name="city" label="City" options={options?.cities ?? []} />
            <NumberField
              name="km_per_year"
              label="Km per year"
              suffix="km"
              description={`Extra mileage per year for the projection (default ${options?.defaults?.km_per_year ?? 30000} km — rental cars drive more)`}
            />
          </div>
        </Section>
        <SubmitBar label="Estimate value" pending={pending} />
      </form>
    </Form>
  );
}
