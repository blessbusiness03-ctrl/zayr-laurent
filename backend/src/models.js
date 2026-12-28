// Database ki rows (snake_case) ko API ke format (camelCase) mein badalna.
// Frontend ko wahi shape milti hai jo pehle JSON database se milti thi.

const iso = d => (d instanceof Date ? d.toISOString() : d);

export function productFromRow(r) {
  const images = Array.isArray(r.images) ? r.images : [];
  return {
    id: r.id,
    slug: r.slug,
    sku: r.sku,
    ratingCount: Number(r.rating_count || 0),
    rating: Number(r.rating || 0),
    name: r.name,
    category: r.category,
    material: r.material,
    purity: r.purity,
    weight: r.weight,
    tag: r.tag,
    description: r.description,
    price: r.price,
    mrp: r.mrp,
    stock: r.stock,
    images,
    image: images[0] || '', // cover photo
    jewelleryType: r.jewellery_type || 'fine',
    details: r.details && typeof r.details === 'object' ? r.details : {},
    seoTitle: r.seo_title || '',
    seoDescription: r.seo_description || '',
    featured: r.featured,
    status: r.status,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}

export function categoryFromRow(r) {
  const c = { id: r.id, name: r.name, image: r.image, sortOrder: r.sort_order };
  if (r.product_count !== undefined) c.productCount = r.product_count;
  if (r.live_count !== undefined) c.liveCount = r.live_count;
  return c;
}

export function orderFromRow(r) {
  return {
    id: r.id,
    status: r.status,
    statusHistory: r.status_history,
    customer: r.customer,
    items: r.items,
    totals: r.totals,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    paymentReference: r.payment_reference || '',
    notes: r.notes,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}

export function enquiryFromRow(r) {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    interest: r.interest,
    message: r.message,
    createdAt: iso(r.created_at),
  };
}

// LIKE search mein % aur _ ko normal akshar maano
export const likeTerm = q => `%${String(q).toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;

// Public presentation only. Do not mutate the owner's source record.
export function publicProduct(row){
 const p=productFromRow(row);
 const d=p.details;
 const suspect=/aeterna luscinia|\b(?:pure gold|real gold|certified diamonds?|bis hallmarked|since 2001|hypoallergenic|skin.friendly|waterproof|handmade|nickel.free|anti.tarnish)\b/i;
 if(!d.verifiedFacts){
   if(suspect.test(p.description)){
     const copy={
      'golden-royale-2-piece-bracelet-set':'Wear the two gold-tone bracelets together or one on each wrist. Compare the bead detail and fastening in the original photos. Share your wrist measurement if you need a different fit.',
      'crimson-royale-8-piece-collection':'Pair the red and clear floral bracelets with the matching earrings, or wear the slim strands separately. Check the original photographs for the colour and spacing of the beads.'
     };
     p.description=copy[p.slug]||[p.name,d.setIncludes,d.size].filter(Boolean).join(' · ');
   }
   for(const key of ['seoTitle','seoDescription','tag','purity'])if(suspect.test(p[key]))p[key]='';
   p.weight='';
   p.details={...d};
   if(suspect.test(d.care))p.details.care='Store pieces separately and wipe gently with a soft, dry cloth.';
   for(const key of ['antiTarnish','nickelFree','hypoallergenic','waterproof','skinFriendly','handmade'])delete p.details[key];
 }
 if(!d.verifiedMrp)p.mrp=null;
 return p;
}
