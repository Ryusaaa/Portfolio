"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Image from "next/image";
import gsap from "gsap";

export interface AccordionGalleryItem {
  image: string;
  label?: string;
  sublabel?: string;
  link?: string;
  alt?: string;
}

export interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  defaultIndex?: number;
  accentColor?: string;
  overlayColor?: string;
  textColor?: string;
  grayscale?: boolean;
  showLabels?: boolean;
  duration?: number;
  ease?: string;
  parallax?: number;
  tilt?: number;
  stagger?: number;
  trigger?: "hover" | "click";
  height?: number;
  gap?: number;
  radius?: number;
  expandRatio?: number;
  orientation?: "horizontal" | "vertical";
  imagePosition?: "center" | "top";
  onItemClick?: (index: number, el: HTMLElement) => void;
  onActiveChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
}

export function AccordionGallery({
  items,
  defaultIndex = 0,
  accentColor = "#b7d12e",
  overlayColor = "#050505",
  textColor = "#d9d3c4",
  grayscale = true,
  showLabels = true,
  duration = 0.6,
  ease = "power3.out",
  parallax = 0.5,
  tilt = 8,
  stagger = 0.06,
  trigger = "hover",
  height = 460,
  gap = 10,
  radius = 0,
  expandRatio = 0.52,
  orientation = "horizontal",
  imagePosition = "center",
  onItemClick,
  onActiveChange,
  className = "",
  style,
}: AccordionGalleryProps) {
  const safeDefault = Math.max(0, Math.min(defaultIndex, Math.max(0, items.length - 1)));
  const [activeIndex, setActiveIndex] = useState<number>(safeDefault);

  const panelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLDivElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const captionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasMountedRef = useRef(false);

  const clampedRatio = Math.max(0.2, Math.min(0.9, expandRatio));
  const isHorizontal = orientation === "horizontal";
  const safeActiveIndex = Math.max(0, Math.min(activeIndex, Math.max(0, items.length - 1)));

  const selectPanel = useCallback(
    (idx: number) => {
      setActiveIndex(idx);
      onActiveChange?.(idx);
    },
    [onActiveChange]
  );

  // GSAP animation for expansion, parallax, 3D tilt & staggered captions
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    const animDur = !hasMountedRef.current || reduceMotion ? 0 : duration;
    hasMountedRef.current = true;

    const count = items.length;
    if (count === 0) return;

    const activeBasis = count === 1 ? 100 : clampedRatio * 100;
    const collapsedBasis = count <= 1 ? 0 : ((1 - clampedRatio) * 100) / (count - 1);

    const panels = panelRefs.current.slice(0, count);
    const mediaEls = mediaRefs.current.slice(0, count);
    const overlays = overlayRefs.current.slice(0, count);
    const bars = barRefs.current.slice(0, count);
    const captions = captionRefs.current.slice(0, count);

    panels.forEach((panel, i) => {
      if (!panel) return;
      const isActive = i === safeActiveIndex;
      const delta = i - safeActiveIndex;
      const tiltDir = delta < 0 ? 1 : -1;
      const tiltDeg = isActive || tilt === 0 ? 0 : tiltDir * tilt;

      gsap.killTweensOf(panel);
      gsap.to(panel, {
        flexBasis: `${isActive ? activeBasis : collapsedBasis}%`,
        rotateY: isHorizontal ? tiltDeg : 0,
        rotateX: !isHorizontal ? -tiltDeg : 0,
        duration: animDur,
        ease,
        overwrite: "auto",
      });

      const media = mediaEls[i];
      if (media) {
        gsap.killTweensOf(media);
        const shift = Math.max(-2, Math.min(2, delta)) * parallax * 6;
        gsap.to(media, {
          xPercent: isHorizontal ? shift : 0,
          yPercent: !isHorizontal ? shift : 0,
          scale: isActive ? 1 : 1.08,
          filter: grayscale
            ? isActive
              ? "grayscale(0%) brightness(1)"
              : "grayscale(100%) brightness(0.72)"
            : isActive
              ? "brightness(1)"
              : "brightness(0.78)",
          duration: animDur,
          ease,
          overwrite: "auto",
        });
      }

      const overlay = overlays[i];
      if (overlay) {
        gsap.killTweensOf(overlay);
        gsap.to(overlay, {
          opacity: isActive ? 0.32 : 0.72,
          duration: animDur,
          ease,
          overwrite: "auto",
        });
      }

      const bar = bars[i];
      if (bar) {
        gsap.killTweensOf(bar);
        gsap.to(bar, {
          scaleX: isActive ? 1 : 0,
          opacity: isActive ? 1 : 0,
          duration: animDur * 0.75,
          delay: isActive ? animDur * 0.12 : 0,
          ease,
          overwrite: "auto",
        });
      }

      const caption = captions[i];
      if (caption) {
        gsap.killTweensOf(caption);
        gsap.to(caption, {
          opacity: isActive ? 1 : 0,
          y: isActive ? 0 : 10,
          duration: animDur * 0.75,
          delay: isActive ? animDur * 0.12 + stagger : 0,
          ease,
          overwrite: "auto",
        });
      }
    });

    return () => {
      panels.forEach((el) => el && gsap.killTweensOf(el));
      mediaEls.forEach((el) => el && gsap.killTweensOf(el));
      overlays.forEach((el) => el && gsap.killTweensOf(el));
      bars.forEach((el) => el && gsap.killTweensOf(el));
      captions.forEach((el) => el && gsap.killTweensOf(el));
    };
  }, [
    safeActiveIndex,
    items.length,
    clampedRatio,
    duration,
    ease,
    parallax,
    tilt,
    stagger,
    grayscale,
    isHorizontal,
  ]);

  const handlePanelClick = (i: number, el: HTMLButtonElement) => {
    if (i !== safeActiveIndex) {
      selectPanel(i);
      if (trigger === "hover") {
        // On touch or direct click on inactive panel, expand first
        return;
      }
      return;
    }
    onItemClick?.(i, el);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
    const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";

    if (e.key === nextKey) {
      e.preventDefault();
      const next = (i + 1) % items.length;
      selectPanel(next);
      panelRefs.current[next]?.focus();
    } else if (e.key === prevKey) {
      e.preventDefault();
      const prev = (i - 1 + items.length) % items.length;
      selectPanel(prev);
      panelRefs.current[prev]?.focus();
    }
  };

  return (
    <div
      role="group"
      aria-label="Screenshot accordion gallery"
      style={{
        height: `${height}px`,
        gap: `${gap}px`,
        perspective: "1200px",
        ...style,
      }}
      className={`flex w-full ${isHorizontal ? "flex-row" : "flex-col"} overflow-hidden ${className}`}
    >
      {items.map((item, i) => {
        const isActive = i === safeActiveIndex;
        const padIndex = String(i + 1).padStart(2, "0");

        return (
          <button
            key={`${item.image}-${i}`}
            ref={(el) => {
              panelRefs.current[i] = el;
            }}
            type="button"
            aria-expanded={isActive}
            aria-label={item.alt ?? item.label ?? `Screenshot ${i + 1}`}
            onMouseEnter={() => {
              if (trigger === "hover") selectPanel(i);
            }}
            onFocus={() => selectPanel(i)}
            onClick={(e) => handlePanelClick(i, e.currentTarget)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            style={{
              borderRadius: `${radius}px`,
              borderColor: isActive ? accentColor : undefined,
              transformStyle: "preserve-3d",
            }}
            className={`cursor-target relative flex-shrink-0 flex-grow-0 overflow-hidden border transition-colors duration-300 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-midnight-500 ${
              isActive ? "cursor-zoom-in" : "border-midnight-700 cursor-pointer"
            }`}
          >
            {/* Inner image with GSAP parallax + grayscale */}
            <div
              ref={(el) => {
                mediaRefs.current[i] = el;
              }}
              className="absolute inset-0 will-change-transform"
            >
              <Image
                src={item.image}
                alt={item.alt ?? item.label ?? `Screenshot ${i + 1}`}
                fill
                sizes={isHorizontal ? "(min-width: 1024px) 55vw, 90vw" : "100vw"}
                className={`object-cover ${imagePosition === "top" ? "object-top" : "object-center"}`}
              />
            </div>

            {/* Legibility gradient overlay */}
            <div
              ref={(el) => {
                overlayRefs.current[i] = el;
              }}
              style={{
                background: `linear-gradient(to top, ${overlayColor} 0%, ${overlayColor}88 35%, transparent 100%)`,
              }}
              className="absolute inset-0 pointer-events-none"
            />

            {/* Collapsed panel frame index */}
            {!isActive && (
              <span
                aria-hidden="true"
                className="absolute top-3 left-3 font-mono text-[10px] tracking-[0.2em] text-archive-paper/80 bg-midnight-950/75 border border-midnight-700 px-1.5 py-0.5 pointer-events-none"
              >
                {padIndex}
              </span>
            )}

            {/* Active panel caption & accent bar */}
            {showLabels && (
              <div className="absolute inset-x-0 bottom-0 p-4 md:p-6 pointer-events-none flex flex-col justify-end">
                <span
                  ref={(el) => {
                    barRefs.current[i] = el;
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="block h-[2px] w-10 origin-left mb-3"
                />
                <div
                  ref={(el) => {
                    captionRefs.current[i] = el;
                  }}
                  className="flex items-end justify-between gap-4"
                >
                  <div className="min-w-0">
                    {item.label && (
                      <p
                        style={{ color: textColor }}
                        className="font-mono text-xs md:text-sm uppercase tracking-[0.2em] truncate"
                      >
                        {item.label}
                      </p>
                    )}
                    {item.sublabel && (
                      <p className="font-sans text-xs text-archive-muted mt-1 truncate">
                        {item.sublabel}
                      </p>
                    )}
                  </div>
                  {onItemClick && (
                    <span
                      style={{ borderColor: accentColor, color: accentColor }}
                      className="flex-shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] border px-2 py-1 bg-midnight-950/80"
                    >
                      Expand ↗
                    </span>
                  )}
                </div>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default AccordionGallery;
