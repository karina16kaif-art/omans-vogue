import { collectionLabel, displayOption, optionPrice } from '../lib/catalogue';
import { useEffect } from 'react';
import { getAssetUrl } from '../lib/api';

const SITE_URL = 'https://omansvogue.netlify.app';
const STORE_TITLE = 'Luxury Perfumes & Premium Fragrances in Ghana';
const DEFAULT_DESCRIPTION = 'Explore premium fragrance collections in Ghana with pickup and delivery options.';

const absoluteUrl = (assetPath) => {
  const resolved = getAssetUrl(assetPath);
  if (!resolved) return SITE_URL;
  if (/^https?:\/\//i.test(resolved)) return resolved;
  if (resolved.startsWith('/')) return `${SITE_URL}${resolved}`;
  return `${SITE_URL}/${resolved}`;
};

const setMeta = (selector, attributes) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
};

const setLink = (rel, href) => {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
};

const productSchema = (products, brandName) => products.slice(0, 24).map((product) => ({
  '@type': 'Product',
  name: product.name,
  description: product.description || product.notes || `${product.name} luxury fragrance.`,
  image: absoluteUrl(product.image),
  brand: {
    '@type': 'Brand',
    name: product.brand || brandName
  },
  category: collectionLabel(product) || 'Fragrance',
  offers: {
    '@type': 'Offer',
    priceCurrency: 'GHS',
    price: String(optionPrice(displayOption(product))),
    availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    url: SITE_URL
  }
}));

const SeoMeta = ({ products = [], brandSettings, isAdminRoute }) => {
  useEffect(() => {
    const brandName = brandSettings?.brandName;
    const title = isAdminRoute
      ? [brandName, 'Admin Console'].filter(Boolean).join(' | ')
      : [brandName, STORE_TITLE].filter(Boolean).join(' | ');
    const description = isAdminRoute
      ? 'Private store administration console.'
      : DEFAULT_DESCRIPTION;
    const heroImage = !isAdminRoute && brandSettings?.heroBackgroundImage ? absoluteUrl(brandSettings.heroBackgroundImage) : null;
    const canonicalUrl = isAdminRoute ? `${SITE_URL}/admin` : SITE_URL;

    document.title = title;
    setMeta('meta[name="description"]', { name: 'description', content: description });
    setMeta('meta[name="robots"]', { name: 'robots', content: isAdminRoute ? 'noindex,nofollow,noarchive' : 'index,follow,max-image-preview:large' });
    setMeta('meta[name="theme-color"]', { name: 'theme-color', content: '#0a0506' });
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    setMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    setMeta('meta[property="og:type"]', { property: 'og:type', content: isAdminRoute ? 'website' : 'product.group' });
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    if (heroImage) setMeta('meta[property="og:image"]', { property: 'og:image', content: heroImage });
    else document.head.querySelector('meta[property="og:image"]')?.remove();
    if (brandName) setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: brandName });
    else document.head.querySelector('meta[property="og:site_name"]')?.remove();
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: heroImage ? 'summary_large_image' : 'summary' });
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });
    if (heroImage) setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: heroImage });
    else document.head.querySelector('meta[name="twitter:image"]')?.remove();
    setLink('canonical', canonicalUrl);

    const existingSchema = document.getElementById('omans-vogue-schema');
    if (existingSchema) {
      existingSchema.remove();
    }

    if (!isAdminRoute && brandName) {
      const schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.id = 'omans-vogue-schema';
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Store',
            '@id': `${SITE_URL}/#store`,
            name: brandName,
            url: SITE_URL,
            image: heroImage || undefined,
            description,
            telephone: brandSettings.storefront?.contact?.whatsapp || brandSettings.whatsappNumber,
            areaServed: 'Ghana',
            sameAs: brandSettings.storefront?.contact?.instagram ? [`https://instagram.com/${brandSettings.storefront.contact.instagram}`] : undefined
          },
          {
            '@type': 'ItemList',
            '@id': `${SITE_URL}/#products`,
            name: `${brandName} Perfume Collection`,
            itemListElement: productSchema(products, brandName)
          }
        ]
      });
      document.head.appendChild(schema);
    }
  }, [brandSettings, isAdminRoute, products]);

  return null;
};

export default SeoMeta;
