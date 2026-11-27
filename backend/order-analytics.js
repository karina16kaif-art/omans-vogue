const { checkoutError, cleanText, toPesewas } = require('./checkout');
const { isVerified, orderStatus } = require('./order-workflow');
const { productAvailable } = require('./catalogue');

const day = 86_400_000;
const lowStockLimit = 3;

function analyticsRange({ period = '30', from, to }, now = new Date()) {
  const today = Math.floor(now.getTime() / day) * day;
  const date = (value) => {
    const parsed = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
    if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) {
      throw checkoutError(400, 'Use valid start and end dates.');
    }
    return parsed;
  };
  if (period === 'custom') {
    const start = date(from);
    const end = date(to);
    if (end < start) throw checkoutError(400, 'The end date must be on or after the start date.');
    return { start, end: end + day };
  }
  if (period === 'all') return { start: -Infinity, end: Infinity };
  if (!['7', '30', '90'].includes(period)) throw checkoutError(400, 'Choose a valid reporting period.');
  return { start: today - (Number(period) - 1) * day, end: today + day };
}

const amount = (value) => {
  const cents = toPesewas(value);
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : 0;
};
const isRefundStatus = (value) => /^(?:refund|refunded|partially[ _-]refunded)$/i.test(cleanText(value));
const isRevenueOrder = (order) => isVerified(order) && orderStatus(order.orderStatus) !== 'Cancelled' &&
  !order.paymentRefunded && !isRefundStatus(order.paymentStatus);
const historicalCollection = (category) => {
  const label = cleanText(category).toLowerCase();
  if (/^women(?:$|['\u2019]s)/.test(label)) return 'women';
  if (/^men(?:$|['\u2019]s)/.test(label)) return 'men';
  if (/^unisex\b/.test(label)) return 'unisex';
  return 'unassigned';
};

function inventoryOverview(products) {
  const lowStock = [];
  const outOfStock = [];
  let unknown = 0;
  for (const product of products) {
    const quantity = product.variants?.length
      ? product.variants.reduce((sum, option) => sum + Number(option.stockQuantity ?? 0), 0)
      : product.stockQuantity;
    const row = { id: product.id, name: product.name, quantity: quantity ?? null };
    if (!productAvailable(product)) outOfStock.push(row);
    else if (quantity == null) unknown++;
    else if (quantity <= lowStockLimit) lowStock.push(row);
  }
  lowStock.sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name));
  outOfStock.sort((a, b) => a.name.localeCompare(b.name));
  return { lowStock, outOfStock, unknown, lowStockLimit };
}

function buildAnalyticsOverview(orders, products, requests, range) {
  const { start, end } = range;
  const includes = (time) => Number.isFinite(time) && time >= start && time < end;
  const daily = end - start <= 31 * day;
  const trend = new Map();
  const productSales = new Map();
  const collectionSales = new Map();
  const catalogue = new Map(products.map(product => [String(product.id), product]));
  const totals = { orders: 0, pending: 0, completed: 0, cancelled: 0, paid: 0, revenue: 0, units: 0, purchaseRequests: 0 };
  const fulfilment = { pickup: 0, delivery: 0, other: 0 };

  const bucket = (time) => {
    const date = new Date(time).toISOString().slice(0, daily ? 10 : 7);
    if (!trend.has(date)) trend.set(date, { date, orders: 0, revenue: 0 });
    return trend.get(date);
  };
  if (daily) for (let time = start; time < end; time += day) bucket(time);

  for (const order of orders) {
    const status = orderStatus(order.orderStatus);
    const created = Date.parse(order.createdAt);
    if (includes(created)) {
      totals.orders++;
      if (status === 'Delivered') totals.completed++;
      else if (status === 'Cancelled') totals.cancelled++;
      else totals.pending++;
      const method = order.fulfilmentMethod;
      fulfilment[method === 'pickup' ? 'pickup' : ['delivery', 'outside_campus'].includes(method) ? 'delivery' : 'other']++;
      bucket(created).orders++;
    }

    const verified = Date.parse(order.paymentVerifiedAt);
    if (!includes(verified) || !isRevenueOrder(order)) continue;
    const revenue = amount(order.totalAmount);
    totals.paid++;
    totals.revenue += revenue;
    bucket(verified).revenue += revenue;

    for (const item of order.items || []) {
      const quantity = Number(item.quantity);
      if (!Number.isSafeInteger(quantity) || quantity <= 0) continue;
      const sales = quantity * amount(item.unitPrice ?? item.price);
      const id = item.productId ?? item.id;
      const name = cleanText(item.name) || 'Unknown product';
      const key = id == null ? `name:${name}` : `id:${id}`;
      const product = catalogue.get(String(id));
      const collection = cleanText(item.collectionId) || product?.collections?.[0] || historicalCollection(item.category || product?.category);
      const productTotal = productSales.get(key) || { key, name, quantity: 0, revenue: 0 };
      const collectionTotal = collectionSales.get(collection) || { id: collection, quantity: 0, revenue: 0 };
      for (const total of [productTotal, collectionTotal]) {
        total.quantity += quantity;
        total.revenue += sales;
      }
      productSales.set(key, productTotal);
      collectionSales.set(collection, collectionTotal);
      totals.units += quantity;
    }
  }
  // Converted requests are removed by getMerchantOrders before they reach this report.
  totals.purchaseRequests = requests.filter(request => orderStatus(request.orderStatus) !== 'Cancelled' &&
    includes(Date.parse(request.requestedAt || request.createdAt))).length;
  const cedis = (entries) => entries.map(entry => ({ ...entry, revenue: entry.revenue / 100 }));
  const performance = cedis([...productSales.values()].sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name)));
  return {
    totals: { ...totals, revenue: totals.revenue / 100 }, fulfilment,
    trend: cedis([...trend.values()].sort((a, b) => a.date.localeCompare(b.date))),
    bestSellers: performance.slice(0, 5), productSales: performance,
    collectionSales: cedis([...collectionSales.values()].sort((a, b) => b.revenue - a.revenue)),
    inventory: inventoryOverview(products)
  };
}

module.exports = { analyticsRange, buildAnalyticsOverview, isRefundStatus, isRevenueOrder };
