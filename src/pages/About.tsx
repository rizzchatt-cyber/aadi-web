import { Link } from 'react-router-dom';
import { MapPin, ExternalLink } from 'lucide-react';
import ProgressiveImage from '../components/ProgressiveImage';

export default function About() {
  return (
    <div className="py-14 sm:py-20 px-5 bg-white">
      <div className="max-w-[1140px] mx-auto">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#c2410c] mb-3">
            ABOUT THE FOUNDER
          </p>
          <h1 className="text-[clamp(28px,5vw,52px)] font-extrabold tracking-[-0.02em] text-[#0a0a0a] leading-tight">
            Aaditya Soni
          </h1>
          <p className="text-[15px] sm:text-[17px] font-semibold text-[#525252] mt-2">
            Founder – Aaditya’s Aura
          </p>
          <div className="w-16 h-1 bg-[#0a0a0a] mx-auto mt-5" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 items-center mb-20">
          <div className="space-y-5 text-[#525252] text-[15px] sm:text-[16px] leading-relaxed">
            <p className="text-[20px] font-extrabold text-[#0a0a0a] tracking-tight">
              At just 21, I chose to create a legacy of my own.
            </p>
            <p>
              Coming from a five-generation family with no history in the jewellery or fragrance industry, I became the first to step into this world with a vision to build something extraordinary.
            </p>
            <p>
              Aaditya’s Aura is more than a brand — it’s a vision built on ambition, authenticity and excellence.
            </p>
            <p>
              Specialising in Gold, Diamond, Silver, 1 Gram Gold Jewellery and Luxury Fragrance Customisation, we bring together exceptional variety, personalisation and quality under one roof.
            </p>
            <p>
              Based in Bhanupratappur, Chhattisgarh, with delivery across India and worldwide.
            </p>
            <p className="font-semibold text-[#0a0a0a]">
              My Vision: To transform Aaditya’s Aura into a globally recognised name synonymous with trust, luxury and excellence.
            </p>
            <div className="pt-2 border-t border-[#e6e6e6]">
              <p className="text-[14px] font-bold uppercase tracking-[0.12em] text-[#c2410c]">
                Five Generations. One New Vision. A Legacy in the Making.
              </p>
              <p className="text-[18px] font-extrabold text-[#0a0a0a] mt-1">
                Adorn Your Aura.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/collections"
                className="inline-block bg-[#0a0a0a] hover:bg-[#c2410c] text-white font-bold text-[13px] tracking-[0.1em] uppercase px-7 py-3.5 rounded-full transition-colors"
              >
                Explore Collection
              </Link>
              <a
                href="https://maps.google.com/?q=Dalli+Road+Sankar+Nagar+Bhanupratappur+Chhattisgarh+494669"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-[#f5f5f5] hover:bg-[#e6e6e6] text-[#0a0a0a] font-bold text-[13px] tracking-[0.06em] uppercase px-6 py-3.5 rounded-full transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#c2410c]" />
                Visit Showroom
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="relative rounded-[16px] overflow-hidden border border-[#e6e6e6] shadow-xl aspect-[3/4] bg-[#f5f5f5]">
            <ProgressiveImage
              src="/collection-img/founder.webp"
              lqipSrc="/collection-img/founder-lqip.webp"
              alt="Aaditya Soni — Founder of Aaditya's Aura"
              className="w-full h-full object-cover object-top"
              priority={true}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-8 bg-[#f5f5f5] rounded-[16px] border border-[#e6e6e6]">
            <h2 className="text-[#0a0a0a] font-extrabold text-[18px] mb-2.5">Purity Guaranteed</h2>
            <p className="text-[14px] text-[#525252]">
              Every gram is accounted for with official hallmark certification.
            </p>
          </div>
          <div className="p-8 bg-[#f5f5f5] rounded-[16px] border border-[#e6e6e6]">
            <h2 className="text-[#0a0a0a] font-extrabold text-[18px] mb-2.5">Transparent Pricing</h2>
            <p className="text-[14px] text-[#525252]">
              No hidden costs. We believe in honest business with every client.
            </p>
          </div>
          <div className="p-8 bg-[#f5f5f5] rounded-[16px] border border-[#e6e6e6]">
            <h2 className="text-[#0a0a0a] font-extrabold text-[18px] mb-2.5">Worldwide Delivery</h2>
            <p className="text-[14px] text-[#525252]">
              Based in Bhanupratappur, Chhattisgarh — delivering across India and worldwide.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
