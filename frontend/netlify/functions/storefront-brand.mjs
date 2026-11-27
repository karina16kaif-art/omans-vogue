import { createHash } from 'node:crypto';

const publicFields = [
  'brandName', 'heroEyebrow', 'heroHeadlinePrefix', 'heroSubtitle',
  'heroBackgroundImage', 'heroBackgroundWebp', 'whatsappNumber', 'storefront'
];

export default async function storefrontBrand(request) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' } });
  }

  const { BRAND_SUPABASE_URL: origin, BRAND_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  try {
    // This function requires only a public key. Base table RLS and grants stay intact.
    if (!origin || !key?.startsWith('sb_publishable_')) throw new Error('Public brand source unavailable');
    const url = new URL('/rest/v1/omans_public_storefront_brand', origin);
    url.searchParams.set('select', publicFields.join(','));
    url.searchParams.set('limit', '1');
    const start = performance.now();
    const result = await fetch(url, {
      headers: { apikey: key, 'Cache-Control': 'no-cache' },
      redirect: 'error', signal: AbortSignal.timeout(2500)
    });
    if (!result.ok) throw new Error('Public brand read failed');
    const [row] = await result.json();
    if (!row) throw new Error('Public brand row missing');
    const settings = Object.fromEntries(publicFields.filter(field => row[field] != null).map(field => [field, row[field]]));
    const body = JSON.stringify(settings);
    const etag = `W/"${createHash('sha256').update(body).digest('base64url')}"`;
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-cache',
      'Netlify-CDN-Cache-Control': 'no-store',
      ETag: etag,
      'Server-Timing': `brand-data;dur=${Math.round(performance.now() - start)}`
    };
    const validators = request.headers.get('If-None-Match')?.split(',').map(tag => tag.trim().replace(/^W\//, '')) || [];
    if (validators.includes('*') || validators.includes(etag.slice(2))) {
      return new Response(null, { status: 304, headers });
    }
    return new Response(request.method === 'HEAD' ? null : body, { headers });
  } catch {
    return Response.json({ error: 'Store details are temporarily unavailable.' }, {
      status: 503, headers: { 'Cache-Control': 'no-store' }
    });
  }
}
