"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export function HorizontalCardScroller({
  ariaLabel,
  previousLabel,
  nextLabel,
  children,
}: {
  ariaLabel: string;
  previousLabel: string;
  nextLabel: string;
  children: ReactNode;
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
      left: direction * element.clientWidth,
      behavior: "smooth",
    });
  };

  const buttonClass =
    "absolute top-1/2 z-10 hidden h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-indigo text-white shadow-[0_4px_24px_rgba(0,0,0,0.24)] transition hover:scale-105 hover:bg-turquoiseDark focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo md:flex";

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 focus-visible:rounded-xl"
      >
        {children}
      </div>
      {canScrollLeft && (
        <button
          type="button"
          aria-label={previousLabel}
          onClick={() => scroll(-1)}
          className={`${buttonClass} -left-8`}
        >
          <span aria-hidden="true" className="text-4xl font-light leading-none">‹</span>
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          aria-label={nextLabel}
          onClick={() => scroll(1)}
          className={`${buttonClass} -right-8`}
        >
          <span aria-hidden="true" className="text-4xl font-light leading-none">›</span>
        </button>
      )}
    </div>
  );
}
