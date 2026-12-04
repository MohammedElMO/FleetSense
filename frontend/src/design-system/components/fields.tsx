"use client";

import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormField as ShadcnFormField,
  FormItem,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

/*
 * Fluid form fields — custom design, not shadcn defaults.
 * Label above, 40px control, 10px radius, blue focus ring.
 * All fields are bound to react-hook-form via useFormContext().
 */

interface FieldShellProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

function FieldShell({ label, hint, error, className, children }: FieldShellProps) {
  return (
    <div className={cn("fs-field", className)}>
      <label className="fs-field-label">{label}</label>
      {children}
      {error  ? <p className="fs-field-error">{error}</p> : null}
      {!error && hint ? <p className="fs-field-hint">{hint}</p> : null}
    </div>
  );
}

/** Searchable or plain dropdown — full-width, matches numeric input height. */
export function SelectField({
  name,
  label,
  options,
  placeholder,
  description,
  className,
}: {
  name: string;
  label: string;
  options: string[];
  placeholder?: string;
  description?: string;
  className?: string;
}) {
  const form = useFormContext();
  return (
    <ShadcnFormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={className}>
          <FieldShell label={label} hint={description} error={fieldState.error?.message}>
            <FormControl>
              <div className="fs-input-wrap">
                <select
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value || undefined)}
                  aria-invalid={!!fieldState.error}
                  className="fs-input fs-select"
                >
                  <option value="" disabled>
                    {placeholder ?? `Select ${label.toLowerCase()}`}
                  </option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </FormControl>
          </FieldShell>
        </FormItem>
      )}
    />
  );
}

/** Numeric input with an optional unit suffix (km, CV, MAD). */
export function NumberField({
  name,
  label,
  suffix,
  description,
  step,
  placeholder,
  min,
  max,
  className,
}: {
  name: string;
  label: string;
  suffix?: string;
  description?: string;
  step?: number;
  placeholder?: string;
  min?: number;
  max?: number;
  className?: string;
}) {
  const form = useFormContext();
  return (
    <ShadcnFormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className={className}>
          <FieldShell label={label} hint={description} error={fieldState.error?.message}>
            <FormControl>
              <div className="fs-input-wrap">
                <input
                  type="number"
                  step={step ?? 1}
                  min={min}
                  max={max}
                  placeholder={placeholder}
                  aria-invalid={!!fieldState.error}
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    field.onChange(v === "" ? undefined : Number(v));
                  }}
                  className={cn("fs-input", suffix && "pr-10")}
                />
                {suffix ? (
                  <span className="fs-input-suffix">{suffix}</span>
                ) : null}
              </div>
            </FormControl>
          </FieldShell>
        </FormItem>
      )}
    />
  );
}

/** Submit bar — full-width primary CTA. */
export function SubmitBar({
  label,
  pending,
  pendingLabel = "Estimating…",
  className,
}: {
  label: string;
  pending?: boolean;
  pendingLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("pt-2", className)}>
      <button
        type="submit"
        disabled={pending}
        className="fs-btn-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--fs-accent] focus-visible:ring-offset-2"
      >
        {pending ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            {pendingLabel}
          </>
        ) : (
          label
        )}
      </button>
    </div>
  );
}
