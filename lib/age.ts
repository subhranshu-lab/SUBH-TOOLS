export type AgeBreakdown = {
  years: number;
  months: number;
  days: number;
  totalDays: number;
};

type DateParts = {
  year: number;
  month: number;
  day: number;
};

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function parseDate(value: string): DateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error("Enter a valid date.");
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month)
  ) {
    throw new Error("Enter a valid date.");
  }
  return { year, month, day };
}

function dateTimestamp({ year, month, day }: DateParts): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

function addMonths(date: DateParts, months: number): DateParts {
  const monthIndex = date.year * 12 + date.month - 1 + months;
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return {
    year,
    month,
    day: Math.min(date.day, daysInMonth(year, month)),
  };
}

export function calculateAge(
  dateOfBirth: string,
  ageAsOn: string,
): AgeBreakdown {
  const birth = parseDate(dateOfBirth);
  const cutoff = parseDate(ageAsOn);
  const birthTime = dateTimestamp(birth);
  const cutoffTime = dateTimestamp(cutoff);
  if (cutoffTime < birthTime) {
    throw new Error("The age as on date cannot be before the date of birth.");
  }

  const totalDays = Math.floor((cutoffTime - birthTime) / 86_400_000);
  let totalMonths =
    (cutoff.year - birth.year) * 12 + cutoff.month - birth.month;
  if (dateTimestamp(addMonths(birth, totalMonths)) > cutoffTime) {
    totalMonths -= 1;
  }

  const monthAnchor = addMonths(birth, totalMonths);
  const days = Math.floor(
    (cutoffTime - dateTimestamp(monthAnchor)) / 86_400_000,
  );
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
    totalDays,
  };
}

export type AgeLimitStatus = "within-limit" | "below-minimum" | "above-maximum";

export function getAgeLimitStatus(
  ageYears: number,
  minimumAge: number,
  maximumAge: number,
  relaxationYears = 0,
): AgeLimitStatus {
  if (
    !Number.isInteger(ageYears) ||
    !Number.isInteger(minimumAge) ||
    !Number.isInteger(maximumAge) ||
    !Number.isInteger(relaxationYears) ||
    minimumAge < 0 ||
    maximumAge < minimumAge ||
    relaxationYears < 0
  ) {
    throw new Error("Enter valid whole-year age limits.");
  }
  if (ageYears < minimumAge) {
    return "below-minimum";
  }
  if (ageYears > maximumAge + relaxationYears) {
    return "above-maximum";
  }
  return "within-limit";
}

export function daysBetween(firstDate: string, secondDate: string): number {
  const firstTime = dateTimestamp(parseDate(firstDate));
  const secondTime = dateTimestamp(parseDate(secondDate));
  return Math.abs(secondTime - firstTime) / 86_400_000;
}

export function getLocalDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
