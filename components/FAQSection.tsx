import type { FaqSection } from "@/lib/faqs";

export function FAQSection({ section }: { section: FaqSection }) {
  if (section.items.length === 0) return null;

  return (
    <section className="mt-16 border-t border-ink/10 pt-10" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl mb-6">
        {section.title}
      </h2>
      <div className="max-w-4xl divide-y divide-ink/10 border-y border-ink/10">
        {section.items.map((item, index) => (
          <details key={item.question} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4 text-left font-body font-semibold text-ink marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-turquoise [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <span aria-hidden="true" className="shrink-0 text-xl font-normal text-turquoise transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-3xl pb-5 pr-8 text-sm leading-7 text-ink/80 sm:text-base">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
