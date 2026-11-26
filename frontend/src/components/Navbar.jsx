import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X, ShieldAlert } from 'lucide-react';
import { visibleCollections } from '../lib/catalogue';

const Navbar = ({ activeSection, setActiveSection, cartCount, onOpenCart, brandSettings }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const brandName = brandSettings?.brandName;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { id: 'home', label: 'Home' },
    ...visibleCollections(brandSettings?.storefront).filter(([id]) => id === 'women' || id === 'men')
      .map(([id, label]) => ({ id, label })),
    { id: 'all-products', label: 'All Products' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];

  const handleNavClick = (sectionId) => {
    setActiveSection(sectionId);
    setMobileMenuOpen(false);
    
    // Smooth scroll down to appropriate content blocks if needed
    const targetElement = document.getElementById(['women', 'men', 'all-products'].includes(sectionId) ? 'catalog' : sectionId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav 
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-500 px-6 md:px-12 py-4 ${
        isScrolled 
          ? 'bg-luxury-black/85 backdrop-blur-md border-b border-luxury-rosegold/10 shadow-lg py-3' 
          : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        
        {/* Brand Logo */}
        <button type="button" aria-label="Home"
          onClick={() => handleNavClick('home')}
          className="min-w-0 flex items-center gap-2 cursor-pointer group text-left"
        >
          <span className="text-lg sm:text-2xl md:text-3xl font-serif font-black tracking-widest text-gold-gradient break-words min-w-0">
            {brandName || <span aria-hidden="true" className="block w-28 h-5 rounded bg-luxury-rosegold/15" />}
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <div className="hidden lg:flex items-center gap-8">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className={`relative font-sans text-xs uppercase tracking-widest font-semibold transition-all duration-300 py-1 hover:text-white ${
                activeSection === link.id 
                  ? 'text-luxury-rosegold font-bold' 
                  : 'text-luxury-champagne/80'
              }`}
            >
              {link.label}
              {activeSection === link.id && (
                <span className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-luxury-gold to-luxury-rosegold animate-pulse"></span>
              )}
            </button>
          ))}
        </div>

        {/* Action Panel: Cart */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {/* Cart Trigger Button */}
          <button
            onClick={onOpenCart}
            aria-label="Open cart"
            className="relative p-2.5 rounded-full border border-luxury-rosegold/10 hover:border-luxury-rosegold/30 hover:bg-luxury-charcoal/50 text-luxury-champagne hover:text-white transition-all duration-300 group"
          >
            <ShoppingBag size={18} className="group-hover:scale-110 transition-transform" />
            
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-gradient-to-r from-luxury-wine to-luxury-rosegold text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 border border-luxury-black animate-pulse shadow-md shadow-luxury-wine/50">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle Button */}
          <button aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2.5 rounded-full border border-luxury-rosegold/10 text-luxury-champagne hover:text-white transition-all duration-300"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation Panel */}
      <div inert={!mobileMenuOpen ? '' : undefined} aria-hidden={!mobileMenuOpen}
        className={`fixed inset-y-0 right-0 w-[min(20rem,88vw)] overflow-y-auto bg-luxury-black/98 backdrop-blur-xl border-l border-luxury-rosegold/10 z-40 transform transition-transform duration-300 ease-out shadow-2xl p-6 flex flex-col justify-between ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="mt-16 flex flex-col gap-6">
          <div className="pb-4 border-b border-luxury-rosegold/10 flex justify-between items-center">
            <span className="font-serif tracking-widest text-lg font-bold text-gold-gradient">NAVIGATE</span>
            <button type="button" aria-label="Dismiss navigation" className="p-2" onClick={() => setMobileMenuOpen(false)}><X size={18} /></button>
          </div>
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className={`font-sans text-sm uppercase tracking-widest text-left py-2 font-medium transition-all ${
                activeSection === link.id 
                  ? 'text-luxury-rosegold pl-4 border-l border-luxury-rosegold font-bold' 
                  : 'text-luxury-champagne/70 pl-0 hover:text-white hover:pl-2'
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>

        <div className="border-t border-luxury-rosegold/10 pt-6">
          <p className="text-[10px] text-luxury-champagne/40 uppercase tracking-widest text-center">
            {brandName} © 2026
          </p>
        </div>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden"
        />
      )}
    </nav>
  );
};

export default Navbar;
