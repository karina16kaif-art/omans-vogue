import React from 'react';
import { Send, ArrowDown } from 'lucide-react';
import StoreImage from './StoreImage';
import { heroWidths } from '../lib/store-images';

const Hero = ({ onExploreClick, brandSettings: settings, settingsError, onRetry }) => {
  const frameClass = 'hero-frame relative w-full overflow-hidden flex items-center justify-center bg-luxury-black';
  const exploreButton = (
    <button type="button" onClick={onExploreClick}
      className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-luxury-wine to-luxury-rosegold text-white text-xs uppercase tracking-widest font-bold rounded-none border border-luxury-rosegold/30 transition-all duration-300 transform hover:scale-[1.03] hover:shadow-[0_0_25px_rgba(183,110,121,0.4)] btn-shimmer group">
      <span className="flex items-center justify-center gap-2">
        Explore Collections
        <ArrowDown size={12} className="group-hover:translate-y-0.5 transition-transform" />
      </span>
    </button>
  );
  if (!settings) return (
    <section id="home" className={frameClass}>
      <div key="store-placeholder" className="absolute inset-0 grid content-center justify-items-center gap-6 px-5 text-center">
        <p role={settingsError ? 'alert' : 'status'} className="text-sm text-luxury-champagne">
          {settingsError ? 'Store details could not be loaded.' : 'Loading store details…'}
          {settingsError && <> <button type="button" onClick={() => onRetry()} className="underline">Retry store details</button></>}
        </p>
        <div>{exploreButton}</div>
      </div>
    </section>
  );

  const supportNumber = settings?.storefront?.contact?.whatsapp || settings?.whatsappNumber;
  
  const handleWhatsAppChat = () => {
    const text = encodeURIComponent(
      `Hello ${settings.brandName}! I am visiting your virtual luxury store and would like to seek fragrance recommendations for my personal inner growth. Please guide me through your collections!`
    );
    window.open(`https://wa.me/${supportNumber.replace(/\D/g, '')}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="home" className={frameClass}>
      
      {/* Cinematic Background Layer */}
      {settings.heroBackgroundImage && <div className="absolute inset-0 z-0 select-none pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-t from-luxury-black via-luxury-black/40 to-transparent z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-luxury-black via-transparent to-luxury-black/30 z-10" />
        <StoreImage image={settings.heroBackgroundImage} webp={settings.heroBackgroundWebp}
          widths={heroWidths} sizes="100vw" eager
          className="w-full h-full object-cover object-center" />
      </div>}

      {/* Floating Sparkles and Orbs Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none mix-blend-screen opacity-65">
        <div className="absolute inset-0 hero-light" />
      </div>

      {/* Front-Facing Content Wrapper */}
      <div key="hero-content" className="relative z-20 min-w-0 w-full max-w-5xl mx-auto px-5 sm:px-6 text-center flex flex-col items-center justify-center py-24">
        
        {/* Subtle Luxury Subtitle */}
        {settings.heroEyebrow && <div className="mb-4 md:mb-6 overflow-hidden">
          <span className="inline-block text-[10px] md:text-xs tracking-[0.4em] uppercase font-bold text-luxury-rosegold">
            {settings.heroEyebrow}
          </span>
        </div>}

        {/* Major Editorial Headline */}
        <h1 className="font-serif text-[clamp(1.8rem,7.8vw,6rem)] tracking-widest uppercase mb-6 leading-tight break-words max-w-full">
          <span className="block text-white opacity-95">{settings.heroHeadlinePrefix}</span>
          <span className="block text-gold-gradient font-black mt-2 filter drop-shadow-[0_2px_15px_rgba(212,175,55,0.2)]">
            {settings.brandName || 'Fragrance shop'}
          </span>
        </h1>

        {/* Emotionally Charged Philosophy Text */}
        {settings.heroSubtitle && <div className="max-w-2xl mb-7 sm:mb-10 flex items-center">
          <p className="font-sans text-sm sm:text-base md:text-lg text-luxury-champagne/80 font-light tracking-wide leading-relaxed">
            {settings.heroSubtitle}
          </p>
        </div>}

        {/* CTA Button Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-5 justify-center w-full max-w-md">
          {/* Action 1: Catalog Scroll */}
          {exploreButton}

          {/* Action 2: Direct WhatsApp consultation */}
          {supportNumber && <button
            onClick={handleWhatsAppChat}
            className="w-full sm:w-auto px-8 py-4 bg-transparent text-luxury-gold text-xs uppercase tracking-widest font-bold rounded-none border border-luxury-gold/40 hover:border-luxury-gold hover:bg-luxury-gold/5 transition-all duration-300 transform hover:scale-[1.03]"
          >
            <span className="flex items-center justify-center gap-2">
              Chat on WhatsApp
              <Send size={12} />
            </span>
          </button>}
        </div>

        {/* Scrolling Indicator */}
        <button type="button"
          onClick={onExploreClick}
          className="absolute bottom-6 cursor-pointer flex flex-col items-center gap-2 opacity-60 hover:opacity-100 transition-opacity"
        >
          <span className="text-[9px] uppercase tracking-[0.3em] font-semibold text-luxury-champagne/70">Scroll To Explore</span>
          <ArrowDown size={14} className="text-luxury-rosegold" />
        </button>

      </div>

    </section>
  );
};

export default Hero;
