"use client";

import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Image from "next/image";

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

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (!mq) return () => {};
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

const ARCHIVE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export function AccordionGallery({
  items,
  defaultIndex = 0,
  accentColor = "#b7d12e",
  overlayColor = "#050505",
  textColor = "#d9d3c4",
  grayscale = true,
  showLabels = true,
  duration = 0.5,
  parallax = 0.45,
  tilt = 0,
  stagger = 0.05,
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

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );

  const count = items.length;
  const clampedRatio = Math.max(0.2, Math.min(0.9, expandRatio));
  const isHorizontal = orientation === "horizontal";
  const safeActiveIndex = Math.max(0, Math.min(activeIndex, Math.max(0, count - 1)));

  // Active weight relative to 1 for each collapsed panel so flex-grow animates smoothly on compositor/layout
  const activeWeight = count <= 1 ? 1 : (clampedRatio / (1 - clampedRatio)) * (count - 1);
  const animMs = reducedMotion ? 0 : Math.round(Math.max(0.1, duration) * 1000);
  const captionMs = reducedMotion ? 0 : Math.round(Math.max(0.1, duration * 0.72) * 1000);
  const staggerMs = reducedMotion ? 0 : Math.round(Math.max(0, stagger) * 1000);

  const selectPanel = useCallback(
    (idx: number) => {
      if (idx === safeActiveIndex) return;
      setActiveIndex(idx);
      onActiveChange?.(idx);
    },
    [safeActiveIndex, onActiveChange]
  );

  const handlePanelClick = (i: number, el: HTMLButtonElement) => {
    if (i !== safeActiveIndex) {
      selectPanel(i);
      return;
    }
    onItemClick?.(i, el);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    if (count <= 1) return;
    const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
    const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";

    if (e.key === nextKey) {
      e.preventDefault();
      const next = (i + 1) % count;
      selectPanel(next);
      panelRefs.current[next]?.focus();
    } else if (e.key === prevKey) {
      e.preventDefault();
      const prev = (i - 1 + count) % count;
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
        ...(tilt > 0 ? { perspective: "1200px" } : undefined),
        ...style,
      }}
      className={`flex w-full ${isHorizontal ? "flex-row" : "flex-col"} overflow-hidden ${className}`}
    >
      {items.map((item, i) => {
        const isActive = i === safeActiveIndex;
        const padIndex = String(i + 1).padStart(2, "0");
        const delta = i - safeActiveIndex;
        const shiftPct = Math.max(-2, Math.min(2, delta)) * parallax * 4;
        const tiltDeg = isActive || tilt <= 0 ? 0 : (delta < 0 ? 1 : -1) * tilt;

        const mediaTransform = isHorizontal
          ? `translate3d(${shiftPct}%, 0, 0) scale(${isActive ? 1 : 1.06})`
          : `translate3d(0, ${shiftPct}%, 0) scale(${isActive ? 1 : 1.06})`;

        const panelTilt =
          tilt > 0
            ? isHorizontal
              ? `rotateY(${tiltDeg}deg)`
              : `rotateX(${-tiltDeg}deg)`
            : undefined;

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
              flexGrow: isActive ? activeWeight : 1,
              flexShrink: 1,
              flexBasis: 0,
              minWidth: isHorizontal ? "44px" : undefined,
              minHeight: !isHorizontal ? "44px" : undefined,
              borderRadius: `${radius}px`,
              borderColor: isActive ? accentColor : undefined,
              contain: "layout paint style",
              transform: panelTilt,
              transitionProperty: tilt > 0 ? "flex-grow, border-color, transform" : "flex-grow, border-color",
              transitionDuration: `${animMs}ms`,
              transitionTimingFunction: ARCHIVE_EASE,
            }}
            className={`cursor-target relative overflow-hidden border text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-midnight-500 ${
              isActive ? "cursor-zoom-in" : "border-midnight-700 cursor-pointer"
            }`}
          >
            {/* Inner image with GPU transform-only parallax */}
            <div
              style={{
                transform: mediaTransform,
                transitionProperty: "transform",
                transitionDuration: `${animMs}ms`,
                transitionTimingFunction: ARCHIVE_EASE,
              }}
              className="absolute inset-0"
            >
              <Image
                src={item.image}
                alt={item.alt ?? item.label ?? `Screenshot ${i + 1}`}
                fill
                quality={70}
                decoding="async"
                priority={i === safeDefault}
                sizes={
                  isHorizontal
                    ? "(min-width: 1280px) 640px, (min-width: 768px) 52vw, 92vw"
                    : "92vw"
                }
                className={`object-cover ${imagePosition === "top" ? "object-top" : "object-center"} ${
                  grayscale && !isActive ? "grayscale brightness-75" : ""
                }`}
              />
            </div>

            {/* Legibility gradient overlay (composited opacity only) */}
            <div
              style={{
                background: `linear-gradient(to top, ${overlayColor} 0%, ${overlayColor}88 35%, transparent 100%)`,
                opacity: isActive ? 0.28 : 0.68,
                transitionProperty: "opacity",
                transitionDuration: `${animMs}ms`,
                transitionTimingFunction: ARCHIVE_EASE,
              }}
              className="absolute inset-0 pointer-events-none"
            />

            {/* Collapsed panel frame index */}
            {!isActive && (
              <span
                aria-hidden="true"
                className="absolute top-3 left-3 font-mono text-[10px] tracking-[0.2em] text-archive-paper/80 bg-midnight-950/80 border border-midnight-700 px-1.5 py-0.5 pointer-events-none"
              >
                {padIndex}
              </span>
            )}

            {/* Active panel caption & accent bar */}
            {showLabels && (
              <div className="absolute inset-x-0 bottom-0 p-4 md:p-6 pointer-events-none flex flex-col justify-end">
                <span
                  style={{
                    backgroundColor: accentColor,
                    transform: isActive ? "scaleX(1)" : "scaleX(0)",
                    opacity: isActive ? 1 : 0,
                    transitionProperty: "transform, opacity",
                    transitionDuration: `${captionMs}ms`,
                    transitionDelay: isActive ? `${Math.round(animMs * 0.12)}ms` : "0ms",
                    transitionTimingFunction: ARCHIVE_EASE,
                  }}
                  className="block h-[2px] w-10 origin-left mb-3"
                />
                <div
                  style={{
                    opacity: isActive ? 1 : 0,
                    transform: isActive ? "translate3d(0, 0, 0)" : "translate3d(0, 10px, 0)",
                    transitionProperty: "transform, opacity",
                    transitionDuration: `${captionMs}ms`,
                    transitionDelay: isActive ? `${Math.round(animMs * 0.12) + staggerMs}ms` : "0ms",
                    transitionTimingFunction: ARCHIVE_EASE,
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
                      className="flex-shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] border px-2 py-1 bg-midnight-950/85"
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
