"use client";

import { useEffect, useState } from "react";
import ToolLayout from "@/components/layout/ToolLayout";
import { daysBetween, getLocalDateInputValue } from "@/lib/age";

export default function DateDifference() {
  const [firstDate, setFirstDate] = useState("");
  const [secondDate, setSecondDate] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const today = getLocalDateInputValue();
      setFirstDate(today);
      setSecondDate(today);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  let difference: number | null = null;
  let error: string | null = null;
  if (firstDate && secondDate) {
    try {
      difference = daysBetween(firstDate, secondDate);
    } catch (dateError: unknown) {
      error =
        dateError instanceof Error
          ? dateError.message
          : "Enter two valid dates.";
    }
  }

  const controls = (
    <>
      <label className="block max-w-sm">
        <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
          First date
        </span>
        <input
          type="date"
          value={firstDate}
          onChange={(event) => setFirstDate(event.target.value)}
          className="w-full border border-line border-b-2 border-b-ink bg-surface px-3 py-2 text-ink"
        />
      </label>
      <label className="block max-w-sm">
        <span className="mb-1 block font-mono text-xs uppercase tracking-wide text-muted">
          Second date
        </span>
        <input
          type="date"
          value={secondDate}
          onChange={(event) => setSecondDate(event.target.value)}
          className="w-full border border-line border-b-2 border-b-ink bg-surface px-3 py-2 text-ink"
        />
      </label>
      <p className="text-sm text-muted">
        The result counts elapsed days and does not include both dates as full
        days.
      </p>
    </>
  );

  const result = (
    <div className="min-h-40 border border-line bg-surface p-4">
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : difference !== null ? (
        <>
          <p className="font-mono text-xs uppercase tracking-wide text-muted">
            Days between dates
          </p>
          <p className="mt-2 font-heading text-4xl font-bold">
            {difference.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-sm text-muted">
            {difference === 1 ? "day" : "days"}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">Choose both dates to see the result.</p>
      )}
    </div>
  );

  return (
    <ToolLayout
      title="Date difference"
      intro="Find how many days have elapsed between two dates."
      sectionLabel="Date tools"
      controls={controls}
      result={result}
      guide={<p className="text-sm text-muted">Dates can be entered in either order.</p>}
    />
  );
}
