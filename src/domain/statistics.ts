import { FORECAST_CONFIG } from '../config/constants.ts';

/** Computes Exponentially Weighted Moving Average (EWMA) daily burn rate. */
export function calculateEwmaBurnRate(
  history: readonly number[],
  alpha: number = FORECAST_CONFIG.EWMA_ALPHA
): number {
  if (history.length === 0) {
    return 0;
  }

  let ewma = Math.max(0, history[0]);
  for (let i = 1; i < history.length; i += 1) {
    const sample = Math.max(0, history[i]);
    ewma = alpha * sample + (1 - alpha) * ewma;
  }

  return Math.round(ewma * 100) / 100;
}

/** Computes sample standard deviation of daily consumption to size safety stock. */
export function calculateDemandStdDev(history: readonly number[]): number {
  if (history.length < 2) {
    return 0;
  }

  const sanitized = history.map((v) => Math.max(0, v));
  const mean = sanitized.reduce((sum, val) => sum + val, 0) / sanitized.length;
  const variance =
    sanitized.reduce((sum, val) => sum + (val - mean) ** 2, 0) / (sanitized.length - 1);

  return Math.round(Math.sqrt(variance) * 100) / 100;
}

/** Computes the median of an already-sorted ascending numeric array. */
export function calculateMedian(sortedNumbers: readonly number[]): number {
  if (sortedNumbers.length === 0) {
    return 0;
  }
  const mid = Math.floor(sortedNumbers.length / 2);
  if (sortedNumbers.length % 2 === 1) {
    return sortedNumbers[mid];
  }
  return Math.round(((sortedNumbers[mid - 1] + sortedNumbers[mid]) / 2) * 10) / 10;
}
