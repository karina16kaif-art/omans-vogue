import React, { lazy, Suspense, useState } from 'react';
import { LogOut } from 'lucide-react';
import AdminProducts from './AdminProducts';
import AdminOrders from './AdminOrders';
import BrandSettings from './BrandSettings';

const AdminAnalytics = lazy(() => import('./AdminAnalytics'));
const sections = [
  ['products', 'Product Management'], ['orders', 'Orders'],
  ['analytics', 'Analytics'], ['brand', 'Brand Settings']
];

function AdminConsole(props) {
  const { token, onLogout, brandSettings, adminSettingsState, onBrandSettingsRefresh } = props;
  const [activeTab, setActiveTab] = useState('products');

  return (
    <section className="relative z-10">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 md:px-12 md:pt-10">
        <div className="flex flex-col gap-3 border-b border-luxury-rosegold/10 pb-4 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Admin sections" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {sections.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`min-h-11 border px-2 py-2.5 text-center text-[11px] font-bold tracking-wide sm:px-4 ${
                  activeTab === id
                    ? 'border-luxury-gold/60 bg-gradient-to-r from-luxury-wine to-luxury-rosegold text-white shadow-sm'
                    : 'border-luxury-rosegold/20 text-luxury-champagne hover:border-luxury-gold/60'
                }`}>
                {label}
              </button>
            ))}
          </nav>
          {activeTab !== 'products' && <button type="button" onClick={onLogout}
            className="flex min-h-11 w-fit items-center gap-2 border border-luxury-rosegold/20 px-4 text-xs font-bold uppercase tracking-widest text-luxury-champagne">
            <LogOut size={14} aria-hidden="true" /> Logout
          </button>}
        </div>
      </div>
      {activeTab === 'products' && <AdminProducts {...props} />}
      {activeTab === 'orders' && <AdminOrders token={token} />}
      {activeTab === 'analytics' && <Suspense fallback={<p role="status" className="mx-auto max-w-7xl px-4 py-8">Loading Analytics…</p>}>
        <AdminAnalytics token={token} storefront={brandSettings?.storefront} />
      </Suspense>}
      {activeTab === 'brand' && (adminSettingsState === 'ready' ? <BrandSettings {...props} /> :
        <p className="mx-auto max-w-7xl px-6 py-12 text-sm" role="status">
          {adminSettingsState === 'error' ? <>
            Store settings could not be loaded. <button type="button" className="underline" onClick={onBrandSettingsRefresh}>Retry</button>
          </> : 'Loading store settings…'}
        </p>
      )}
    </section>
  );
}

export default React.memo(AdminConsole);
