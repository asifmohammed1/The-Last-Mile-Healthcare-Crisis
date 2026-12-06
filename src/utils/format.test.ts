import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNumber,
  formatShortDate,
  formatTimestamp,
  getAccessConditionLabel,
  getDispatchStatusLabel,
  getRiskLabel,
  getTransactionTypeLabel,
} from './format.ts';
import {
  AccessCondition,
  DispatchStatus,
  RiskLevel,
  TransactionType,
} from '../types/inventory.ts';

describe('Formatting & Domain Label Utilities', () => {
  it('formats ISO dates and falls back safely on invalid strings', () => {
    assert.equal(formatShortDate('2026-12-05'), 'Dec 5');
    assert.equal(formatShortDate('invalid-date'), 'invalid-date');
  });

  it('formats timestamps and numbers cleanly', () => {
    assert.ok(formatTimestamp('2026-12-05T14:30:00Z').length > 4);
    assert.equal(formatTimestamp('not-a-timestamp'), 'not-a-timestamp');
    assert.equal(formatNumber(14200), '14,200');
  });

  it('maps every domain enum value to explicit human-readable text', () => {
    for (const risk of Object.values(RiskLevel)) {
      assert.ok(getRiskLabel(risk).length > 0);
    }
    for (const access of Object.values(AccessCondition)) {
      assert.ok(getAccessConditionLabel(access).length > 0);
    }
    for (const status of Object.values(DispatchStatus)) {
      assert.ok(getDispatchStatusLabel(status).length > 0);
    }
    for (const tx of Object.values(TransactionType)) {
      assert.ok(getTransactionTypeLabel(tx).length > 0);
    }
  });
});
