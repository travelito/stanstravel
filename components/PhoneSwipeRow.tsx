"use client";

import { useState, type ReactNode } from "react";

const GRID = "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3";

// On a phone the cards form one row that is swiped sideways, with the next card
// peeking in. Wider screens always get the usual grid.
const PHONE_ROW =
  " no-scrollbar max-sm:-mx-6 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-6 max-sm:gap-4" +
  " max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:px-6 max-sm:py-1" +
  " max-sm:[&>*]:w-[85%] max-sm:[&>*]:flex-shrink-0 max-sm:[&>*]:snap-start";

export function PhoneSwipeRow({
  children,
  expandLabel,
  collapseLabel,
}: {
  children: ReactNode;
  // When given, a phone-only button switches between the row and the full list.
  expandLabel?: string;
  collapseLabel?: string;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div className={GRID + (expanded ? "" : PHONE_ROW)}>{children}</div>
      {expandLabel && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="mt-4 w-full rounded-lg border border-turquoiseDark px-4 py-3 text-sm font-semibold text-turquoiseDark sm:hidden"
        >
          {expanded ? collapseLabel : expandLabel}
        </button>
      )}
    </>
  );
}
