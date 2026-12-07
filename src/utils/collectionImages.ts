export const LOCAL_COLLECTION_IMAGES = {
  diamond: {
    hq: '/collection-img/cat-diamond.webp',
    lqip: '/collection-img/cat-diamond-lqip.webp',
  },
  gold: {
    hq: '/collection-img/cat-gold.webp',
    lqip: '/collection-img/cat-gold-lqip.webp',
  },
  silver: {
    hq: '/collection-img/cat-silver.webp',
    lqip: '/collection-img/cat-silver-lqip.webp',
  },
  gold1g: {
    hq: '/collection-img/cat-1g-gold.webp',
    lqip: '/collection-img/cat-1g-gold-lqip.webp',
  },
  attarPerfume: {
    hq: '/collection-img/cat-attar-perfume.webp',
    lqip: '/collection-img/cat-attar-perfume-lqip.webp',
  },
  gifts: {
    hq: '/collection-img/cat-gifting.webp',
    lqip: '/collection-img/cat-gifting-lqip.webp',
  },
  auraSpecial: {
    hq: '/collection-img/cat-aura-special.webp',
    lqip: '/collection-img/cat-aura-special-lqip.webp',
  },
};

export function getCategoryPriority(name?: string): number {
  const n = (name || '').toLowerCase();
  if (n.includes('diamond') || n.includes('dimond')) return 1;
  if (n.includes('1g') || n.includes('1 g')) return 4;
  if (n.includes('gold')) return 2;
  if (n.includes('silver')) return 3;
  if (n.includes('attar') || n.includes('perfume') || n.includes('fragrance')) return 5;
  if (n.includes('gift') || n.includes('rakhi') || n.includes('festive')) return 6;
  if (n.includes('aura') || n.includes('special') || n.includes('combo')) return 7;
  return 99;
}

export function sortCategoriesByPriority<T extends { name?: string }>(cats: T[]): T[] {
  return [...cats].sort((a, b) => getCategoryPriority(a.name) - getCategoryPriority(b.name));
}

export function getCategoryDisplayImages(cat: { name?: string; imageUrl?: string }): {
  hq: string;
  lqip?: string;
} {
  const name = (cat?.name || '').toLowerCase();

  if (name.includes('diamond') || name.includes('dimond')) return LOCAL_COLLECTION_IMAGES.diamond;
  if (name.includes('silver')) return LOCAL_COLLECTION_IMAGES.silver;
  if (name.includes('1g') || name.includes('1 g')) return LOCAL_COLLECTION_IMAGES.gold1g;
  if (name.includes('gold')) return LOCAL_COLLECTION_IMAGES.gold;
  if (name.includes('attar') || name.includes('perfume') || name.includes('fragrance')) {
    return LOCAL_COLLECTION_IMAGES.attarPerfume;
  }
  if (name.includes('gift') || name.includes('rakhi') || name.includes('festive')) {
    return LOCAL_COLLECTION_IMAGES.gifts;
  }
  if (name.includes('aura') || name.includes('special') || name.includes('combo')) {
    return LOCAL_COLLECTION_IMAGES.auraSpecial;
  }

  if (cat?.imageUrl) return { hq: cat.imageUrl };
  return LOCAL_COLLECTION_IMAGES.auraSpecial;
}

export function getCategoryDisplayImage(cat: { name?: string; imageUrl?: string }): string {
  return getCategoryDisplayImages(cat).hq;
}
