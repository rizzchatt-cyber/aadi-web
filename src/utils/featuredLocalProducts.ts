export const LOCAL_EXTRA_PRODUCTS = [
  {
    id: 'silver-ganesha-car-idol',
    title: 'Divine Silver Ganesha Car Dashboard Idol',
    description:
      'Invite divine blessings, positivity, and protection on every journey with this finely crafted Silver Ganesha Car Dashboard Idol.\n\n• Intricate traditional temple-arch carving with radiant silver finish\n• Weighted, stable base designed for car dashboards, home altars, and office desks\n• Ideal for auspicious gifting, housewarmings, and new vehicle celebrations\n• Available on request with hallmarked purity assurance from Aaditya’s Aura',
    material: 'Silver',
    gender: 'Unisex',
    price: 0,
    priceOnRequest: true,
    showRating: true,
    codAvailable: false,
    categoryId: '1xgNiNC1zl7eUIQwrbhw',
    category_id: '1xgNiNC1zl7eUIQwrbhw',
    category_ids: ['1xgNiNC1zl7eUIQwrbhw'],
    categoryName: 'Silver',
    images: ['/product-img/silver_ganesha_car_idol.webp'],
    fragranceOptions: { enabled: false },
    createdAt: '2026-11-30T15:35:00.000Z',
  },
];

export function mergeWithLocalProducts(firestoreProducts: any[]): any[] {
  const existingTitles = new Set(
    firestoreProducts.map((p) => (p.title || '').toLowerCase().trim())
  );
  const extras = LOCAL_EXTRA_PRODUCTS.filter(
    (lp) => !existingTitles.has(lp.title.toLowerCase().trim())
  );
  return [...extras, ...firestoreProducts];
}
