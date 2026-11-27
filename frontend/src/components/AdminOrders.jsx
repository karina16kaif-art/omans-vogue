import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { currency } from '../lib/catalogue';
import RiderFeeApproval from './DeliveryQuotes';

const ORDER_STATUSES = [
  'Pending Merchant Review', 'Awaiting Delivery Fee', 'Awaiting Payment', 'Payment Verification',
  'Confirmed', 'Processing', 'Ready for Pickup', 'Out for Delivery', 'Delivered', 'Cancelled'
];
const PAYMENT_STATUSES = ['All', 'Pending', 'Paid', 'Failed', 'Cancelled'];

export default function AdminOrders({ token }) {
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [savingOrders, setSavingOrders] = useState({});
  const ordersRequest = useRef(null);
  const [filters, setFilters] = useState({
    period: 'all',
    paymentStatus: 'All',
    orderStatus: 'All'
  });

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    ordersRequest.current?.abort();
    const request = new AbortController();
    ordersRequest.current = request;
    setOrdersLoading(true);
    setOrdersError('');
    const params = new URLSearchParams();
    if (filters.period !== 'all') params.set('period', filters.period);
    if (filters.paymentStatus !== 'All') params.set('paymentStatus', filters.paymentStatus);
    if (filters.orderStatus !== 'All') params.set('orderStatus', filters.orderStatus);
    params.set('includePurchases', 'true');

    const options = { headers: authHeaders, signal: request.signal };
    try {
      const { data } = await api.get('/api/orders', { ...options, params });
      if (request.signal.aborted) return;
      setOrders(data);
    } catch {
      if (!request.signal.aborted) {
        setOrders([]);
        setOrdersError('Orders could not be loaded. Use Refresh to try again.');
      }
    } finally {
      if (!request.signal.aborted) setOrdersLoading(false);
    }
  }, [authHeaders, filters, token]);

  useEffect(() => {
    fetchOrders();
    return () => ordersRequest.current?.abort();
  }, [fetchOrders]);

  const updateOrder = async (orderId, route, payload) => {
    setSavingOrders(previous => ({ ...previous, [orderId]: true }));
    setOrdersError('');
    try {
      const collection = orders.find(order => order.id === orderId)?.isPurchaseRequest ? '/api/admin/delivery-quotes' : '/api/orders';
      await api.patch(`${collection}/${encodeURIComponent(orderId)}/${route}`, payload, { headers: authHeaders });
      await fetchOrders();
    } catch (error) {
      setOrdersError(error.response?.data?.error || 'The order update failed. Try again.');
    } finally {
      setSavingOrders(previous => ({ ...previous, [orderId]: false }));
    }
  };

  const verifyPayment = (order) => {
    if (window.confirm(`Have you confirmed receipt of ${currency(order.totalAmount)} for order ${order.orderNumber || order.id}?`)) {
      updateOrder(order.id, 'payment', { paymentStatus: 'Paid' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 md:px-12">
      <h2 className="font-serif text-2xl font-extrabold uppercase tracking-widest text-white sm:text-4xl">Orders</h2>
      {ordersError && <p role="alert" className="glass-panel p-4 text-sm text-luxury-rosegold">{ordersError}</p>}
      <div className="glass-panel p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            aria-label="Order date"
            value={filters.period}
            onChange={(e) => setFilters(prev => ({ ...prev, period: e.target.value }))}
            className="px-4 py-2.5 bg-luxury-black border border-luxury-rosegold/10 text-white text-xs focus:border-luxury-rosegold focus:outline-none transition-all rounded-none"
          >
            <option value="all">All Orders</option>
            <option value="today">Today</option>
            <option value="month">This Month</option>
          </select>
          <select
            aria-label="Payment status filter"
            value={filters.paymentStatus}
            onChange={(e) => setFilters(prev => ({ ...prev, paymentStatus: e.target.value }))}
            className="px-4 py-2.5 bg-luxury-black border border-luxury-rosegold/10 text-white text-xs focus:border-luxury-rosegold focus:outline-none transition-all rounded-none"
          >
            {PAYMENT_STATUSES.map(status => <option key={status} value={status}>{status} Payment</option>)}
          </select>
          <select
            aria-label="Order status filter"
            value={filters.orderStatus}
            onChange={(e) => setFilters(prev => ({ ...prev, orderStatus: e.target.value }))}
            className="px-4 py-2.5 bg-luxury-black border border-luxury-rosegold/10 text-white text-xs focus:border-luxury-rosegold focus:outline-none transition-all rounded-none"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
          <button
            onClick={fetchOrders}
            className="px-4 py-2.5 bg-transparent border border-luxury-rosegold/20 text-luxury-champagne hover:text-white hover:border-luxury-rosegold/50 text-xs uppercase tracking-widest font-bold transition-all"
          >
            Refresh
          </button>
        </div>

        {ordersLoading ? (
          <div role="status" className="py-16 text-center text-[10px] uppercase tracking-[0.4em] text-luxury-rosegold">
            Loading Orders
          </div>
        ) : (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="py-16 text-center text-xs uppercase tracking-widest text-luxury-champagne/50">
                No orders found for this filter.
              </div>
            ) : orders.map((order) => {
              const paymentVerified = order.paymentStatus === 'Paid' && order.paymentVerifiedAt;
              const status = order.orderStatus;
              const allowed = order.allowedStatuses || [status];
              const feesPending = order.deliveryFee == null && order.isPurchaseRequest;
              return (
                <div key={order.id} className="border border-luxury-rosegold/10 bg-luxury-black/40 p-4 sm:p-5">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                    <div className="min-w-0 space-y-2 break-words">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-serif text-white text-base tracking-widest font-black">{order.orderNumber || order.id}</span>
                        {order.isPurchaseRequest && <span className="text-xs text-luxury-gold">Purchase request</span>}
                        <span className="px-2 py-1 border border-luxury-rosegold/20 text-[9px] uppercase tracking-widest text-luxury-rosegold">
                          {paymentVerified ? 'Payment verified' : order.paymentStatus === 'Paid' ? 'Payment needs review' : `Payment ${(order.paymentStatus || 'Pending').toLowerCase()}`}
                        </span>
                        <span className="px-2 py-1 border border-white/10 text-[9px] uppercase tracking-widest text-luxury-champagne/60">
                          {status}
                        </span>
                      </div>
                      <p className="text-sm text-luxury-champagne">{order.customerName} · {order.customerPhone}</p>
                      {order.customerEmail && <p className="text-xs text-luxury-champagne break-all">{order.customerEmail}</p>}
                      {order.deliveryPhone && order.deliveryPhone !== order.customerPhone && (
                        <p className="text-sm text-luxury-champagne">Delivery phone {order.deliveryPhone}</p>
                      )}
                      <p className="text-sm text-luxury-champagne/75 break-words">
                        {order.fulfilmentMethod === 'pickup'
                          ? `Pickup${order.pickupLocation ? ` at ${order.pickupLocation}` : ''}`
                          : [order.fulfilmentMethod === 'outside_campus' ? 'Outside-campus delivery' : 'Delivery', order.area, order.address || order.deliveryAddress, order.landmark && `Landmark: ${order.landmark}`].filter(Boolean).join(' · ')}
                      </p>
                      <p className="text-sm text-luxury-champagne/75">Product subtotal {currency(order.subtotal)}</p>
                      <p className="text-sm text-luxury-champagne/75">Delivery fee {feesPending ? 'Awaiting Merchant Approval' : currency(order.deliveryFee)}</p>
                      {order.momoPhone && <p className="text-sm text-luxury-champagne">MoMo phone {order.momoPhone}</p>}
                      {order.paymentReference && <p className="text-sm text-luxury-champagne break-all">Reference {order.paymentReference}</p>}
                      <p className="text-xs text-luxury-champagne/60">
                        {new Date(order.requestedAt || order.createdAt).toLocaleString('en-GH', { timeZone: 'Africa/Accra' })} · {order.paymentMethod}
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 lg:max-w-[18rem] lg:shrink-0">
                      {order.totalAmount != null && <span className="font-serif text-luxury-gold font-black text-lg">Total {currency(order.totalAmount)}</span>}
                      <label className="flex flex-col gap-1 text-sm text-luxury-champagne">
                        Order status
                        <select
                          value={status}
                          onChange={(event) => updateOrder(order.id, 'status', { orderStatus: event.target.value })}
                          disabled={savingOrders[order.id] || allowed.length === 1}
                          className="px-3 py-2 bg-luxury-black border border-luxury-rosegold/25 text-white text-sm focus:border-luxury-rosegold focus:outline-none rounded-none"
                        >
                          {ORDER_STATUSES.map(option => <option key={option} value={option} disabled={!allowed.includes(option)}>{option}</option>)}
                        </select>
                      </label>
                      {order.canVerifyPayment && (
                        <button
                          type="button"
                          onClick={() => verifyPayment(order)}
                          disabled={savingOrders[order.id]}
                          className="px-3 py-2 border border-luxury-gold/45 hover:border-luxury-gold text-luxury-gold text-sm font-semibold disabled:opacity-50"
                        >
                          Verify payment
                        </button>
                      )}
                      {feesPending && status !== 'Cancelled' && (
                        <RiderFeeApproval order={order} busy={savingOrders[order.id]}
                          onConfirm={deliveryFee => updateOrder(order.id, 'approval', { deliveryFee })} />
                      )}
                      {order.customerWhatsappUrl && (
                        <a href={order.customerWhatsappUrl} target="_blank" rel="noopener noreferrer"
                          className="px-3 py-2 border border-luxury-gold/45 text-center text-sm text-luxury-gold">
                          {order.checkoutUrl ? 'Open WhatsApp to share checkout link' : 'Contact customer via WhatsApp'}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
                    {order.items.map((item, index) => (
                      <div key={`${order.id}-${item.name}-${index}`} className="flex justify-between gap-3 border border-white/5 p-3">
                        <div>
                          <span className="text-xs text-white font-serif tracking-wider">{item.name}</span>
                          <span className="block text-[9px] uppercase tracking-widest text-luxury-rosegold">{item.variantLabel || (item.sizeMl ? `${item.sizeMl} ml` : item.category)}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-xs text-luxury-champagne">x{item.quantity}</span>
                          <span className="block text-[10px] text-luxury-gold">{currency(item.unitPrice ?? item.price)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <details className="mt-4 text-sm text-luxury-champagne/80">
                    <summary className="cursor-pointer text-luxury-gold">Order history</summary>
                    {order.history?.length ? <ul className="mt-2 space-y-1">
                      {order.history.map((event, index) => <li key={index}>
                        {new Date(event.at).toLocaleString('en-GH', { timeZone: 'Africa/Accra' })} · {event.actor === 'merchant' ? 'Merchant' : 'Customer'} ·
                        {event.kind === 'delivery fee' ? ` Rider fee approved at ${currency(event.to)}`
                          : ` ${event.from ? `${event.from} → ` : ''}${event.to}`}
                      </li>)}
                    </ul> : <p className="mt-2">No recorded status changes.</p>}
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
