export const heroWidths = [640, 960, 1280, 1920];

export function cloudinaryCandidates(source, widths) {
  // Preserve signed and already-transformed URLs as configured by the merchant.
  const match = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/[^?#]+)$/.exec(source || '');
  return match && widths ? widths.map(width => `${match[1]}c_limit,w_${width}/q_auto/f_auto/${match[2]}`) : [];
}
