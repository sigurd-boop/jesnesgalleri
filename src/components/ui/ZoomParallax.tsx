import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { cn } from '../../lib/cn';

export type ZoomParallaxImage = {
  id?: string;
  src: string;
  alt?: string;
  highQualitySrc?: string; // High quality version for the main image
};

type Layout = { box: CSSProperties; scale: number; mobileScale: number };

// Index 0 is the hero image in the centre. It scales to 4x of 25vw/25vh so it
// ends up exactly full-screen. The others sit around it and get pushed off-screen.
const LAYOUTS: Layout[] = [
  { box: {}, scale: 4, mobileScale: 4 },
  { box: { top: '-30vh', left: '5vw', height: '30vh', width: '35vw' }, scale: 4.1, mobileScale: 3.8 },
  { box: { top: '-10vh', left: '-25vw', height: '45vh', width: '20vw' }, scale: 4.8, mobileScale: 4.2 },
  { box: { left: '27.5vw', height: '25vh', width: '25vw' }, scale: 4.1, mobileScale: 3.8 },
  { box: { top: '27.5vh', left: '5vw', height: '25vh', width: '20vw' }, scale: 4.8, mobileScale: 4.2 },
  { box: { top: '27.5vh', left: '-22.5vw', height: '25vh', width: '30vw' }, scale: 5.4, mobileScale: 4.8 },
  { box: { top: '22.5vh', left: '25vw', height: '15vh', width: '15vw' }, scale: 4.1, mobileScale: 3.8 },
];

const BASE_RADIUS = 28; // px, corner radius of the images at rest
const ZOOM_END = 0.8; // the zoom finishes here; the remaining scroll is a calm "hold"

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const displaySrc = (img: ZoomParallaxImage, index: number) =>
  (index === 0 && img.highQualitySrc ? img.highQualitySrc : img.src) || '/placeholder.svg';

type LayerProps = {
  image: ZoomParallaxImage;
  index: number;
  imageKey: string;
  zoom: MotionValue<number>;
  isMobile: boolean;
  ready: boolean;
  reduceMotion: boolean;
  onImageReady: (imageKey: string) => void;
};

const ParallaxLayer = ({
  image,
  index,
  imageKey,
  zoom,
  isMobile,
  ready,
  reduceMotion,
  onImageReady,
}: LayerProps) => {
  const layout = LAYOUTS[index % LAYOUTS.length];
  const isHero = index === 0;
  const target = isMobile ? layout.mobileScale : layout.scale;

  const scale = useTransform(zoom, [0, 1], [1, target]);

  // The surrounding images fade out as they leave the screen, and fade back in
  // softly on the way up, so nothing pops in from the edges.
  const opacity = useTransform(zoom, [0.45, 0.9], [1, isHero ? 1 : 0]);

  // The hero image's corners go from rounded to sharp as it fills the screen.
  // Divided by the current scale so the radius you see changes evenly.
  const borderRadius = useTransform(zoom, (z) => {
    const visible = isHero ? BASE_RADIUS * (1 - Math.min(z / 0.92, 1)) : BASE_RADIUS;
    return `${visible / (1 + (target - 1) * z)}px`;
  });

  return (
    <motion.div
      style={{ scale, opacity }}
      className="absolute inset-0 flex items-center justify-center"
    >
      <motion.div
        className={cn(
          'relative h-[25vh] w-[25vw] overflow-hidden',
          isHero ? 'shadow-2xl shadow-black/30' : 'shadow-xl shadow-black/25',
        )}
        style={{ ...layout.box, borderRadius }}
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.92 }}
        animate={
          ready
            ? reduceMotion
              ? { opacity: 1 }
              : { opacity: 1, y: 0, scale: 1 }
            : undefined
        }
        transition={{
          duration: reduceMotion ? 0.3 : 1.1,
          ease: [0.22, 1, 0.36, 1],
          // Hero first, then the rest ripple outward.
          delay: reduceMotion ? 0 : isHero ? 0 : 0.15 + index * 0.07,
        }}
      >
        <img
          src={displaySrc(image, index)}
          alt={image.alt || 'Jesné gallery parallax'}
          className="h-full w-full object-cover"
          loading={isHero ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={isHero ? 'high' : 'auto'}
          draggable={false}
          onLoad={() => onImageReady(imageKey)}
          onError={() => onImageReady(imageKey)}
        />
      </motion.div>
    </motion.div>
  );
};

const ZoomParallax = ({
  images,
  className,
  height = 200,
  mobileHeight = 140,
  onReady,
}: {
  images: ZoomParallaxImage[];
  className?: string;
  height?: number;
  mobileHeight?: number;
  /** Called once every image has loaded and the entrance animation has started. */
  onReady?: () => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === 'undefined' ? 1024 : window.innerWidth,
  );
  const [loadState, setLoadState] = useState<{ key: string; loaded: Set<string> }>({
    key: '',
    loaded: new Set(),
  });

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const imageSources = useMemo(() => images.map(displaySrc), [images]);
  const imageKeys = useMemo(
    () => images.map((image, index) => `${image.id ?? image.src}-${index}`),
    [images],
  );
  const sourceKey = useMemo(
    () => imageSources.map((src, index) => `${imageKeys[index]}:${src}`).join('|'),
    [imageKeys, imageSources],
  );

  const onImageReady = useCallback(
    (imageKey: string) => {
      setLoadState((current) => {
        const loaded = current.key === sourceKey ? current.loaded : new Set<string>();
        if (loaded.has(imageKey)) return current;

        const nextLoaded = new Set(loaded);
        nextLoaded.add(imageKey);
        return { key: sourceKey, loaded: nextLoaded };
      });
    },
    [sourceKey],
  );

  const ready =
    sourceKey.length > 0 &&
    loadState.key === sourceKey &&
    imageKeys.every((imageKey) => loadState.loaded.has(imageKey));
  const readyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || readyKeyRef.current === sourceKey) return;
    readyKeyRef.current = sourceKey;
    onReadyRef.current?.();
  }, [ready, sourceKey]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => setViewportWidth(window.innerWidth), 150);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const isMobile = viewportWidth < 640;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // A light spring: it smooths out mouse-wheel steps but stays close to the
  // scroll position, so scrolling back up doesn't leave the zoom behind.
  const smoothed = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 34,
    mass: 0.35,
    restDelta: 0.0005,
  });

  // The zoom completes at ZOOM_END, so the image sits full-screen for a moment
  // before the section scrolls away, and when scrolling back the zoom-out starts
  // only after the section has stuck in place.
  const zoom = useTransform(smoothed, [0, ZOOM_END], [0, 1], {
    clamp: true,
    ease: easeInOutCubic,
  });

  return (
    <div
      ref={containerRef}
      className={cn('relative', className)}
      style={{ height: `${isMobile ? mobileHeight : height}vh` }}
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {images.map((image, index) => (
          <ParallaxLayer
            key={image.id ?? image.src}
            image={image}
            index={index}
            imageKey={imageKeys[index]}
            zoom={zoom}
            isMobile={isMobile}
            ready={ready}
            reduceMotion={reduceMotion}
            onImageReady={onImageReady}
          />
        ))}
      </div>
    </div>
  );
};

export default ZoomParallax;
