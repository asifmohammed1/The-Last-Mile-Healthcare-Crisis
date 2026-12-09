import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateDemandStdDev,
  calculateEwmaBurnRate,
  calculateMedian,
} from './statistics.ts';
import { addDaysIso, daysBetweenIso } from '../utils/date.ts';

describe('Demand Statistics & UTC Calendar Utilities', () => {
  it('handles empty and single-element series safely', () => {
    assert.equal(calculateEwmaBurnRate([]), 0);
    assert.equal(calculateDemandStdDev([]), 0);
    assert.equal(calculateDemandStdDev([15]), 0);
    assert.equal(calculateMedian([]), 0);
    assert.equal(calculateMedian([12]), 12);
  });

  it('calculates median accurately for odd and even sorted arrays', () => {
    assert.equal(calculateMedian([2, 5, 9]), 5);
    assert.equal(calculateMedian([2, 5, 7, 10]), 6);
  });

  it('sanitizes negative noise in EWMA and standard deviation inputs', () => {
    assert.equal(calculateEwmaBurnRate([-5, -2, 0]), 0);
    assert.equal(calculateDemandStdDev([-4, 0, -1]), 0);
  });

  it('performs deterministic UTC date addition and day-difference math', () => {
    const ref = new Date('2026-02-27T12:00:00Z');
    assert.equal(addDaysIso(ref, 3), '2026-03-02');
    assert.equal(addDaysIso(ref, Number.NaN), '2026-02-27');
    assert.equal(daysBetweenIso(ref, '2026-03-02'), 3);
    assert.equal(daysBetweenIso(ref, 'invalid-date'), 0);
  });
});
