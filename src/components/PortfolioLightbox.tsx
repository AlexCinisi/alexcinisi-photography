'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { hasPhoto, urlFor } from '@/lib/sanity/image';
import type { PortfolioItem } from '@/components/sections/PortfolioGrid';

export interface PortfolioLightboxProps {
  items: PortfolioItem[];
  startIndex: number;
  onClose: () => void;
}

export default function PortfolioLightbox({ items, startIndex, onClose }: PortfolioLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isOpen, setIsOpen] = useState(false);
  const thumbsRef = useRef<HTMLDivElement>(null);

  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Mount - animate in + lock scroll
  useEffect(() => {
    requestAnimationFrame(() => setIsOpen(true));
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Close with animation
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setTimeout(onClose, 350); // wait fadeOut before unmount
  }, [onClose]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowRight') setCurrentIndex(p => Math.min(p + 1, items.length - 1));
      if (e.key === 'ArrowLeft') setCurrentIndex(p => Math.max(p - 1, 0));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [items.length, handleClose]);

  // Auto-scroll active thumbnail
  useEffect(() => {
    const el = thumbsRef.current?.children[currentIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [currentIndex]);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      // Swipe sinistra → foto successiva
      setCurrentIndex(prev => Math.min(prev + 1, items.length - 1));
    }
    if (isRightSwipe) {
      // Swipe destra → foto precedente
      setCurrentIndex(prev => Math.max(prev - 1, 0));
    }
  };

  return (
    <div 
      className={`lb-overlay ${isOpen ? 'is-open' : ''}`} 
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="lb-header">
        <span className="lb-counter">{currentIndex + 1} / {items.length}</span>
        <button className="lb-close" onClick={handleClose}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <div 
        className="lb-main" 
        onClick={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <button 
          className="lb-arrow lb-prev" 
          onClick={() => setCurrentIndex(p => Math.max(p - 1, 0))}
          disabled={currentIndex === 0}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        
        <div className="lb-image" style={{ aspectRatio: items[currentIndex].ratio || '3/4' }}>
          {hasPhoto(items[currentIndex].image) ? (
            <Image
              src={urlFor(items[currentIndex].image)
                .width(1600)
                .quality(85)
                .auto('format')
                .fit('max')
                .url()}
              alt={items[currentIndex].image.alt || 'Wedding photography by Alex Cinisi'}
              fill
              sizes="65vw"
              style={{ objectFit: 'contain' }}
              priority
            />
          ) : (
            <div style={{ width: '100%', height: '100%', background: '#E8E5E0' }} />
          )}
        </div>

        <button 
          className="lb-arrow lb-next" 
          onClick={() => setCurrentIndex(p => Math.min(p + 1, items.length - 1))}
          disabled={currentIndex === items.length - 1}
        >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>

      <div className="lb-thumbs" ref={thumbsRef}>
        {items.map((item, i) => (
          <div
            key={i}
            className={`lb-thumb ${i === currentIndex ? 'is-active' : ''}`}
            onClick={() => setCurrentIndex(i)}
            style={{ position: 'relative', overflow: 'hidden' }}
          >
            {hasPhoto(item.image) ? (
              <Image
                src={urlFor(item.image).width(120).height(160).quality(75).auto('format').fit('crop').crop('focalpoint').url()}
                alt=""
                fill
                sizes="52px"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', background: '#E8E5E0' }} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
