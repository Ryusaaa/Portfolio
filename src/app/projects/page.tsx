"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PROJECTS_DATA } from "@/lib/data";
import { ArchiveTabs, type ArchiveTab } from "@/components/ui/archive-tabs";
import { PixelCorners } from "@/components/ui/pixel-details";
import { AsciiRule } from "@/components/effects/ascii-ornaments";
import { LiquidDrag, type LiquidDragItem } from "@/components/reactbits/liquid-drag";
import { Magnet } from "@/components/magnetic-cta";
import { TransitionLink } from "@/components/transition/transition-link";
import { useTheme } from "@/components/theme-provider";
import { EASE } from "@/lib/motion";

type CategoryFilter = "all" | "web" | "mobile" | "game";

export default function ProjectsPage() {
  const { theme } = useTheme();
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSettled, setIsSettled] = useState(true);

  const tabs: ArchiveTab<CategoryFilter>[] = useMemo(
    () => [
      { id: "all", label: "All", count: PROJECTS_DATA.length },
      {
        id: "web",
        label: "Web & Systems",
        count: PROJECTS_DATA.filter((p) => p.type === "Web Development").length,
      },
      {
        id: "mobile",
        label: "Mobile App",
        count: PROJECTS_DATA.filter((p) => p.type === "Mobile App").length,
      },
      {
        id: "game",
        label: "Game Dev",
        count: PROJECTS_DATA.filter((p) => p.type === "Game Development").length,
      },
    ],
    []
  );

  const filtered = useMemo(() => {
    if (filter === "web") return PROJECTS_DATA.filter((p) => p.type === "Web Development");
    if (filter === "mobile") return PROJECTS_DATA.filter((p) => p.type === "Mobile App");
    if (filter === "game") return PROJECTS_DATA.filter((p) => p.type === "Game Development");
    return PROJECTS_DATA;
  }, [filter]);

  const handleFilterChange = useCallback((nextFilter: CategoryFilter) => {
    setFilter(nextFilter);
    setActiveIndex(0);
    setIsSettled(true);
  }, []);

  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));
  const activeProject = filtered[safeIndex];
  const activeGlobalIdx = activeProject
    ? PROJECTS_DATA.findIndex((p) => p.slug === activeProject.slug)
    : -1;

  const liquidItems: LiquidDragItem[] = useMemo(() => {
    const isLight = theme === "light";
    const surfaces = isLight ? ["#e7e2d8", "#dcd6c9"] : ["#050505", "#0e130f"];
    const fg = isLight ? "#141813" : "#d9d3c4";

    return filtered.map((project, idx) => {
      const globalIdx = PROJECTS_DATA.findIndex((p) => p.slug === project.slug);
      return {
        title: project.title,
        image: project.image,
        alt: `${project.title} preview`,
        badge: `P${String(globalIdx + 1).padStart(2, "0")}`,
        subtitle: `${project.type} · ${project.year}`,
        background: surfaces[idx % surfaces.length],
        color: fg,
      };
    });
  }, [filtered, theme]);

  return (
    <div className="min-h-screen bg-midnight-950 pt-24 pb-24">
      <div className="container mx-auto px-6">
        {/* Page Header */}
        <header className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <span className="font-pixel text-[9px] text-midnight-500 border border-midnight-700 px-2 py-1 bg-midnight-900">
              ARCHIVE // PROJECTS
            </span>
            <span className="coord-label">{String(PROJECTS_DATA.length).padStart(2, "0")} RECORDS</span>
          </div>
          <h1 className="font-display font-bold text-5xl md:text-7xl uppercase tracking-tight text-archive-paper mb-4">
            Project <span className="text-midnight-500">Catalogue</span>
          </h1>
          <p className="text-archive-muted text-base md:text-lg max-w-2xl font-sans leading-relaxed mb-8">
            Documented web platforms, backend systems, mobile apps, and multiplayer experiments built across
            personal projects, training, and professional placements.
          </p>

          <ArchiveTabs
            tabs={tabs}
            activeId={filter}
            onChange={handleFilterChange}
            layoutId="projects-filter-tabs"
            ariaLabel="Filter projects by discipline"
          />
        </header>

        <AsciiRule label="LIQUID SELECTOR" className="mb-10 px-0!" />

        {filtered.length === 0 || !activeProject ? (
          <div className="border border-midnight-700 bg-midnight-900/40 p-12 text-center">
            <p className="font-pixel text-[10px] text-midnight-500 mb-3">0 RECORDS</p>
            <p className="text-archive-muted text-sm font-sans">
              No projects matched this filter.
            </p>
          </div>
        ) : (
          <section
            aria-label="Interactive project selector"
            className="border border-midnight-700 bg-midnight-900/40 relative"
          >
            <PixelCorners size="md" />

            {/* Top HUD strip */}
            <div className="border-b border-midnight-700/80 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-pixel text-[8px] text-archive-paper bg-midnight-950 border border-midnight-700 px-2 py-1">
                  P{String(activeGlobalIdx + 1).padStart(2, "0")} /{" "}
                  {String(PROJECTS_DATA.length).padStart(2, "0")}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-midnight-300">
                  {activeProject.type} · {activeProject.year}
                </span>
              </div>
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.2em] ${
                  isSettled ? "text-midnight-300" : "text-midnight-500"
                }`}
              >
                {isSettled ? "Drag / Swipe or use arrows" : "Dragging..."}
              </span>
            </div>

            {/* Liquid Drag Stage */}
            <div className="relative h-[430px] sm:h-[500px] md:h-[580px] overflow-hidden">
              <LiquidDrag
                key={filter}
                items={liquidItems}
                activeIndex={safeIndex}
                onIndexChange={setActiveIndex}
                onSettledChange={setIsSettled}
                loop={filtered.length > 1}
                showArrows={filtered.length > 1}
                duration={1.15}
                maxDpr={1.25}
                distortion={1.05}
                dispersion={1.15}
                shine={1.0}
                dragSensitivity={0.85}
                fontFamily="Clash Display, Arial Black, Arial, sans-serif"
                fontWeight={700}
                ariaLabel="Interactive project showcase carousel"
                className="w-full h-full"
              />

              {/* Detail Button shown when settled on a project */}
              <div className="pointer-events-none absolute inset-x-0 bottom-5 md:bottom-7 z-20 flex justify-center px-4">
                <AnimatePresence>
                  {isSettled && activeProject && (
                    <motion.div
                      key="detail-cta"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.22, ease: EASE }}
                    >
                      <Magnet padding={28} maxOffset={5}>
                        <TransitionLink
                          href={`/projects/${activeProject.slug}`}
                          transition={{
                            index: activeGlobalIdx,
                            title: activeProject.title,
                            waitForCover: true,
                          }}
                          className="pointer-events-auto cursor-target ma-btn inline-flex items-center gap-3 font-mono text-xs md:text-sm uppercase tracking-[0.2em] px-6 py-3.5 border border-midnight-500 bg-midnight-950/95 text-archive-paper shadow-[4px_4px_0_var(--midnight-700)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-midnight-500"
                        >
                          View Detail
                          <span className="ma-btn-arrow">→</span>
                        </TransitionLink>
                      </Magnet>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Synced Active Project Metadata & Quick-Jump Bar */}
            <div className="border-t border-midnight-700 p-5 md:p-7 bg-midnight-950/60">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="max-w-3xl">
                  <h2 className="font-display font-bold text-2xl md:text-3xl uppercase tracking-tight text-archive-paper mb-2">
                    {activeProject.title}
                  </h2>
                  <p className="text-archive-muted text-sm md:text-base leading-relaxed font-sans mb-4">
                    {activeProject.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeProject.tags.map((tag) => (
                      <span key={tag} className="ma-badge">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {filtered.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                    {filtered.map((item, idx) => {
                      const gIdx = PROJECTS_DATA.findIndex((p) => p.slug === item.slug);
                      const isCurrent = idx === safeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`Select ${item.title}`}
                          aria-current={isCurrent ? "true" : undefined}
                          className={`cursor-target font-pixel text-[8px] px-2.5 py-2 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-midnight-500 ${
                            isCurrent
                              ? "border-midnight-500 bg-midnight-500/20 text-midnight-500"
                              : "border-midnight-700 bg-midnight-900/60 text-midnight-300 hover:border-midnight-500 hover:text-archive-paper"
                          }`}
                        >
                          P{String(gIdx + 1).padStart(2, "0")}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
