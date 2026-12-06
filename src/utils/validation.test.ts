import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSafeCsv,
  escapeCsvCell,
  isValidIsoDate,
  isValidPersistedState,
  MAX_STORAGE_PAYLOAD_BYTES,
  parseBoundedInteger,
  safeParsePersistedJson,
  sanitizeTextInput,
  validateNewMedicineDraft,
} from './validation.ts';
import { createSeedState } from '../data/seedData.ts';
import { MedicineCategory } from '../types/inventory.ts';

describe('Security Sanitization & Validation Utilities', () => {
  it('strips control characters and angle brackets while respecting max length', () => {
    const raw = '  <script>alert(1)</script>\u0007Amoxicillin  ';
    const clean = sanitizeTextInput(raw, 25);
    assert.equal(clean.includes('<'), false);
    assert.equal(clean.includes('>'), false);
    assert.equal(clean.includes('\u0007'), false);
    assert.ok(clean.length <= 25);
  });

  it('validates bounded integers and rejects floats, NaN, and out-of-range values', () => {
    assert.equal(parseBoundedInteger('42', 1, 100), 42);
    assert.equal(parseBoundedInteger('0', 0, 100), 0);
    assert.equal(parseBoundedInteger('-5', 0, 100), null);
    assert.equal(parseBoundedInteger('12.5', 0, 100), null);
    assert.equal(parseBoundedInteger('101', 0, 100), null);
    assert.equal(parseBoundedInteger('abc', 0, 100), null);
  });

  it('validates calendar ISO dates strictly', () => {
    assert.equal(isValidIsoDate('2026-12-05'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidIsoDate('12/05/2026'), false);
  });

  it('neutralizes CSV spreadsheet formula injection payloads', () => {
    assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
    assert.equal(escapeCsvCell('+SUM(A1:A5)'), '"\'+SUM(A1:A5)"');
    assert.equal(escapeCsvCell('-10+2'), '"\'-10+2"');
    assert.equal(escapeCsvCell('@HYPERLINK("http://evil")'), '"\'@HYPERLINK(""http://evil"")"');
    assert.equal(escapeCsvCell('Highland Valley'), '"Highland Valley"');

    const csv = buildSafeCsv(['Clinic', 'Formula'], [['Cedar Ridge', '=1+1']]);
    assert.ok(csv.includes('"\'=1+1"'));
  });

  it('safely rejects oversized JSON payloads and strips prototype-pollution keys', () => {
    const oversized = 'a'.repeat(MAX_STORAGE_PAYLOAD_BYTES + 10);
    assert.equal(safeParsePersistedJson(oversized), null);

    const poisoned = '{"version":1,"__proto__":{"polluted":true},"constructor":{"bad":1}}';
    const parsed = safeParsePersistedJson(poisoned);
    assert.ok(typeof parsed === 'object' && parsed !== null);
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'constructor'), false);
    assert.equal('polluted' in {}, false);
  });

  it('accepts valid persisted state and rejects tampered or malformed payloads', () => {
    const seed = createSeedState(new Date('2026-12-05T00:00:00Z'));
    assert.equal(isValidPersistedState(seed), true);
    assert.equal(isValidPersistedState(null), false);
    assert.equal(isValidPersistedState({ version: 999 }), false);
    assert.equal(
      isValidPersistedState({
        ...seed,
        items: [{ ...seed.items[0], currentStock: -50 }],
      }),
      false
    );
  });

  it('validates new medicine draft fields including cold-chain clinic compatibility', () => {
    const clinics = new Set(['clinic-cold', 'clinic-ambient']);
    const coldChainClinics = new Set(['clinic-cold']);

    const coldMismatch = validateNewMedicineDraft(
      {
        clinicId: 'clinic-ambient',
        name: 'Insulin Glargine',
        genericCode: 'WHO-A10AE04',
        category: MedicineCategory.CHRONIC_CARE,
        unit: 'vials',
        currentStock: '40',
        avgDailyUsage: '4',
        lotNumber: 'IG-2026',
        expiryDate: '2027-08-15',
        coldChainRequired: true,
      },
      clinics,
      coldChainClinics
    );
    assert.equal(coldMismatch.valid, false);
    assert.ok(coldMismatch.errors.coldChainRequired);

    const valid = validateNewMedicineDraft(
      {
        clinicId: 'clinic-cold',
        name: 'Insulin Glargine',
        genericCode: 'WHO-A10AE04',
        category: MedicineCategory.CHRONIC_CARE,
        unit: 'vials',
        currentStock: '40',
        avgDailyUsage: '4',
        lotNumber: 'IG-2026',
        expiryDate: '2027-08-15',
        coldChainRequired: true,
      },
      clinics,
      coldChainClinics
    );

    assert.equal(valid.valid, true);
    assert.equal(Object.keys(valid.errors).length, 0);
  });
});
