import { doc, writeBatch, Firestore } from 'firebase/firestore';

export const SILVER_CAT_ID = '1xgNiNC1zl7eUIQwrbhw';
export const GIFT_CAT_ID = 'k16HXq9NtWmketzndieu';
export const SILVER_GIFT_CAT_ID = 'PyJCOwdqabXTqNGy3Viu';
export const SILVER_LOTA_CAT_ID = 'iyystKUvf2p98aXqx16b';

export interface SilverSubItem {
  id: string;
  name: string;
  keywords: string[];
  excludeKeywords?: string[];
  catIds?: string[];
}

export interface SilverGroup {
  id: string;
  name: string;
  items: SilverSubItem[];
}

export const SILVER_GROUPS: SilverGroup[] = [
  {
    id: 'silver-mens',
    name: 'Mens',
    items: [
      { id: 'silver-mens-chain', name: 'Chain', keywords: ['chain'], excludeKeywords: ['payal', 'anklet'], catIds: ['7S3U8OvKJ9OwWxhJJnQH'] },
      { id: 'silver-mens-ring', name: 'Ring', keywords: ['ring', 'band'], excludeKeywords: ['toe ring', 'bichiya', 'bracelet', 'kada'] },
      { id: 'silver-mens-kada', name: 'Kada', keywords: ['kada'] },
      { id: 'silver-mens-bracelet', name: 'Bracelet', keywords: ['bracelet'] },
      { id: 'silver-mens-bali', name: 'Bali', keywords: ['bali', 'earring', 'stud', 'ear stud'] },
    ],
  },
  {
    id: 'silver-womens',
    name: 'Women’s',
    items: [
      { id: 'silver-womens-payal', name: 'Payal', keywords: ['payal', 'anklet'], catIds: ['FWkYLKCjRrcQna2r4kE1'] },
      { id: 'silver-womens-bichiya', name: 'Bichiya', keywords: ['bichiya', 'toe ring'], catIds: ['UDnRJP9wLDNrtrml8dyj'] },
      { id: 'silver-womens-chain', name: 'Chain', keywords: ['chain'], excludeKeywords: ['payal', 'anklet'], catIds: ['DRyDZjcO3Eb2RZ6SqRvl'] },
      { id: 'silver-womens-ring', name: 'Ring', keywords: ['ring', 'band'], excludeKeywords: ['toe ring', 'bichiya', 'bracelet', 'kada'], catIds: ['OZRIYAM5fEP7LLGP4I8q'] },
      { id: 'silver-womens-bracelet', name: 'Bracelet', keywords: ['bracelet'], catIds: ['rAGO3KlljH7yN8AWQ3yl'] },
      { id: 'silver-womens-earrings', name: 'Earrings', keywords: ['earring', 'bali', 'jhumka', 'stud', 'ear stud'] },
    ],
  },
  {
    id: 'silver-kids',
    name: 'Kids',
    items: [
      { id: 'silver-kids-bichiya', name: 'Bichiya', keywords: ['bichiya', 'toe ring'] },
      { id: 'silver-kids-payal', name: 'Payal', keywords: ['payal', 'anklet'] },
      { id: 'silver-kids-kada', name: 'Kada', keywords: ['kada', 'kadli', 'bangle'] },
      { id: 'silver-kids-bracelet', name: 'Bracelet', keywords: ['bracelet'] },
      { id: 'silver-kids-chain', name: 'Chain', keywords: ['chain'], excludeKeywords: ['payal', 'anklet'] },
    ],
  },
  {
    id: 'silver-article',
    name: 'Silver Article',
    items: [
      { id: 'silver-article-lota', name: 'Lota & Glass', keywords: ['lota', 'glass', 'utensil'], catIds: [SILVER_LOTA_CAT_ID] },
      { id: 'silver-article-idol', name: 'Idols & Frames', keywords: ['ganesha', 'idol', 'murti', 'frame', 'chalisa'] },
      { id: 'silver-article-pooja', name: 'Pooja Thali', keywords: ['thali', 'diya', 'pooja', 'puja', 'kalash', 'puja bell', 'pooja bell'] },
      { id: 'silver-article-gift', name: 'Gift Articles', keywords: ['gift', 'gifting', 'coin', 'bowl', 'gift box', 'heirloom box', 'frame', 'chalisa', 'votive', 'keepsake', 'trove', 'festivity', 'blessing'], catIds: [SILVER_GIFT_CAT_ID, GIFT_CAT_ID] },
    ],
  },
];

export const ALL_SILVER_LEAF_IDS = new Set<string>(
  SILVER_GROUPS.flatMap((g) => g.items.flatMap((it) => [it.id, ...(it.catIds || [])]))
);

export const hasWord = (text: string, words: string[]) =>
  words.some((w) => {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp(`\\b${escaped}s?\\b`, 'i').test(text);
  });

export const isKidsSilverProduct = (p: any) => {
  const title = p.title || '';
  const gender = (p.gender || '').toLowerCase();
  return gender === 'kids' || gender === 'kid' || hasWord(title, ['kid', 'baby', 'child', 'children', 'kadli']);
};

export const isArticleSilverProduct = (p: any) => {
  const pCat = p.categoryId || p.category_id || '';
  const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
  const title = p.title || '';
  if (hasWord(title, ['payal', 'anklet', 'chain', 'ring', 'bracelet', 'kada', 'kadli', 'bichiya', 'bali', 'stud'])) {
    return false;
  }
  return (
    [SILVER_LOTA_CAT_ID, SILVER_GIFT_CAT_ID, GIFT_CAT_ID].includes(pCat) ||
    pCats.some((cid) => [SILVER_LOTA_CAT_ID, SILVER_GIFT_CAT_ID, GIFT_CAT_ID].includes(cid)) ||
    hasWord(title, [
      'lota', 'glass', 'utensil', 'ganesha', 'idol', 'murti', 'frame', 'chalisa',
      'thali', 'diya', 'pooja', 'puja', 'kalash', 'puja bell', 'pooja bell', 'gift', 'gifting',
      'coin', 'bowl', 'gift box', 'heirloom box', 'votive', 'keepsake', 'trove', 'festivity', 'blessing',
    ])
  );
};

export const isWomensOnlySilverProduct = (p: any) => {
  const pCat = p.categoryId || p.category_id || '';
  const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
  const title = p.title || '';
  const gender = (p.gender || '').toLowerCase();
  const womensCatIds = ['DRyDZjcO3Eb2RZ6SqRvl', 'FWkYLKCjRrcQna2r4kE1', 'OZRIYAM5fEP7LLGP4I8q', 'UDnRJP9wLDNrtrml8dyj', 'rAGO3KlljH7yN8AWQ3yl'];
  return (
    gender === 'women' ||
    gender === 'female' ||
    womensCatIds.includes(pCat) ||
    pCats.some((cid) => womensCatIds.includes(cid)) ||
    hasWord(title, ['women', 'woman', "women's", 'female', 'lady', 'ladies', 'bichiya', 'payal', 'anklet', 'toe ring', 'bridal', 'mangalsutra', 'jhumka'])
  );
};

export const isMensOnlySilverProduct = (p: any) => {
  const pCat = p.categoryId || p.category_id || '';
  const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
  const title = p.title || '';
  const gender = (p.gender || '').toLowerCase();
  return (
    gender === 'men' ||
    gender === 'male' ||
    pCat === '7S3U8OvKJ9OwWxhJJnQH' ||
    pCats.includes('7S3U8OvKJ9OwWxhJJnQH') ||
    hasWord(title, ['men', 'man', "men's", 'gent', 'gents', 'boy'])
  );
};

/**
 * Computes the canonical Firestore category_ids for a Silver / Frame / Chalisa product
 * so Admin Dashboard and live Collections page stay 100% aligned.
 */
export function computeSilverCategoryIds(p: any, silverChildIds: string[]): string[] | null {
  const pCat = p.categoryId || p.category_id || '';
  const pCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
  const title = p.title || '';

  const isFrameOrChalisa = hasWord(title, ['frame', 'chalisa']);
  const isInSilver =
    pCat === SILVER_CAT_ID ||
    silverChildIds.includes(pCat) ||
    pCats.includes(SILVER_CAT_ID) ||
    silverChildIds.some((cid) => pCats.includes(cid));

  if (!isInSilver && !isFrameOrChalisa) return null;

  const result = new Set<string>();
  if (isInSilver) result.add(SILVER_CAT_ID);
  if (isFrameOrChalisa) {
    result.add(GIFT_CAT_ID);
    // Keep non-silver parent categories (like Gold Accessories for the 24K Gold Frame)
    if (pCat && pCat !== SILVER_CAT_ID && !silverChildIds.includes(pCat)) {
      result.add(pCat);
    }
    pCats.forEach((cid) => {
      if (cid !== SILVER_CAT_ID && !silverChildIds.includes(cid)) {
        result.add(cid);
      }
    });
  }

  if (!isInSilver) {
    return Array.from(result);
  }

  const isKids = isKidsSilverProduct(p);
  const isArticle = isArticleSilverProduct(p);
  const isWomensOnly = isWomensOnlySilverProduct(p);
  const isMensOnly = isMensOnlySilverProduct(p);

  const matchingGroups: SilverGroup[] = [];
  if (isArticle) {
    matchingGroups.push(SILVER_GROUPS.find((g) => g.id === 'silver-article')!);
  } else if (isKids) {
    matchingGroups.push(SILVER_GROUPS.find((g) => g.id === 'silver-kids')!);
  } else {
    if (!isWomensOnly) matchingGroups.push(SILVER_GROUPS.find((g) => g.id === 'silver-mens')!);
    if (!isMensOnly) matchingGroups.push(SILVER_GROUPS.find((g) => g.id === 'silver-womens')!);
  }

  for (const grp of matchingGroups) {
    result.add(grp.id);
    for (const item of grp.items) {
      if (item.excludeKeywords && hasWord(title, item.excludeKeywords)) continue;
      const catMatch = item.catIds?.includes(pCat) || item.catIds?.some((cid) => pCats.includes(cid));
      const kwMatch = hasWord(title, item.keywords);
      if (catMatch || kwMatch) {
        // Prefer existing Firestore category ID when present in catIds, otherwise use item.id
        const primaryLeaf = item.catIds?.[0] || item.id;
        result.add(primaryLeaf);
      }
    }
  }

  return Array.from(result);
}

/**
 * Syncs the Silver category hierarchy and updates all Silver/Frame/Chalisa product
 * category assignments in Firestore.
 */
export async function syncSilverAndGiftingInFirestore(
  firestore: Firestore,
  existingCategories: any[],
  products: any[]
): Promise<{ categoriesUpdated: number; productsUpdated: number }> {
  const now = new Date().toISOString();
  const silverChildIds = existingCategories
    .filter((c) => c.parentId === SILVER_CAT_ID || c.parent_id === SILVER_CAT_ID || SILVER_GROUPS.some((g) => g.id === (c.parentId || c.parent_id)))
    .map((c) => c.id);

  // 1. Upsert 2nd-level & 3rd-level Silver categories in Firestore
  const catOps: Array<{ id: string; data: Record<string, any> }> = [];
  for (const grp of SILVER_GROUPS) {
    const existingGrp = existingCategories.find((c) => c.id === grp.id);
    catOps.push({
      id: grp.id,
      data: {
        name: grp.name,
        slug: grp.id,
        parentId: SILVER_CAT_ID,
        imageUrl: existingGrp?.imageUrl || '',
        updatedAt: now,
        ...(existingGrp ? {} : { createdAt: now }),
      },
    });

    for (const item of grp.items) {
      const targetId = item.catIds?.[0] || item.id;
      const existingLeaf = existingCategories.find((c) => c.id === targetId);
      catOps.push({
        id: targetId,
        data: {
          name: item.name,
          slug: item.id,
          parentId: grp.id,
          imageUrl: existingLeaf?.imageUrl || '',
          updatedAt: now,
          ...(existingLeaf ? {} : { createdAt: now }),
        },
      });
    }
  }

  // 2. Compute product updates
  const prodOps: Array<{ id: string; data: Record<string, any> }> = [];
  for (const p of products) {
    const nextCats = computeSilverCategoryIds(p, silverChildIds);
    if (!nextCats || nextCats.length === 0) continue;

    const currentCats: string[] = Array.isArray(p.category_ids) ? p.category_ids : [];
    const currentCat = p.category_id || p.categoryId || '';
    const isKids = isKidsSilverProduct(p);
    const nextGender = isKids ? 'kids' : p.gender;

    const sameCats =
      nextCats.length === currentCats.length &&
      nextCats.every((id) => currentCats.includes(id)) &&
      currentCat === nextCats[0] &&
      (!isKids || (p.gender || '').toLowerCase() === 'kids');

    if (!sameCats) {
      prodOps.push({
        id: p.id,
        data: {
          category_id: nextCats[0],
          categoryId: nextCats[0],
          category_ids: nextCats,
          ...(nextGender ? { gender: nextGender } : {}),
          updatedAt: now,
        },
      });
    }
  }

  // Commit in batches of 400
  const allOps = [
    ...catOps.map((op) => ({ col: 'categories', ...op, isSet: true })),
    ...prodOps.map((op) => ({ col: 'products', ...op, isSet: false })),
  ];

  for (let i = 0; i < allOps.length; i += 400) {
    const batch = writeBatch(firestore);
    for (const op of allOps.slice(i, i + 400)) {
      const ref = doc(firestore, op.col, op.id);
      if (op.isSet) {
        batch.set(ref, op.data, { merge: true });
      } else {
        batch.update(ref, op.data);
      }
    }
    await batch.commit();
  }

  return { categoriesUpdated: catOps.length, productsUpdated: prodOps.length };
}
