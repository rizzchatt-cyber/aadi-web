const DIAMOND_PRODUCTS_DATA = [
  {
    num: '01',
    gender: 'Women',
    title: 'Crisscross Pavé Diamond Gold Ring',
    desc: 'Two gracefully intertwined bands — one in polished yellow gold, the other lined with shimmering micro-pavé diamonds.\n\n• Certified natural diamond accents in a sleek crossover silhouette\n• Lightweight, comfortable everyday-to-evening fit\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '02',
    gender: 'Women',
    title: 'Starlight Solitaire Cluster Diamond Ring',
    desc: 'A delicate gold band crowned with a six-petal star-cluster diamond centerpiece that catches light from every angle.\n\n• Precision-set brilliant diamonds forming a radiant floral star\n• Ultra-fine band ideal for stacking or solo wear\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '03',
    gender: 'Women',
    title: 'Wave Ribbed Pavé Diamond Gold Ring',
    desc: 'Sculptural flowing gold ribbons accented with a sweeping line of brilliant pavé diamonds.\n\n• Contemporary open-wave architecture with mirror-polish finish\n• Designed for effortless elegance on any occasion\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '04',
    gender: 'Women',
    title: 'Bypass Solitaire Diamond Gold Ring',
    desc: 'A classic bypass gold band cradling a luminous round brilliant solitaire diamond framed by pavé-set shoulders.\n\n• Secure bezel-and-prong solitaire setting for maximum fire\n• Smooth comfort-fit interior band\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '05',
    gender: 'Women',
    title: 'Braided Infinity Diamond Gold Ring',
    desc: 'Intricately woven strands of warm gold and sparkling pavé diamonds symbolizing eternal connection.\n\n• Artisanal twisted-braid motif with crisp diamond detailing\n• Ideal for engagements, anniversaries, or milestone gifting\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '06',
    gender: 'Men',
    title: 'Emerald-Cut Solitaire Men’s Gold Band',
    desc: 'A bold, architectural men’s gold band featuring a clean flush-set emerald-cut diamond centerpiece.\n\n• Substantial polished shank with stepped emerald-cut brilliance\n• Crafted for refined presence and daily durability\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '07',
    gender: 'Men',
    title: 'Square Pavé Signet Men’s Diamond Ring',
    desc: 'A commanding signet ring topped with a tightly set square grid of brilliant pavé diamonds and ribbed side detailing.\n\n• High-impact geometric diamond face with bold gold profile\n• Comfort-contoured inner band\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '08',
    gender: 'Men',
    title: 'Princess-Cut Men’s Diamond Gold Ring',
    desc: 'Sleek chamfered gold band anchored by a sharp, flush-set square princess-cut diamond.\n\n• Minimalist masculine lines with crisp, modern sparkle\n• Ideal for formal wear, engagements, or signature daily style\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '09',
    gender: 'Unisex',
    title: 'Royal Couple Solitaire Diamond Gold Bands',
    desc: 'Matching his-and-hers luxury gold bands, each accented with a timeless flush-set solitaire diamond.\n\n• Coordinated pair combining a wide classic band and slender solitaire band\n• Crafted for weddings, engagements, and anniversary vows\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '10',
    gender: 'Women',
    title: 'Minimalist Six-Prong Solitaire Diamond Ring',
    desc: 'The quintessential solitaire — a slender, mirror-polished gold band elevating a classic six-prong round brilliant diamond.\n\n• Elevated gallery lets light enter from every angle\n• Timeless engagement and heirloom silhouette\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '11',
    gender: 'Men',
    title: 'Cushion Pavé Signet Men’s Gold Ring',
    desc: 'A refined cushion-top signet ring in warm gold featuring a recessed micro-pavé diamond cluster.\n\n• Smooth, rounded shoulders with satin-finished bezel frame\n• Balanced weight for effortless all-day wear\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '12',
    gender: 'Unisex',
    title: 'Princess-Cut White Gold Diamond Stud',
    desc: 'A crisp square princess-cut diamond held in a sleek four-prong white gold setting with secure screw-back closure.\n\n• Sharp geometric facets delivering intense brilliance\n• Unisex design suited for single or paired wear\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '13',
    gender: 'Unisex',
    title: 'J-Hoop Pavé Diamond White Gold Earring',
    desc: 'Modern J-hoop ear stud pairing a sparkling solitaire top stone with a pavé-encrusted curved drop.\n\n• Sculpted white gold finish with secure post-and-butterfly back\n• Effortless statement piece for contemporary styling\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '14',
    gender: 'Unisex',
    title: 'Bezel-Set Solitaire Diamond Gold Studs',
    desc: 'A matched pair of round brilliant diamonds framed in smooth, protective yellow-gold bezels.\n\n• Snag-free bezel silhouette ideal for everyday luxury\n• Balanced symmetry and radiant sparkle\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '15',
    gender: 'Unisex',
    title: 'Classic Round Brilliant Diamond Stud',
    desc: 'A pure, timeless round brilliant solitaire diamond showcased in a minimal four-prong setting.\n\n• Precision-cut facets engineered for maximum fire and scintillation\n• Essential fine-jewellery staple for every collection\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '16',
    gender: 'Unisex',
    title: 'Four-Prong Solitaire Diamond Gold Stud',
    desc: 'A luminous round solitaire diamond nestled in a warm yellow-gold four-prong basket.\n\n• Classic warm-gold contrast that enhances diamond brilliance\n• Lightweight, secure fit for daily or festive wear\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '17',
    gender: 'Women',
    title: 'Interlocking Circles Diamond Mangalsutra',
    desc: 'A modern black-bead mangalsutra centered with two interlocking circles of polished gold and pavé-set diamonds.\n\n• Contemporary minimalism meeting sacred tradition\n• Fine gold chain with balanced black-bead spacing\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '18',
    gender: 'Women',
    title: 'Floating Solitaire Diamond Gold Pendant',
    desc: 'A brilliant six-prong solitaire diamond suspended gracefully from a fine golden box chain.\n\n• Clean, weightless solitaire drop for everyday sophistication\n• Perfect solo or layered with delicate chains\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '19',
    gender: 'Women',
    title: 'Teardrop Loop Solitaire Diamond Pendant',
    desc: 'A fluid infinity-teardrop gold loop cradling a radiant floating solitaire diamond at its heart.\n\n• Romantic, sculptural silhouette with rich gold warmth\n• Includes matching fine gold chain\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '20',
    gender: 'Women',
    title: 'Royal V-Chevron Diamond Mangalsutra Pendant',
    desc: 'An ornate V-shaped bridal pendant crafted with intricate gold filigree, pavé diamond borders, and a delicate teardrop drop.\n\n• Heritage craftsmanship designed for weddings and grand occasions\n• Dual top loops ready for mangalsutra or gold chain styling\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '21',
    gender: 'Women',
    title: 'Trinity Knot Diamond Halo Gold Pendant',
    desc: 'Interlocking circular ribbons of polished gold accented with subtle micro-pavé diamond sparkle.\n\n• Symbol of unity and timeless grace\n• Suspended from a refined gold link chain\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
  {
    num: '22',
    gender: 'Women',
    title: 'Imperial Diamond Tennis Necklace & Solitaire Set',
    desc: 'A breathtaking full-eternity diamond tennis necklace paired with a matching classic solitaire ring.\n\n• Continuous line of precision-matched brilliant diamonds\n• Showstopping bridal and red-carpet statement suite\n• Hallmarked purity assurance from Aaditya’s Aura',
  },
];

const DIAMOND_LOCAL_PRODUCTS = DIAMOND_PRODUCTS_DATA.map((item) => ({
  id: `diamond-${item.num}`,
  title: item.title,
  description: item.desc,
  material: 'Diamond & Gold',
  gender: item.gender,
  price: 0,
  priceOnRequest: true,
  showRating: true,
  codAvailable: false,
  categoryId: 'diamond',
  category_id: 'diamond',
  category_ids: ['diamond'],
  categoryName: 'Diamond',
  images: [
    `/product-img/diamond_${item.num}_1.webp`,
    `/product-img/diamond_${item.num}_2.webp`,
    `/product-img/diamond_${item.num}_3.webp`,
    `/product-img/diamond_${item.num}_4.webp`,
  ],
  fragranceOptions: { enabled: false },
  createdAt: `2026-12-07T17:20:${item.num}.000Z`,
}));

export const LOCAL_EXTRA_PRODUCTS = [
  ...DIAMOND_LOCAL_PRODUCTS,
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
