import React, { useEffect, useState } from 'react';
import { CalendarDays, ShoppingBag, PackageCheck, CircleX, Banknote, Package, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { collectionDefinitions, currency } from '../lib/catalogue';

const inputClass = 'min-h-11 w-full rounded-sm border border-luxury-gold/30 bg-luxury-black px-3 py-2 text-sm text-white';
const panelClass = 'glass-panel min-w-0 space-y-4 rounded-sm p-4 sm:p-6';
const dates = new Intl.DateTimeFormat('en-GH', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const months = new Intl.DateTimeFormat('en-GH', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const trendLabel = (date) => date.length === 7 ? months.format(new Date(`${date}-01`)) : dates.format(new Date(date));

function Trend({ entries, field, title, format, color }) {
  const peak = entries.reduce((max, row) => Math.max(max, row[field]), 0);
  return <section className={panelClass}>
    <h3 className="font-serif text-lg font-bold text-white">{title}</h3>
    {peak === 0 ? <p className="text-sm text-luxury-champagne/70">No activity in this date range.</p> : <>
      <div className="overflow-x-auto pb-2" tabIndex={0} aria-label={title}>
        <div aria-hidden="true" className="flex h-40 items-stretch gap-1 border-b border-luxury-gold/25">
          {entries.map(row => <div key={row.date} className="flex min-w-9 flex-1 flex-col justify-end text-center" title={`${trendLabel(row.date)} · ${format(row[field])}`}>
            <div className={`mx-auto w-3/5 rounded-t-sm ${color}`} style={{ height: `${100 * row[field] / peak}%` }} />
          </div>)}
        </div>
        <div aria-hidden="true" className="flex gap-1 pt-1 text-center text-[10px] text-luxury-champagne/70">
          {entries.map((row, index) => <span key={row.date} className="min-w-9 flex-1 whitespace-nowrap">
            {index === entries.length - 1 || index % Math.max(1, Math.ceil(entries.length / 8)) === 0 ? trendLabel(row.date) : ''}
          </span>)}
        </div>
      </div>
      <details className="text-sm text-luxury-champagne">
        <summary className="cursor-pointer text-luxury-gold">View chart values</summary>
        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
          {entries.map(row => <li key={row.date} className="flex justify-between gap-2"><span>{row.date}</span><span>{format(row[field])}</span></li>)}
        </ul>
      </details>
    </>}
  </section>;
}

function Breakdown({ title, rows, empty, description }) {
  const peak = rows.reduce((max, row) => Math.max(max, row.value), 0);
  return <section className={panelClass}>
    <h3 className="font-serif text-lg font-bold text-white">{title}</h3>
    {description && <p className="text-sm text-luxury-champagne/70">{description}</p>}
    {peak === 0 ? <p className="text-sm text-luxury-champagne/70">{empty}</p> :
      <ul className="max-h-80 space-y-3 overflow-y-auto">
        {rows.map(row => <li key={row.key}>
          <div className="flex justify-between gap-3 text-sm text-luxury-champagne">
            <span className="min-w-0 break-words">{row.label}</span><span className="shrink-0 font-semibold">{row.display ?? row.value}</span>
          </div>
          <div aria-hidden="true" className="mt-1 h-1.5 bg-luxury-gold/10"><div className="h-full bg-luxury-gold" style={{ width: `${row.value / peak * 100}%` }} /></div>
        </li>)}
      </ul>}
  </section>;
}

export default function AdminAnalytics({ token, storefront }) {
  const [period, setPeriod] = useState('30');
  const [datesInput, setDatesInput] = useState({ from: '', to: '' });
  const [query, setQuery] = useState({ period: '30' });
  const [state, setState] = useState({ report: null, error: '' });
  const updatePeriod = (value) => {
    setPeriod(value);
    if (value !== 'custom') setQuery({ period: value });
  };

  useEffect(() => {
    const request = new AbortController();
    setState({ report: null, error: '' });
    api.get('/api/orders/analytics', { headers: { Authorization: `Bearer ${token}` }, params: { report: 'overview', ...query }, signal: request.signal })
      .then(({ data }) => {
        if (!data?.totals || !data.inventory) throw new Error('Unexpected Analytics response');
        if (!request.signal.aborted) setState({ report: data, error: '' });
      })
      .catch(error => {
        if (!request.signal.aborted) setState({ report: null, error: error.response?.data?.error || 'Analytics could not be loaded.' });
      });
    return () => request.abort();
  }, [query, token]);

  const report = state.report;
  const names = new Map(collectionDefinitions(storefront).map(({ id, name }) => [id, name]));
  const cards = report && [
    ['Total orders', report.totals.orders, ShoppingBag],
    ['Pending orders', report.totals.pending, CalendarDays],
    ['Completed orders', report.totals.completed, PackageCheck],
    ['Cancelled orders', report.totals.cancelled, CircleX],
    ['Verified revenue', currency(report.totals.revenue), Banknote],
    ['Units sold', report.totals.units, Package],
    ['Open purchase requests', report.totals.purchaseRequests, Truck],
    ['Verified payments', report.totals.paid, Banknote]
  ];

  return <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 md:px-12">
    <div>
      <h2 className="font-serif text-2xl font-extrabold uppercase tracking-widest text-white sm:text-4xl">Analytics</h2>
      <p className="mt-2 text-sm text-luxury-champagne/75">Orders use the date placed. Revenue and units sold use the payment verification date in Ghana.</p>
    </div>
    <form aria-label="Analytics date filters" className="glass-panel flex flex-wrap items-end gap-3 p-4" onSubmit={event => {
      event.preventDefault();
      setQuery(period === 'custom' ? { period, ...datesInput } : { period });
    }}>
      <label className="w-full space-y-1 text-sm sm:w-auto">Date range
        <select className={inputClass} value={period} onChange={event => updatePeriod(event.target.value)}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option><option value="all">All time</option><option value="custom">Custom dates</option>
        </select>
      </label>
      {period === 'custom' && <>
        <label className="w-full space-y-1 text-sm sm:w-auto">Start date<input type="date" required className={inputClass} value={datesInput.from} onChange={event => setDatesInput({ ...datesInput, from: event.target.value })} /></label>
        <label className="w-full space-y-1 text-sm sm:w-auto">End date<input type="date" required className={inputClass} min={datesInput.from || undefined} value={datesInput.to} onChange={event => setDatesInput({ ...datesInput, to: event.target.value })} /></label>
        <button type="submit" className="min-h-11 border border-luxury-gold/45 px-4 text-sm font-semibold text-luxury-gold">Apply dates</button>
      </>}
      <button type="button" onClick={() => setQuery(previous => ({ ...previous }))} className="min-h-11 border border-luxury-gold/30 px-4 text-sm">Refresh analytics</button>
    </form>

    {state.error && <p role="alert" className="glass-panel p-4 text-sm text-luxury-rosegold">{state.error}</p>}
    {!report && !state.error && <p role="status" className="py-5 text-sm">Loading analytics…</p>}
    {report && <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([label, value, Icon]) => <div key={label} className="glass-panel min-w-0 rounded-sm border-l-2 border-l-luxury-gold p-3 sm:p-4">
          <dt className="flex items-center gap-2 text-xs font-semibold text-luxury-champagne/80"><Icon size={15} className="shrink-0 text-luxury-gold" aria-hidden="true" />{label}</dt>
          <dd className="mt-2 break-words font-serif text-lg font-bold text-white md:text-xl">{value}</dd>
        </div>)}
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <Trend entries={report.trend} field="revenue" title="Verified revenue over time" format={currency} color="bg-luxury-gold" />
        <Trend entries={report.trend} field="orders" title="Orders over time" format={String} color="bg-luxury-wine" />
        <Breakdown title="Best-selling products" empty="No verified sales in this date range." rows={report.bestSellers.map(item => ({ key: item.key, label: item.name, value: item.quantity }))} />
        <Breakdown title="Sales by collection" empty="No verified collection sales in this date range."
          description="Each item contributes to one collection. These totals exclude delivery fees." rows={report.collectionSales.map(item => ({
          key: item.id, label: names.get(item.id) || (item.id === 'unassigned' ? 'Unassigned' : item.id), value: item.revenue,
          display: `${currency(item.revenue)} · ${item.quantity} units`
        }))} />
        <Breakdown title="Pickup versus delivery" empty="No orders in this date range." rows={[
          { key: 'pickup', label: 'Pickup', value: report.fulfilment.pickup },
          { key: 'delivery', label: 'Delivery', value: report.fulfilment.delivery },
          ...(report.fulfilment.other ? [{ key: 'other', label: 'Unspecified', value: report.fulfilment.other }] : [])
        ]} />
        <section className={panelClass}>
          <h3 className="font-serif text-lg font-bold text-white">Product quantities sold</h3>
          {report.productSales.length ? <div className="max-h-80 overflow-auto">
            <table className="w-full text-left text-sm text-luxury-champagne">
              <thead><tr><th scope="col">Product</th><th scope="col" className="px-2 text-right">Units</th><th scope="col" className="text-right">Sales</th></tr></thead>
              <tbody>{report.productSales.map(row => <tr key={row.key} className="border-t border-luxury-gold/15">
                <td className="py-2">{row.name}</td><td className="px-2 text-right">{row.quantity}</td><td className="text-right">{currency(row.revenue)}</td>
              </tr>)}</tbody>
            </table>
          </div> : <p className="text-sm text-luxury-champagne/70">No units sold in this date range.</p>}
        </section>
      </div>
      <section className={panelClass}>
        <h3 className="font-serif text-lg font-bold text-white">Current inventory</h3>
        <p className="text-sm text-luxury-champagne/75">Low stock means {report.inventory.lowStockLimit} units or fewer. This section shows current quantities for all non-archived products.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {[['Low stock', report.inventory.lowStock], ['Out of stock or unavailable', report.inventory.outOfStock]].map(([label, rows]) => <div key={label}>
            <h4 className="text-sm font-bold text-luxury-gold">{label} · {rows.length}</h4>
            {rows.length ? <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-sm text-luxury-champagne">{rows.map(row => <li key={row.id} className="flex justify-between gap-2"><span>{row.name}</span><span className="shrink-0">{row.quantity ?? 'Untracked'}</span></li>)}</ul> : <p className="mt-2 text-sm text-luxury-champagne/70">No products.</p>}
          </div>)}
        </div>
        {report.inventory.unknown > 0 && <p className="text-xs text-luxury-champagne/70">Available products with untracked quantities · {report.inventory.unknown}</p>}
      </section>
    </>}
  </div>;
}
