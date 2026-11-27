import React, { useState } from 'react';
import { getAssetUrl, getWebPAssetUrl } from '../lib/api';
import { cloudinaryCandidates } from '../lib/store-images';

export default function StoreImage({ image, webp, widths, sizes, width, height, alt = '', className, eager = false }) {
  const [failedSource, setFailedSource] = useState('');
  const source = getAssetUrl(image);
  const transformed = source !== failedSource && cloudinaryCandidates(source, widths);
  const useResponsive = transformed?.[0];
  const modern = !useResponsive && source !== failedSource && (webp || getWebPAssetUrl(image));
  return (
    <picture className="block w-full h-full">
      {modern && <source srcSet={getAssetUrl(modern)} type="image/webp" />}
      <img src={useResponsive ? transformed.at(-1) : source}
        srcSet={useResponsive ? transformed.map((url, index) => `${url} ${widths[index]}w`).join(', ') : undefined}
        sizes={useResponsive ? sizes : undefined} width={width} height={height} alt={alt} className={className}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
        decoding="async" onError={() => setFailedSource(source)} />
    </picture>
  );
}
