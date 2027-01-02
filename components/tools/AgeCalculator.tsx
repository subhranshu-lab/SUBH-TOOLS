"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import {
  calculateAge,
  getAgeLimitStatus,
  getLocalDateInputValue,
  type AgeLimitStatus,
} from "@/lib/age";
import type { ExamSpec } from "@/data/exams";

const statusText: Record<AgeLimitStatus, string> = {
  "within-limit": "Within limit",
  "below-minimum": "Below minimum",
  "above-maximum": "Above maximum",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The age could not be calculated.";
}

type AgeCalculatorProps = {
  examName?: string;
  initialAgeRule?: NonNullable<ExamSpec["ageRule"]>;
  seoContent?: ReactNode;
  breadcrumbs?: ReactNode;
};

export default function AgeCalculator({
  examName,
  initialAgeRule,
  seoContent,
  breadcrumbs,
}: AgeCalculatorProps) {
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [ageAsOn, setAgeAsOn] = useState(initialAgeRule?.asOn ?? "");
  const [minimumAge, setMinimumAge] = useState(
    initialAgeRule ? String(initialAgeRule.min) : "",
  );
  const [maximumAge, setMaximumAge] = useState(
    initialAgeRule ? String(initialAgeRule.max) : "",
  );
  const [relaxationYears, setRelaxationYears] = useState("");

  useEffect(() => {
    if (initialAgeRule?.asOn) {
      return;
    }
    const timer = window.setTimeout(() => {
      setAgeAsOn(getLocalDateInputValue());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialAgeRule?.asOn]);

  const calculation = useMemo(() => {
    if (!dateOfBirth || !ageAsOn) {
      return null;
    }

    try {
      const age = calculateAge(dateOfBirth, ageAsOn);
      let status: AgeLimitStatus | null = null;
      let statusError: string | null = null;
      if (minimumAge !== "" && maximumAge !== "") {
        try {
          status = getAgeLimitStatus(
            age.years,
            Number(minimumAge),
            Number(maximumAge),
            relaxationYears === "" ? 0 : Number(relaxationYears),
          );
        } catch (error: unknown) {
          statusError = getErrorMessage(error);
        }
      }
      return { age, error: null, status, statusError };
    } catch (error: unknown) {
      return { age: null, error: getErrorMessage(error), status: null, statusError: null };
    }
  }, [ageAsOn, dateOfBirth, maximumAge, minimumAge, relaxationYears]);

  const controls = (
    <>
      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Date of birth
        </span>
        <input
          type="date"
          value={dateOfBirth}
          onChange={(event) => setDateOfBirth(event.target.value)}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        />
      </label>

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Age as on
        </span>
        <input
          type="date"
          value={ageAsOn}
          onChange={(event) => setAgeAsOn(event.target.value)}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        />
      </label>

      <div className="grid max-w-sm grid-cols-2 gap-3">
        <label>
          <span className="mb-1 block text-[13px] font-medium text-muted">
            Minimum age
          </span>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={minimumAge}
            onChange={(event) => setMinimumAge(event.target.value)}
            className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
          />
        </label>
        <label>
          <span className="mb-1 block text-[13px] font-medium text-muted">
            Maximum age
          </span>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={maximumAge}
            onChange={(event) => setMaximumAge(event.target.value)}
            className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
          />
        </label>
      </div>

      <label className="block max-w-sm">
        <span className="mb-1 block text-[13px] font-medium text-muted">
          Optional category relaxation (years)
        </span>
        <input
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          value={relaxationYears}
          onChange={(event) => setRelaxationYears(event.target.value)}
          className="w-full w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink"
        />
      </label>

      <p className="w-full min-w-0 rounded-xl border border-line bg-background px-[13px] py-[11px] text-[16px] font-medium tabular-nums text-ink text-sm text-muted">
        Relaxation depends on your category and the exam notification.
      </p>
    </>
  );

  const result = (
    <div className="min-h-40 rounded-2xl border border-line bg-surface p-4">
      {calculation?.error ? (
        <p role="alert" className="text-sm text-error">
          {calculation.error}
        </p>
      ) : calculation?.age ? (
        <>
          <h2 className="font-heading tracking-tight text-xl font-medium">Age result</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-[13px] font-medium text-muted">Years</dt>
              <dd>{calculation.age.years}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">Months</dt>
              <dd>{calculation.age.months}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">Days</dt>
              <dd>{calculation.age.days}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-muted">
                Total days
              </dt>
              <dd>{calculation.age.totalDays.toLocaleString("en-IN")}</dd>
            </div>
          </dl>

          {calculation.status && (
            <p
              role="status"
              className={`mt-5 w-fit rounded-full px-3 py-1 text-[13px] font-semibold ${
                calculation.status === "within-limit"
                  ? "bg-ok-bg text-ok"
                  : "bg-error-bg text-error"
              }`}
            >
              {statusText[calculation.status]}
            </p>
          )}
          {calculation.statusError && (
            <p role="alert" className="mt-3 text-sm text-error">
              {calculation.statusError}
            </p>
          )}
          {(!minimumAge || !maximumAge) && (
            <p className="mt-4 text-sm text-muted">
              Enter both age limits to check eligibility.
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">
          Enter your date of birth to calculate your age.
        </p>
      )}
    </div>
  );

  return (
    <ToolLayout
      title={
        examName && initialAgeRule
          ? `Age Calculator for ${examName} (${initialAgeRule.min}–${initialAgeRule.max} years as on ${initialAgeRule.asOn})`
          : "Age calculator"
      }
      intro={
        examName
          ? `Calculate your age for ${examName} using the example age rule.`
          : "Calculate your age on a cut-off date and compare it with age limits."
      }
      sectionLabel="Date tools"
      controls={controls}
      result={result}
      breadcrumbs={breadcrumbs}
      toolSlug="age-calculator"
      guide={
        <>
          <p className="text-sm text-muted">
            Age limits and category relaxation vary by exam. Check the official
            notification before applying.
          </p>
          {seoContent}
        </>
      }
    />
  );
}
