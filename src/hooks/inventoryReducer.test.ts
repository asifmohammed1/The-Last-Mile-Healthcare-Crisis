import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData.ts';
import { inventoryReducer } from './inventoryReducer.ts';
import { DispatchStatus, MedicineCategory, TransactionType } from '../types/inventory.ts';

const REF_DATE = new Date('2026-12-05T12:00:00Z');
const TS = REF_DATE.toISOString();

describe('Inventory State Reducer', () => {
  it('dispenses stock, clamps to zero, updates latest burn slot, and writes audit log', () => {
    const initial = createSeedState(REF_DATE);
    const target = initial.items.find((i) => i.id === 'inv-03');
    assert.ok(target);
    const prevLastDay = target.dailyDispenseHistory[target.dailyDispenseHistory.length - 1];

    const next = inventoryReducer(initial, {
      type: 'DISPENSE_STOCK',
      itemId: 'inv-03',
      quantity: 25,
      notes: 'Emergency delivery ward usage',
      timestamp: TS,
    });

    const updated = next.items.find((i) => i.id === 'inv-03');
    assert.ok(updated);
    assert.equal(updated.currentStock, 0);
    assert.equal(
      updated.dailyDispenseHistory[updated.dailyDispenseHistory.length - 1],
      prevLastDay + 18
    );
    assert.equal(next.auditLog[0].type, TransactionType.DISPENSE);
    assert.equal(next.auditLog[0].quantityDelta, -18);
  });

  it('restocks medicine and increments audit log', () => {
    const initial = createSeedState(REF_DATE);
    const initialItem = initial.items.find((i) => i.id === 'inv-05');
    assert.ok(initialItem);

    const next = inventoryReducer(initial, {
      type: 'RESTOCK_STOCK',
      itemId: 'inv-05',
      quantity: 120,
      notes: 'Emergency van restock',
      timestamp: TS,
    });

    const updated = next.items.find((i) => i.id === 'inv-05');
    assert.ok(updated);
    assert.equal(updated.currentStock, initialItem.currentStock + 120);
    assert.equal(next.auditLog[0].type, TransactionType.RESTOCK);
    assert.equal(next.auditLog[0].quantityDelta, 120);
  });

  it('creates dispatch and atomically replenishes clinic stock when marked delivered', () => {
    const initial = createSeedState(REF_DATE);
    const initialItem = initial.items.find((i) => i.id === 'inv-02');
    assert.ok(initialItem);
    const prevStock = initialItem.currentStock;

    const afterCreate = inventoryReducer(initial, {
      type: 'CREATE_DISPATCH',
      itemId: 'inv-02',
      quantity: 150,
      notes: 'Cold-chain insulin box',
      timestamp: TS,
      referenceDate: REF_DATE,
    });

    const newOrder = afterCreate.orders[0];
    assert.equal(newOrder.status, DispatchStatus.REQUESTED);
    assert.equal(newOrder.quantity, 150);

    const afterTransit = inventoryReducer(afterCreate, {
      type: 'ADVANCE_DISPATCH_STATUS',
      orderId: newOrder.id,
      nextStatus: DispatchStatus.IN_TRANSIT,
      timestamp: TS,
    });
    assert.equal(afterTransit.orders[0].status, DispatchStatus.IN_TRANSIT);
    assert.equal(afterTransit.items.find((i) => i.id === 'inv-02')?.currentStock, prevStock);

    const afterDelivery = inventoryReducer(afterTransit, {
      type: 'ADVANCE_DISPATCH_STATUS',
      orderId: newOrder.id,
      nextStatus: DispatchStatus.DELIVERED,
      timestamp: TS,
    });
    assert.equal(afterDelivery.orders[0].status, DispatchStatus.DELIVERED);
    assert.equal(afterDelivery.items.find((i) => i.id === 'inv-02')?.currentStock, prevStock + 150);
    assert.equal(afterDelivery.auditLog[0].type, TransactionType.DISPATCH_DELIVERED);
  });

  it('adds a new essential medicine SKU with sanitized inputs', () => {
    const initial = createSeedState(REF_DATE);
    const next = inventoryReducer(initial, {
      type: 'ADD_MEDICINE_ITEM',
      clinicId: 'clinic-cedar',
      name: '<b>Azithromycin 500mg</b>',
      genericCode: 'WHO-J01FA10',
      category: MedicineCategory.ANTIBIOTIC,
      unit: 'packs',
      currentStock: 90,
      avgDailyUsage: 6,
      lotNumber: 'AZ-991',
      expiryDate: '2027-05-01',
      coldChainRequired: false,
      timestamp: TS,
    });

    assert.equal(next.items.length, initial.items.length + 1);
    assert.equal(next.items[0].name, 'bAzithromycin 500mg/b');
    assert.equal(next.items[0].dailyDispenseHistory.length, 14);
    assert.equal(next.auditLog[0].type, TransactionType.ITEM_ADDED);
  });
});
