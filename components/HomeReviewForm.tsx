"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/locales";
import type { ReviewTarget } from "@/lib/review-targets";

// The form (with the photo compressor) is heavy, so it is only loaded when the
// visitor scrolls near it: the home page stays light until then.
const ReviewForm = dynamic(() => import("@/components/ReviewForm").then((m) => m.ReviewForm), { ssr: false });

export function HomeReviewForm({ locale, targets }: { locale: Locale; targets: ReviewTarget[] }) {
  const holder = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setShow(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShow(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={holder} className="min-h-[24rem]">
      {show && (
        <Suspense fallback={null}>
          <ReviewForm locale={locale} targets={targets} />
        </Suspense>
      )}
    </div>
  );
}
