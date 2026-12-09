const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** Adds a whole number of calendar days to a UTC reference date and returns ISO YYYY-MM-DD. */
export function addDaysIso(referenceDate: Date, days: number): string {
  const safeDays = Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;
  const target = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate() + safeDays
    )
  );
  return target.toISOString().slice(0, 10);
}

/** Calculates whole days between referenceDate and an ISO YYYY-MM-DD date string. */
export function daysBetweenIso(referenceDate: Date, targetIsoDate: string): number {
  const parsed = Date.parse(`${targetIsoDate}T00:00:00Z`);
  if (Number.isNaN(parsed)) {
    return 0;
  }
  const startUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  return Math.floor((parsed - startUtc) / MS_PER_DAY);
}
