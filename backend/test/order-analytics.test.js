const assert = require('node:assert/strict');
const { test } = require('node:test');
const { analyticsRange, buildAnalyticsOverview } = require('../order-analytics');

const date = new Date('2026-11-26T21:00:00Z');
const when = (day) => `2026-11-${day}T12:00:00Z`;

test('report dates are inclusive UTC calendar dates in Ghana', () => {
  const range = analyticsRange({ period: '7' }, date);
  assert.equal(new Date(range.start).toISOString(), '2026-11-20T00:00:00.000Z');
  assert.equal(new Date(range.end).toISOString(), '2026-11-27T00:00:00.000Z');
  assert.deepEqual(analyticsRange({ period: 'custom', from: '2026-11-20', to: '2026-11-26' }), range);
  for (const filters of [
    { period: 'invalid' }, { period: 'custom', from: '2026-02-30', to: '2026-11-26' },
    { period: 'custom', from: '2026-11-26', to: '2026-11-15' }
  ]) assert.throws(() => analyticsRange(filters), { checkoutStatus: 400 });
});

test('revenue uses verified dates and excludes cancelled and refunded orders', () => {
  const items = [{ productId: 1, name: 'Rose', quantity: 2, unitPrice: '12.35', category: 'Women' }];
  const sale = { orderStatus: 'Delivered', paymentStatus: 'Paid', paymentVerifiedAt: when(26), items, totalAmount: '29.70', fulfilmentMethod: 'delivery' };
  const orders = [
    { ...sale, createdAt: when(19) },
    { ...sale, createdAt: when(21), orderStatus: 'Cancelled' },
    { ...sale, createdAt: when(22), paymentRefunded: true },
    { ...sale, createdAt: when(23), paymentStatus: 'Refunded' },
    { ...sale, createdAt: when(24), orderStatus: 'Payment Verification', paymentVerifiedAt: null, fulfilmentMethod: 'pickup' },
    { ...sale, createdAt: when(25), paymentVerifiedAt: '2026-11-27T00:00:00Z', fulfilmentMethod: 'outside_campus' }
  ];
  const products = [
    { id: 1, name: 'Rose', price: 12.35, stockQuantity: 2, collections: ['gift-sets', 'women'] },
    { id: 2, name: 'Oud', price: 14, variants: [{ price: 14, stockQuantity: 0 }] },
    { id: 3, name: 'Jasmine', price: 30, stockQuantity: null }
  ];
  const requests = [{ orderStatus: 'Awaiting Delivery Fee', requestedAt: when(25) }, { orderStatus: 'Cancelled', requestedAt: when(26) }];
  const original = structuredClone(orders);
  const report = buildAnalyticsOverview(orders, products, requests, analyticsRange({ period: '7' }, date));
  assert.deepEqual(report.totals, { orders: 5, pending: 1, completed: 3, cancelled: 1, paid: 1, revenue: 29.7, units: 2, purchaseRequests: 1 });
  assert.deepEqual(report.fulfilment, { pickup: 1, delivery: 4, other: 0 });
  assert.deepEqual(report.collectionSales, [{ id: 'gift-sets', quantity: 2, revenue: 24.7 }]);
  assert.equal(report.bestSellers[0].quantity, 2);
  assert.equal(report.trend.length, 7);
  assert.deepEqual(report.trend.at(-1), { date: '2026-11-26', orders: 0, revenue: 29.7 });
  assert.deepEqual(report.inventory.lowStock, [{ id: 1, name: 'Rose', quantity: 2 }]);
  assert.deepEqual(report.inventory.outOfStock, [{ id: 2, name: 'Oud', quantity: 0 }]);
  assert.equal(report.inventory.unknown, 1);
  assert.deepEqual(orders, original);
});
