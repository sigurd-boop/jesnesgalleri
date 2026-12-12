import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import ImageGallery from 'react-image-gallery';
import 'react-image-gallery/styles/css/image-gallery.css';

type Floating3DCardProps = {
  title: string;
  description?: string;
  images: string[];
  actionLabel?: string;
  motionTiltEnabled?: boolean;
};

export const Floating3DCard = ({
  title,
  description,
  images,
  actionLabel = 'View gallery',
  motionTiltEnabled = false,
}: Floating3DCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const requestRef = useRef<number | null>(null);

  const normalizedImages = useMemo(() => {
    return images.map((image) => image.trim()).filter(Boolean);
  }, [images]);

  const galleryImages = useMemo(() => {
    return normalizedImages.length
      ? normalizedImages
      : ['https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1080&q=80'];
  }, [normalizedImages]);

  // Transform images for react-image-gallery format with memoization
  const galleryItems = useMemo(
    () =>
      galleryImages.map((image) => ({
        original: image,
        thumbnail: image,
      })),
    [galleryImages],
  );

  // Handle escape key with better cleanup
  useEffect(() => {
    if (!previewOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown, { passive: true });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewOpen]);

  // Keep the hover tilt on mouse/pen only; touch movement is handled by the device sensor.
  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;

    const card = cardRef.current;
    if (!card) return;

    if (requestRef.current !== null) {
      cancelAnimationFrame(requestRef.current);
    }

    requestRef.current = requestAnimationFrame(() => {
      const { left, top, width, height } = card.getBoundingClientRect();
      const x = event.clientX - left;
      const y = event.clientY - top;

      const rotateX = ((y - height / 2) / height) * 15;
      const rotateY = ((x - width / 2) / width) * -15;

      card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
      card.style.willChange = 'transform';
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    if (requestRef.current !== null) {
      cancelAnimationFrame(requestRef.current);
    }

    requestRef.current = requestAnimationFrame(() => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      card.style.willChange = 'auto';
    });
  }, []);

  useEffect(() => {
    if (!motionTiltEnabled) return;

    const card = cardRef.current;
    if (!card) return;

    let initialBeta: number | null = null;
    let initialGamma: number | null = null;
    card.style.transition = 'transform 100ms ease-out';

    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;

      if (initialBeta === null || initialGamma === null) {
        initialBeta = event.beta;
        initialGamma = event.gamma;
        return;
      }

      const clampRotation = (value: number) => Math.max(-8, Math.min(8, value));
      const rotateX = clampRotation((event.beta - initialBeta) * 0.45);
      const rotateY = clampRotation((initialGamma - event.gamma) * 0.45);

      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
      }

      requestRef.current = requestAnimationFrame(() => {
        card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
        card.style.willChange = 'transform';
      });
    };

    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });

    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
      card.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
      card.style.willChange = 'transform';
      card.style.transition = '';
    };
  }, [motionTiltEnabled]);

  const showPreview = useCallback(() => {
    setPreviewOpen(true);
    
    // Scroll modal into view after a brief delay to allow render
    setTimeout(() => {
      modalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }, []);

  const handleBackdropClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setPreviewOpen(false);
    }
  }, []);

  const handleCardKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    showPreview();
  }, [showPreview]);

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  return (
    <>
      <div className="flex w-full justify-center px-2 sm:px-4" style={{ perspective: '1000px' }}>
        <div
          ref={cardRef}
          role="button"
          tabIndex={0}
          aria-label={`${actionLabel}: ${title}`}
          onClick={showPreview}
          onKeyDown={handleCardKeyDown}
          onPointerMove={handlePointerMove}
          onPointerLeave={handleMouseLeave}
          className="group relative w-full rounded-3xl border border-white/40 bg-white/80 p-6 text-left shadow-lg transition-transform duration-300 ease-out dark:border-white/20 dark:bg-[#111111]"
          style={{
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
          }}
        >
          <h2
            className="text-2xl font-semibold text-slate-900 dark:text-white"
            style={{ transform: 'translateZ(50px)' }}
          >
            {title}
          </h2>

          {description ? (
            <p
              className="mt-2 text-sm text-slate-600 dark:text-neutral-300"
              style={{ transform: 'translateZ(60px)' }}
            >
              {description}
            </p>
          ) : null}

          <div className="mt-6 w-full" style={{ transform: 'translateZ(90px)' }}>
            <img
              src={galleryImages[0]}
              alt={title}
              className="h-52 w-full rounded-2xl object-cover shadow-md transition-shadow duration-300 sm:h-64 group-hover:shadow-xl"
              loading="lazy"
              decoding="async"
              style={{
                willChange: 'auto',
                imageRendering: 'crisp-edges',
              }}
            />
          </div>

          <div className="mt-6" style={{ transform: 'translateZ(30px)' }}>
            <span className="inline-flex rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-700 transition group-hover:bg-slate-900 group-hover:text-slate-950 dark:border-white/30 dark:text-white">
              {actionLabel}
            </span>
          </div>
        </div>
      </div>

      {previewOpen ? (
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm p-4"
          onClick={handleBackdropClick}
          style={{
            transform: 'translateZ(0)',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <style>{`
            .image-gallery-slide img {
              max-height: calc(100vh - 120px) !important;
              width: auto !important;
              max-width: 100% !important;
              object-fit: contain !important;
              margin: 0 auto;
              image-rendering: crisp-edges;
            }
            @media (min-width: 640px) {
              .image-gallery-slide img {
                max-height: 80vh !important;
              }
            }
            .image-gallery-content {
              height: 100%;
              display: flex;
              flex-direction: column;
              justify-content: center;
            }
            /* Optimize gallery animations */
            .image-gallery {
              will-change: contents;
            }
          `}</style>

          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className="absolute z-[110] flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/75 text-3xl leading-none text-white shadow-lg transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{
              top: 'max(1rem, env(safe-area-inset-top))',
              right: 'max(1rem, env(safe-area-inset-right))',
            }}
            aria-label="Close image viewer"
            title="Close image viewer"
          >
            ×
          </button>

          <div className="relative w-full h-full sm:h-auto sm:max-h-[90vh] max-w-6xl flex flex-col justify-center">
            {/* Gallery Container */}
            <div className="w-full h-full sm:h-auto rounded-none sm:rounded-xl overflow-hidden flex items-center justify-center">
              <ImageGallery
                items={galleryItems}
                showBullets={true}
                showThumbnails={false}
                showFullscreenButton={false}
                showPlayButton={false}
                additionalClass="w-full"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};