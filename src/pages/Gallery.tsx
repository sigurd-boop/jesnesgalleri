import { useEffect, useMemo, useState, useRef } from 'react';
import { Eyebrow, Surface } from '../components/Bits';
import { Floating3DCard } from '../components/Floating3DCard';
import { cn } from '../lib/cn';
import {
  galleryCategories,
  subscribeToGalleryItems,
  type GalleryCategory,
  type GalleryItem,
} from '../lib/galleryRepository';
import ZoomParallax, { type ZoomParallaxImage } from '../components/ui/ZoomParallax';



type ItemsByCategory = Record<GalleryCategory, GalleryItem[]>;

const PROJECT_BATCH = 6;
const MAX_PARALLAX_SHOTS = 7;
const galleryFilterOptions = [
  { key: 'commercial', label: 'Commission' },
  { key: 'collection', label: 'Collection' },
  { key: 'studio', label: 'Studio' },
] as const;

type GalleryFilterKey = (typeof galleryFilterOptions)[number]['key'];

type ParallaxImage = ZoomParallaxImage & { id: string };
type DeviceOrientationConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};

const GalleryPage = () => {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<GalleryFilterKey>('commercial');
  const [projectVisible, setProjectVisible] = useState(PROJECT_BATCH);
  const [parallaxReady, setParallaxReady] = useState(false);
  const [motionTiltEnabled, setMotionTiltEnabled] = useState(false);
  const [motionTiltMessage, setMotionTiltMessage] = useState('');
  const observerTargetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeToGalleryItems(
      (nextItems) => {
        setItems(nextItems);
        setLoading(false);
      },
      (subscribeError) => {
        console.error('Unable to fetch gallery items from backend', subscribeError);
        setLoading(false);
      },
    );

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    setProjectVisible(PROJECT_BATCH);
  }, [activeFilter]);

  const toggleMotionTilt = async () => {
    if (motionTiltEnabled) {
      setMotionTiltEnabled(false);
      setMotionTiltMessage('Phone tilt is off.');
      return;
    }

    if (typeof window.DeviceOrientationEvent === 'undefined') {
      setMotionTiltMessage('Motion tilt is not supported by this browser.');
      return;
    }

    const orientationConstructor = window.DeviceOrientationEvent as DeviceOrientationConstructor;

    try {
      if (typeof orientationConstructor.requestPermission === 'function') {
        const permission = await orientationConstructor.requestPermission();
        if (permission !== 'granted') {
          setMotionTiltMessage('Motion access was not granted.');
          return;
        }
      }

      setMotionTiltEnabled(true);
      setMotionTiltMessage('Tilt your phone gently to move the cards.');
    } catch (error) {
      console.error('Unable to request motion sensor access', error);
      setMotionTiltMessage('Motion access failed. Check your browser settings.');
    }
  };

  const itemsByCategory = useMemo<ItemsByCategory>(() => {
    const base: ItemsByCategory = {
      commercial: [],
      collection: [],
      studio: [],
    };

    galleryCategories.forEach((category) => {
      base[category] = items.filter((item) => item.category === category);
    });

    return base;
  }, [items]);

  const commercialPosts = itemsByCategory.commercial;
  const collectionPosts = itemsByCategory.collection;
  const studioPosts = itemsByCategory.studio;

  const buildCardsFromItems = (source: GalleryItem[]) =>
    source.map((item) => {
      const shots = item.galleryShots?.length ? item.galleryShots : (item.imageUrl ? [item.imageUrl] : []);
      return {
        id: item.id ?? item.title,
        title: item.title,
        description: item.description,
        image: shots[0],
        images: shots,
      };
    });

  const filteredCards = useMemo(() => {
    if (activeFilter === 'commercial') {
      return buildCardsFromItems(commercialPosts);
    }

    if (activeFilter === 'collection') {
      return buildCardsFromItems(collectionPosts);
    }

    if (activeFilter === 'studio') {
      return buildCardsFromItems(studioPosts);
    }

    return buildCardsFromItems(commercialPosts);
  }, [activeFilter, commercialPosts, collectionPosts, studioPosts]);

  const parallaxImages = useMemo<ParallaxImage[]>(() => {
    const prioritized = items.filter((item) => galleryCategories.includes(item.category));
    const derived = prioritized.flatMap((item) => {
      const shots = item.galleryShots?.length ? item.galleryShots : (item.imageUrl ? [item.imageUrl] : []);
      return shots.map((shot, shotIndex) => ({
        id: `${item.id ?? item.title}-${shotIndex}`,
        src: shot,
        alt: item.title ? `${item.title} shot ${shotIndex + 1}` : 'Jesné gallery piece',
      }));
    });

    const limited = derived.slice(0, MAX_PARALLAX_SHOTS);
    
    // Add high quality version ONLY for the center image (index 0) which gets the most zoom
    return limited.map((img, index) => {
      if (index === 0 && img.src) {
        return {
          ...img,
          highQualitySrc: `${img.src}${img.src.includes('?') ? '&' : '?'}w=2400&q=98`,
        };
      }
      return img;
    });
  }, [items]);

  // Intersection Observer for infinite scroll - set up after filteredCards is defined
  useEffect(() => {
    const target = observerTargetRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        // When the observer target comes into view, load more items
        if (entry.isIntersecting && projectVisible < filteredCards.length) {
          setProjectVisible((prev) => Math.min(prev + PROJECT_BATCH, filteredCards.length));
        }
      },
      { threshold: 0.2 }, // Trigger when 20% of the element is visible
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [projectVisible, filteredCards.length]);

  const visibleCards = filteredCards.slice(0, projectVisible);

  // The intro text waits until the parallax images are loaded and showing.
  // If there is nothing to show, it appears as soon as loading ends.
  const introVisible = parallaxReady || (!loading && parallaxImages.length === 0);

  return (
    <div className="space-y-16 -mt-10 sm:mt-0">
      <section
        className={cn(
          'space-y-8 pt-0 pb-2 sm:pt-4 sm:pb-4 transition-all duration-1000 ease-out motion-reduce:transition-none',
          introVisible ? 'translate-y-0 opacity-100 delay-500' : 'translate-y-3 opacity-0',
        )}
      >
        <div className="mx-auto max-w-5xl space-y-4 px-4 text-center sm:px-6">
          <Eyebrow>gallery</Eyebrow>
          <p className="mx-auto max-w-4xl text-balance text-2xl font-semibold leading-relaxed tracking-tight bg-gradient-to-r from-[#f1f1f1] via-[#8a8a8a] to-[#e5e5e5] bg-clip-text text-transparent sm:text-3xl">
            More than a hundred projects delivered, each documented in 4k film, from the first blast to the last line.
          </p>
          <p className="mt-8 text-xs font-medium uppercase tracking-[0.3em] text-slate-500">
            Scroll to explore
            <span aria-hidden="true" className="ml-2 inline-block motion-safe:animate-bounce">
              ↓
            </span>
          </p>
        </div>
      </section>

      <section className="space-y-8 pt-5 pb-6 sm:pt-8 lg:pt-11 lg:pb-12">
        <div className="hidden sm:block">
          <div className="relative left-1/2 w-screen -translate-x-1/2 transform">
            <ZoomParallax
              images={parallaxImages}
              height={160}
              onReady={() => setParallaxReady(true)}
            />
          </div>
        </div>
        <div className="sm:hidden">
          <div className="relative left-1/2 w-screen -translate-x-1/2 transform">
            <ZoomParallax
              images={parallaxImages}
              height={140}
              onReady={() => setParallaxReady(true)}
            />
          </div>
        </div>
      </section>

      <section id="projects" className="space-y-8 pt-0 animate-fade-in-up">
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 sm:gap-4">
            {galleryFilterOptions.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFilter(key)}
                className={cn(
                  'rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.25em] transition sm:text-sm',
                  activeFilter === key
                    ? 'bg-slate-900 text-slate-950 shadow-lg shadow-black/20'
                    : 'border border-slate-300 text-slate-600 hover:border-slate-600 hover:text-slate-900',
                )}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void toggleMotionTilt()}
              aria-pressed={motionTiltEnabled}
              className={cn(
                'rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.25em] transition sm:text-sm',
                motionTiltEnabled
                  ? 'bg-slate-900 text-slate-950 shadow-lg shadow-black/20'
                  : 'border border-slate-300 text-slate-600 hover:border-slate-600 hover:text-slate-900',
              )}
            >
              {motionTiltEnabled ? 'Phone tilt on' : 'Enable motion tilt'}
            </button>
          </div>
          {motionTiltMessage && (
            <p className="text-xs text-slate-500" aria-live="polite">
              {motionTiltMessage}
            </p>
          )}
        </div>

        {loading ? (
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-96 animate-pulse rounded-3xl bg-slate-200/50 border border-slate-200"
              />
            ))}
          </div>
        ) : visibleCards.length ? (
          <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {visibleCards.map((card) => (
              <Floating3DCard
                key={card.id}
                title={card.title}
                description={card.description}
                images={card.images}
                motionTiltEnabled={motionTiltEnabled}
                actionLabel={
                  activeFilter === 'commercial'
                    ? 'Preview commission'
                    : activeFilter === 'studio'
                      ? 'Preview study'
                      : 'Preview shots'
                }
              />
            ))}
          </div>
        ) : (
          <Surface variant="subtle" className="border-dashed text-sm text-slate-500">
            No entries in this category yet.
          </Surface>
        )}

        {/* Infinite scroll observer target */}
        <div ref={observerTargetRef} className="h-4" aria-hidden="true" />
      </section>
    </div>
  );
};

export default GalleryPage;
