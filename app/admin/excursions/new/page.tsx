import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { createExcursion } from "@/app/admin/excursions/actions";
import { ExcursionForm } from "@/components/admin/ExcursionForm";

export default function NewExcursionPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-10 sm:px-8 sm:py-12">
      <AdminBackLink href="/admin/excursions" label="Все экскурсии" />
      <h1 className="font-display text-2xl mb-8">Новая экскурсия</h1>
      <ExcursionForm action={createExcursion} error={searchParams.error} />
    </div>
  );
}
