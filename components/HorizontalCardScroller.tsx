"use client";

import { useEffect, useRef, useState } from "react";

export function HorizontalCardScroller({
  ariaLabel,
  previousLabel,
  nextLabel,
  children,
}: {
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  children: React.ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = () => {
    const element = scrollRef.current;
    if (!element) return;
    setCanScrollLeft(element.scrollLeft > 1);
    setCanScrollRight(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
  };

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    updateScrollState();
    element.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      element.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, []);

  const scroll = (direction: -1 | 1) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.85, 280),
      behavior: "smooth",
    });
  };

  return (
    <div className="relative md:pr-24">
      <div
        ref={scrollRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 pr-3 focus-visible:rounded-xl md:pr-0"
      >
        {children}
      </div>
      {(canScrollLeft || canScrollRight) && (
        <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 flex-col gap-2 md:flex">
          <button
            type="button"
            aria-label={previousLabel}
            disabled={!canScrollLeft}
            onClick={() => scroll(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-plaster text-ink shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo"
          >
            <span aria-hidden="true" className="text-2xl leading-none">‹</span>
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            disabled={!canScrollRight}
            onClick={() => scroll(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-plaster text-ink shadow-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo"
          >
            <span aria-hidden="true" className="text-2xl leading-none">›</span>
          </button>
        </div>
      )}
    </div>
  );
}
