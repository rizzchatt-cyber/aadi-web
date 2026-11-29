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

export function getCategoryDisplayImages(cat: { name?: string; imageUrl?: string }): {
  hq: string;
  lqip?: string;
} {
  const name = (cat?.name || '').toLowerCase();

  if (name.includes('diamond') || name.includes('dimond')) return LOCAL_COLLECTION_IMAGES.diamond;
  if (name.includes('silver')) return LOCAL_COLLECTION_IMAGES.silver;
  if (name.includes('1g') || name.includes('1 g')) return LOCAL_COLLECTION_IMAGES.gold1g;
  if (name.includes('gold')) return LOCAL_COLLECTION_IMAGES.auraSpecial;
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
