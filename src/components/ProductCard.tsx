import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import DriveImage from './DriveImage';
import { isFragranceProduct, getFragrancePricing } from '../utils/fragranceHelpers';
import { getProductImages } from '../utils/productImageHelper';

interface ProductCardProps {
  product: any;
  categoryName?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, categoryName }) => {
  const [hovered, setHovered] = useState(false);
  const isFrag = isFragranceProduct(product);
  const fragPrice = isFrag ? getFragrancePricing(product) : null;
  const displayPrice = Number(fragPrice?.overallMinPrice ?? product.price ?? 0);
  const originalPrice = Number(fragPrice?.overallMinMrp || product.originalPrice || product.mrp || 0);
  const hasSale = originalPrice > displayPrice && displayPrice > 0;
  const offPct = hasSale ? Math.round((1 - displayPrice / originalPrice) * 100) : 0;
  const resolvedImages = getProductImages(product);
  const primaryImg = resolvedImages[0] || '';
  const secondaryImg = resolvedImages[1] || '';

  return (
    <Link
      to={`/product/${product.id}`}
      onMouseEnter={() => { if (secondaryImg) setHovered(true); }}
      className="group relative block bg-white aura-card-perf"
    >
      <div className="relative overflow-hidden bg-[#f8f6f2] border border-[#e9e4dc] aspect-[4/5]">
        {primaryImg ? (
          <>
            <div className="absolute inset-0 p-1.5">
              <DriveImage
                src={primaryImg}
                alt={product.title || 'Aaditya Aura Product'}
                className={`w-full h-full object-contain object-center transition-all duration-500 ${
                  secondaryImg ? 'group-hover:opacity-0' : 'group-hover:scale-105'
                }`}
              />
            </div>
            {secondaryImg && hovered && (
              <div className="absolute inset-0 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <DriveImage
                  src={secondaryImg}
                  alt={`${product.title || 'Product'} alternate view`}
                  className="w-full h-full object-contain object-center scale-105"
                />
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#ff9a44] via-[#ff6900] to-[#d44b00] text-white text-[12px] font-bold uppercase tracking-wider p-4 text-center">
            {product.title}
          </div>
        )}
        {hasSale && offPct > 0 && (
          <span className="absolute top-3 right-3 z-10 bg-[#c2410c] text-white text-[11px] font-extrabold tracking-[0.05em] px-2.5 py-1 rounded-[20px] shadow-sm">
            {(product.promoCode === 'AURA' || product.id === 'FzuHzrqhOZOWaMs72hgY') ? `Grab it · -${offPct}%` : `-${offPct}%`}
          </span>
        )}
      </div>

      <div className="px-3 pt-2.5 pb-2">
        <h3 className="text-[15px] font-bold mb-0.5 text-[#0a0a0a] group-hover:text-[#ff6900] transition-colors line-clamp-1">
          {product.title}
        </h3>
        <div className="text-[#6b6b6b] text-[13px] line-clamp-1">
          {categoryName || product.categoryName || 'Signature Collection'}
        </div>

        <div className="flex items-center gap-2 mt-1.5">
          {product.priceOnRequest ? (
            <span className="font-extrabold text-[15px] text-[#0a0a0a]">Discover Price</span>
          ) : (
            <>
              <span className="font-extrabold text-[16px] text-[#0a0a0a]">
                ₹{displayPrice.toLocaleString('en-IN')}
              </span>
              {hasSale && (
                <span className="text-[#6b6b6b] line-through text-[13px]">
                  ₹{originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export default React.memo(ProductCard);
