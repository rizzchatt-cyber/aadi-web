export const LOCAL_COLLECTION_IMAGES = {
  attarPerfume: {
    hq: '/collection-img/78c568b1-074a-4777-b581-f9e415f24fd1-clean.webp',
    lqip: '/collection-img/78c568b1-074a-4777-b581-f9e415f24fd1-clean-lqip.webp',
  },
  gifts: {
    hq: '/collection-img/Gemini_Generated_Image_8gmu3l8gmu3l8gmu-clean.webp',
    lqip: '/collection-img/Gemini_Generated_Image_8gmu3l8gmu3l8gmu-clean-lqip.webp',
  },
  silver: {
    hq: '/collection-img/Gemini_Generated_Image_lafj4rlafj4rlafj-clean.webp',
    lqip: '/collection-img/Gemini_Generated_Image_lafj4rlafj4rlafj-clean-lqip.webp',
  },
  gold: {
    hq: '/collection-img/gold.webp',
    lqip: '/collection-img/gold-lqip.webp',
  },
  gold1g: {
    hq: '/collection-img/Gemini_Generated_Image_pgjufmpgjufmpgju-clean.webp',
    lqip: '/collection-img/Gemini_Generated_Image_pgjufmpgjufmpgju-clean-lqip.webp',
  },
  auraSpecial: {
    hq: '/collection-img/Gemini_Generated_Image_sxgclgsxgclgsxgc-clean.webp',
    lqip: '/collection-img/Gemini_Generated_Image_sxgclgsxgclgsxgc-clean-lqip.webp',
  },
  diamond: {
    hq: '/collection-img/diamond.webp',
    lqip: '/collection-img/diamond-lqip.webp',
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
